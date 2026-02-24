use crate::encryption::{decrypt_data, derive_master_key, encrypt_data, generate_salt, KEY_LEN};
use crate::state::{AppState, SharedAppState};
use tauri::State;
use base64::Engine as _; // Import the Engine trait
use base64::engine::general_purpose as b64; // Alias for convenience

/// 检查金库是否已初始化（判断数据库中是否存在 salt 和 validation_token）
#[tauri::command]
pub async fn check_vault_initialized(state: State<'_, SharedAppState>) -> Result<bool, String> {
    let db_guard = state.db.lock().await;
    let db = db_guard.as_ref().ok_or("Database not initialized")?;

    let salt: Option<String> = db.get_metadata("master_salt").map_err(|e| e.to_string())?;
    let token: Option<String> = db
        .get_metadata("validation_token")
        .map_err(|e| e.to_string())?;

    Ok(salt.is_some() && token.is_some())
}

/// 初始化金库（首次设置密码）
#[tauri::command]
pub async fn init_vault(password: String, state: State<'_, SharedAppState>) -> Result<(), String> {
    let mut db_guard = state.db.lock().await;
    let db = db_guard.as_mut().ok_or("Database not initialized")?;

    let existing: Option<String> = db.get_metadata("master_salt").map_err(|e| e.to_string())?;
    if existing.is_some() {
        return Err("Vault is already initialized".to_string());
    }

    let salt = generate_salt();
    let key = derive_master_key(&password, &salt)?;

    // 加密一个已知的验证文本，用于后续密码校验
    let validation_text = b"KEYFORGE_VALID_VAULT_TOKEN";
    let encrypted_token = encrypt_data(validation_text, &key)?;

    db.save_metadata("master_salt", &b64::STANDARD.encode(salt))
        .map_err(|e| e.to_string())?;
    db.save_metadata("validation_token", &b64::STANDARD.encode(encrypted_token))
        .map_err(|e| e.to_string())?;

    // 初始化时直接将 key 装载入内存
    let mut key_guard = state.master_key.lock().await;
    *key_guard = Some(key);

    Ok(())
}

/// 验证密码并解锁应用
#[tauri::command]
pub async fn unlock_vault(password: String, state: State<'_, SharedAppState>) -> Result<bool, String> {
    let mut db_guard = state.db.lock().await;
    let db = db_guard.as_mut().ok_or("Database not initialized")?;

    let salt_b64: String = db
        .get_metadata("master_salt")
        .map_err(|e| e.to_string())?
        .ok_or("Salt not found")?;
    let token_b64: String = db
        .get_metadata("validation_token")
        .map_err(|e| e.to_string())?
        .ok_or("Validation token not found")?;

    let salt = b64::STANDARD.decode(salt_b64).map_err(|e| e.to_string())?;
    let encrypted_token = b64::STANDARD.decode(token_b64).map_err(|e| e.to_string())?;

    // 尝试派生密钥并解密 token
    let key = derive_master_key(&password, &salt)?;
    match decrypt_data(&encrypted_token, &key) {
        Ok(decrypted) if decrypted == b"KEYFORGE_VALID_VAULT_TOKEN" => {
            // 验证成功，将 key 存入内存
            let mut key_guard = state.master_key.lock().await;
            *key_guard = Some(key);
            Ok(true)
        }
        _ => {
            // 验证失败
            Ok(false)
        }
    }
}

