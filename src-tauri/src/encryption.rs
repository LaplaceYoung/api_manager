use aes_gcm::{
    aead::{Aead, KeyInit, OsRng},
    Aes256Gcm, Nonce,
};
use argon2::{password_hash::rand_core::RngCore, Argon2};

pub const SALT_LEN: usize = 32;
pub const KEY_LEN: usize = 32;

/// 生成密码学安全的随机盐值
pub fn generate_salt() -> [u8; SALT_LEN] {
    let mut salt = [0u8; SALT_LEN];
    OsRng.fill_bytes(&mut salt);
    salt
}

/// 基于主密码和盐值使用 Argon2id 派生 256-bit (32 bytes) 密钥
pub fn derive_master_key(password: &str, salt: &[u8]) -> Result<[u8; KEY_LEN], String> {
    let argon2 = Argon2::default();

    let mut key = [0u8; KEY_LEN];
    argon2
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .map_err(|e| format!("Key derivation failed: {}", e))?;

    Ok(key)
}

/// 使用派生的 AES-256-GCM 密钥加密数据
pub fn encrypt_data(data: &[u8], key: &[u8; KEY_LEN]) -> Result<Vec<u8>, String> {
    let cipher = Aes256Gcm::new(key.into());

    // 生成随机的 96-bit (12 bytes) Nonce
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    // 加密
    let ciphertext = cipher
        .encrypt(nonce, data)
        .map_err(|e| format!("Encryption error: {}", e))?;

    // 组合 nonce + ciphertext 以便解密时提取
    let mut result = Vec::with_capacity(nonce_bytes.len() + ciphertext.len());
    result.extend_from_slice(&nonce_bytes);
    result.extend_from_slice(&ciphertext);

    Ok(result)
}

/// 使用派生的主密钥解密数据
pub fn decrypt_data(encrypted_data: &[u8], key: &[u8; KEY_LEN]) -> Result<Vec<u8>, String> {
    if encrypted_data.len() < 12 {
        return Err("Invalid encrypted data length".to_string());
    }

    let cipher = Aes256Gcm::new(key.into());
    let (nonce_bytes, ciphertext) = encrypted_data.split_at(12);
    let nonce = Nonce::from_slice(nonce_bytes);

    let plaintext = cipher
        .decrypt(nonce, ciphertext)
        .map_err(|e| format!("Decryption error: {}", e))?;

    Ok(plaintext)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encryption_decryption() {
        let password = "my_super_secret_master_password";
        let salt = generate_salt();
        let key = derive_master_key(password, &salt).unwrap();

        let original_data = b"Some sensitive API key: sk-1234567890abcdef";
        let encrypted = encrypt_data(original_data, &key).unwrap();

        assert_ne!(original_data.as_ref(), encrypted.as_slice());

        let decrypted = decrypt_data(&encrypted, &key).unwrap();
        assert_eq!(original_data.as_ref(), decrypted.as_slice());
    }

    #[test]
    fn test_wrong_key_fails() {
        let password_1 = "password_1";
        let password_2 = "password_2";
        let salt = generate_salt();

        let key_1 = derive_master_key(password_1, &salt).unwrap();
        let key_2 = derive_master_key(password_2, &salt).unwrap();

        let original_data = b"Target plaintext";
        let encrypted = encrypt_data(original_data, &key_1).unwrap();

        // Trying to decrypt with key_2 should fail
        let result = decrypt_data(&encrypted, &key_2);
        assert!(result.is_err());
    }
}