/// 修改主密码
#[tauri::command]
pub async fn change_master_password(old_password: String, new_password: String, state: State<'_, SharedAppState>) -> Result<bool, String> {
    let mut db_guard = state.db.lock().await;
    let db = db_guard.as_mut().ok_or("Database not initialized")?;

    let salt_b64: String = db.get_metadata("master_salt").map_err(|e| e.to_string())?.ok_or("Salt not found")?;
    let token_b64: String = db.get_metadata("validation_token").map_err(|e| e.to_string())?.ok_or("Validation token not found")?;

    let old_salt = b64::STANDARD.decode(salt_b64).map_err(|e| e.to_string())?;
    let old_encrypted_token = b64::STANDARD.decode(token_b64).map_err(|e| e.to_string())?;

    // 验证旧密码
    let old_key = derive_master_key(&old_password, &old_salt)?;
    let decrypted_token = decrypt_data(&old_encrypted_token, &old_key).unwrap_or_default();
    if decrypted_token != b"KEYFORGE_VALID_VAULT_TOKEN" {
        return Ok(false); // 旧密码错误
    }

    // 生成新密钥
    let new_salt = generate_salt();
    let new_key = derive_master_key(&new_password, &new_salt)?;
    let new_encrypted_token = encrypt_data(b"KEYFORGE_VALID_VAULT_TOKEN", &new_key)?;

    // 读取并重加密所有现有的 API Key
    let records = db.fetch_all_keys().map_err(|e| e.to_string())?;
    for (id, _, _, ciphertext, _, _, _, _, _) in records {
        if let Ok(plaintext) = decrypt_data(&ciphertext, &old_key) {
            let new_ciphertext = encrypt_data(&plaintext, &new_key)?;
            db.update_api_key_secret(&id, &new_ciphertext).map_err(|e| e.to_string())?;
        }
    }

    // 更新库中的配置
    db.save_metadata("master_salt", &b64::STANDARD.encode(new_salt)).map_err(|e| e.to_string())?;
    db.save_metadata("validation_token", &b64::STANDARD.encode(new_encrypted_token)).map_err(|e| e.to_string())?;

    // 更新内存中的主密钥
    let mut key_guard = state.master_key.lock().await;
    *key_guard = Some(new_key);

    Ok(true)
}

/// 锁定金库
#[tauri::command]
pub async fn lock_vault(state: State<'_, SharedAppState>) -> Result<(), String> {
    state.lock_vault().await;
    Ok(())
}

/// 检查金库是否在解锁状态
#[tauri::command]
pub async fn check_vault_unlocked(state: State<'_, SharedAppState>) -> Result<bool, String> {
    let key_guard = state.master_key.lock().await;
    Ok(key_guard.is_some())
}

#[derive(serde::Serialize)]
pub struct ApiKeyDto {
    pub id: String,
    pub provider: String,
    pub name: String,
    pub masked_key: String,
    pub tags: String,
    pub is_active: i64,
    pub created_at: i64,
    pub last_ping_status: Option<String>,
    pub base_url: Option<String>,
}

#[tauri::command]
pub async fn add_api_key(
    provider: String,
    name: String,
    key_original: String,
    tags: String,
    base_url: Option<String>,
    state: State<'_, SharedAppState>,
) -> Result<(), String> {
    let key_guard = state.master_key.lock().await;
    let master_key = key_guard.as_ref().ok_or("Vault is locked")?;

    let ciphertext = encrypt_data(key_original.as_bytes(), master_key)?;
    let id = uuid::Uuid::new_v4().to_string();
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    let mut db_guard = state.db.lock().await;
    let db = db_guard.as_mut().ok_or("Database not initialized")?;

    db.insert_api_key(&id, &provider, &name, &ciphertext, &tags, now, base_url.as_deref())
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn fetch_api_keys(state: State<'_, SharedAppState>) -> Result<Vec<ApiKeyDto>, String> {
    let key_guard = state.master_key.lock().await;
    let master_key = key_guard.as_ref().ok_or("Vault is locked")?;

    let db_guard = state.db.lock().await;
    let db = db_guard.as_ref().ok_or("Database not initialized")?;

    let records = db.fetch_all_keys().map_err(|e| e.to_string())?;

    let mut dtos = Vec::new();
    for (id, provider, name, ciphertext, tags, is_active, created_at, last_ping_status, base_url) in records {
        let plaintext = match decrypt_data(&ciphertext, master_key) {
            Ok(p) => String::from_utf8(p).unwrap_or_else(|_| "INVALID_UTF8".to_string()),
            Err(_) => "DECRYPTION_FAILED".to_string(),
        };

        // 掩码处理，保留前两三位和后四位
        let masked_key = if plaintext.len() > 10 {
            format!("{}••••••••{}", &plaintext[0..3], &plaintext[plaintext.len()-4..])
        } else {
            "••••••••".to_string()
        };

        dtos.push(ApiKeyDto {
            id,
            provider,
            name,
            masked_key,
            tags: tags.unwrap_or_default(),
            is_active,
            created_at,
            last_ping_status,
            base_url,
        });
    }

    Ok(dtos)
}

#[tauri::command]
pub async fn get_api_key_plaintext(id: String, state: State<'_, SharedAppState>) -> Result<String, String> {
    let key_guard = state.master_key.lock().await;
    let master_key = key_guard.as_ref().ok_or("Vault is locked")?;

    let db_guard = state.db.lock().await;
    let db = db_guard.as_ref().ok_or("Database not initialized")?;

    let ciphertext: Vec<u8> = db
        .fetch_key_ciphertext_by_id(&id)
        .map_err(|e| e.to_string())?
        .ok_or("API Key not found or inactive")?;

    let plaintext_bytes = decrypt_data(&ciphertext, master_key)?;
    let plaintext = String::from_utf8(plaintext_bytes)
        .map_err(|_| "Invalid UTF-8 sequence in decrypted data".to_string())?;

    Ok(plaintext)
}

#[tauri::command]
pub async fn ping_api_key(id: String, provider: String, state: State<'_, SharedAppState>) -> Result<String, String> {
    let mut db_base_url_opt = None;
    let plaintext = {
        let key_guard = state.master_key.lock().await;
        let master_key = key_guard.as_ref().ok_or("Vault is locked")?;

        let mut db_guard = state.db.lock().await;
        let db = db_guard.as_mut().ok_or("Database not initialized")?;

        let (ciphertext, _, base_url) = db.fetch_key_info_by_id(&id)
            .map_err(|e| e.to_string())?
            .ok_or("API Key not found")?;
        
        db_base_url_opt = base_url;

        let bytes = decrypt_data(&ciphertext, master_key)?;
        String::from_utf8(bytes).map_err(|_| "Invalid UTF-8".to_string())?
    };

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|e| e.to_string())?;

    // 辅助宏：判断 HTTP 状态码是否代表"认证有效"
    // 策略：只有 401 (Unauthorized) 和 403 (Forbidden) 才代表密钥无效
    // 其他状态码（200/400/404/429/500 等）说明认证已通过，只是请求参数或服务端问题
    fn is_auth_valid(status: reqwest::StatusCode) -> bool {
        let code = status.as_u16();
        code != 401 && code != 403
    }

    let is_valid = match provider.as_str() {
        "OpenAI" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.openai.com".to_string());
            let url = format!("{}/v1/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] OpenAI {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] OpenAI 网络异常: {}", e); false }
            }
        },
        "Anthropic" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.anthropic.com".to_string());
            let url = format!("{}/v1/models", base);
            match client.get(&url)
                .header("x-api-key", &plaintext)
                .header("anthropic-version", "2023-06-01")
                .send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Anthropic {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Anthropic 网络异常: {}", e); false }
            }
        },
        "DeepSeek" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.deepseek.com".to_string());
            let url = format!("{}/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] DeepSeek {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] DeepSeek 网络异常: {}", e); false }
            }
        },
        "Google" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://generativelanguage.googleapis.com".to_string());
            let url = format!("{}/v1beta/models?key={}", base, plaintext);
            match client.get(&url).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Google {} -> {}", base, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Google 网络异常: {}", e); false }
            }
        },
        "Groq" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.groq.com".to_string());
            let url = format!("{}/openai/v1/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Groq {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Groq 网络异常: {}", e); false }
            }
        },
        "Mistral" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.mistral.ai".to_string());
            let url = format!("{}/v1/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Mistral {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Mistral 网络异常: {}", e); false }
            }
        },
        "Cohere" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.cohere.com".to_string());
            let url = format!("{}/v1/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Cohere {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Cohere 网络异常: {}", e); false }
            }
        },
        "Perplexity" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.perplexity.ai".to_string());
            let url = format!("{}/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Perplexity {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Perplexity 网络异常: {}", e); false }
            }
        },
        "SiliconFlow" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://api.siliconflow.cn".to_string());
            let url = format!("{}/v1/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] SiliconFlow {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] SiliconFlow 网络异常: {}", e); false }
            }
        },
        "Volcengine" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://ark.cn-beijing.volces.com/api".to_string());
            let url = format!("{}/v3/chat/completions", base);
            match client.post(&url)
                .bearer_auth(&plaintext)
                .json(&serde_json::json!({ "model": "", "messages": [] }))
                .send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] Volcengine {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] Volcengine 网络异常: {}", e); false }
            }
        },
        "NVIDIA" => {
            let base = db_base_url_opt.unwrap_or_else(|| "https://integrate.api.nvidia.com".to_string());
            let url = format!("{}/v1/models", base);
            match client.get(&url).bearer_auth(&plaintext).send().await {
                Ok(r) => {
                    let status = r.status();
                    eprintln!("[Ping] NVIDIA {} -> {}", url, status);
                    is_auth_valid(status)
                },
                Err(e) => { eprintln!("[Ping] NVIDIA 网络异常: {}", e); false }
            }
        },
        _ => {
            // 默认兜底方案，无法测试
            return Ok("unverified".to_string());
        }
    };

    let status_str = if is_valid { "valid" } else { "invalid" };

    // 更新数据库记录
    {
        let mut db_guard = state.db.lock().await;
        let db = db_guard.as_mut().ok_or("Database not initialized")?;
        db.update_ping_status(&id, status_str).map_err(|e| e.to_string())?;
    }

    Ok(status_str.to_string())
}

/// 删除指定 API Key
#[tauri::command]
pub async fn delete_api_key(id: String, state: State<'_, SharedAppState>) -> Result<(), String> {
    let mut db_guard = state.db.lock().await;
    let db = db_guard.as_mut().ok_or("Database not initialized")?;

    let affected = db.delete_api_key(&id).map_err(|e| e.to_string())?;
    if affected == 0 {
        return Err("API Key not found".to_string());
    }
    Ok(())
}

/// 更新 API Key 的元信息（提供商、名称、标签），可选更新密钥原文
#[tauri::command]
pub async fn update_api_key(
    id: String,
    provider: String,
    name: String,
    tags: String,
    new_key: Option<String>,
    base_url: Option<String>,
    state: State<'_, SharedAppState>,
) -> Result<(), String> {
    let key_guard = state.master_key.lock().await;
    let master_key = key_guard.as_ref().ok_or("Vault is locked")?;

    let mut db_guard = state.db.lock().await;
    let db = db_guard.as_mut().ok_or("Database not initialized")?;

    // 更新元信息
    db.update_api_key_meta(&id, &provider, &name, &tags, base_url.as_deref())
        .map_err(|e| e.to_string())?;

    // 如果提供了新密钥，加密后更新密文
    if let Some(new_key_text) = new_key {
        if !new_key_text.is_empty() {
            let ciphertext = encrypt_data(new_key_text.as_bytes(), master_key)?;
            db.update_api_key_secret(&id, &ciphertext)
                .map_err(|e| e.to_string())?;
        }
    }

    Ok(())
}

#[tauri::command]
pub fn get_local_ip() -> Result<String, String> {
    match local_ip_address::local_ip() {
        Ok(ip) => Ok(ip.to_string()),
        Err(e) => Err(format!("Could not get local IP: {}", e)),
    }
}

#[tauri::command]
pub async fn set_proxy_status(active: bool, state: State<'_, SharedAppState>) -> Result<(), String> {
    let mut guard = state.is_proxy_active.lock().await;
    *guard = active;
    Ok(())
}

#[tauri::command]
pub async fn get_proxy_status(state: State<'_, SharedAppState>) -> Result<bool, String> {
    let guard = state.is_proxy_active.lock().await;
    Ok(*guard)
}
