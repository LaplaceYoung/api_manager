use std::sync::Arc;
use std::net::SocketAddr;
use tokio::sync::Mutex;
use hyper::server::conn::http1;
use hyper::service::service_fn;
use hyper::{Request, Response, body::Incoming as IncomingBody};
use http_body_util::{BodyExt, Full};
use bytes::Bytes;
use tokio::net::TcpListener;
use crate::{AppState, db, encryption};

// 代理请求的主理函数
async fn proxy_handler(
    mut req: Request<IncomingBody>,
    state: Arc<AppState>,
) -> Result<Response<Full<Bytes>>, hyper::Error> {
    
    // 如果代理开关关闭，拒绝所有请求
    let is_active = *state.is_proxy_active.lock().await;
    if !is_active {
        return Ok(Response::builder()
            .status(hyper::StatusCode::SERVICE_UNAVAILABLE)
            .body(Full::new(Bytes::from("KeyForge Local Proxy is currently disabled.")))
            .unwrap());
    }

    // 简单的路由匹配，我们可以在这里做自定义处理
    // 例如通过 req.uri().path() 判断目标供应商，目前可以透明转发并通过 Header 控制
    
    // 获取客户端请求头中的 "x-keyforge-id"，用于动态拿到密码文本
    let keyforge_id = if let Some(val) = req.headers().get("x-keyforge-id") {
        val.to_str().unwrap_or("").to_string()
    } else {
        // 没有指定代理 ID，直接返回 401 错误
        return Ok(Response::builder()
            .status(hyper::StatusCode::UNAUTHORIZED)
            .body(Full::new(Bytes::from("Missing x-keyforge-id header")))
            .unwrap());
    };

    // 去掉我们的私有 header 避免传给远端
    req.headers_mut().remove("x-keyforge-id");

    // 从内存中读出对应的明文 Key 和 Provider 等信息
    let (plaintext_key, provider, db_base_url_opt) = {
        let key_guard = state.master_key.lock().await;
        let master_key = if let Some(key) = key_guard.as_ref() {
            key
        } else {
            return Ok(Response::builder()
                .status(hyper::StatusCode::UNAUTHORIZED)
                .body(Full::new(Bytes::from("Vault is locked")))
                .unwrap());
        };

        let mut db_guard = state.db.lock().await;
        let db = db_guard.as_mut().unwrap();

        match db.fetch_key_info_by_id(&keyforge_id) {
            Ok(Some((ref ciphertext, provider, base_url))) => {
                let plaintext = match encryption::decrypt_data(ciphertext, master_key) {
                    Ok(bytes) => String::from_utf8(bytes).unwrap_or_default(),
                    Err(_) => return Ok(Response::builder()
                        .status(hyper::StatusCode::INTERNAL_SERVER_ERROR)
                        .body(Full::new(Bytes::from("Decryption failed")))
                        .unwrap()),
                };
                (plaintext, provider, base_url)
            },
            _ => {
                return Ok(Response::builder()
                    .status(hyper::StatusCode::NOT_FOUND)
                    .body(Full::new(Bytes::from("API Key not found")))
                    .unwrap());
            }
        }
    };

    let path = req.uri().path();
    let query = req.uri().query().map(|q| format!("?{}", q)).unwrap_or_default();
    
    let target_base = db_base_url_opt.unwrap_or_else(|| {
        match provider.as_str() {
            "Anthropic" => "https://api.anthropic.com".to_string(),
            "DeepSeek" => "https://api.deepseek.com".to_string(),
            "Google" => "https://generativelanguage.googleapis.com".to_string(),
            "Groq" => "https://api.groq.com".to_string(),
            "Mistral" => "https://api.mistral.ai".to_string(),
            "Cohere" => "https://api.cohere.com".to_string(),
            "Perplexity" => "https://api.perplexity.ai".to_string(),
            _ => "https://api.openai.com".to_string(),
        }
    });

    let mut forward_path = path.to_string();

    if provider == "Anthropic" {
        if path.starts_with("/anthropic") {
            forward_path = path.replace("/anthropic", "");
        }
        req.headers_mut().insert("x-api-key", hyper::header::HeaderValue::from_str(&plaintext_key).unwrap());
        req.headers_mut().insert("anthropic-version", hyper::header::HeaderValue::from_static("2023-06-01"));
    } else if provider == "DeepSeek" {
        if path.starts_with("/deepseek") {
            forward_path = path.replace("/deepseek", "");
        }
        let auth_val = format!("Bearer {}", plaintext_key);
        req.headers_mut().insert(hyper::header::AUTHORIZATION, hyper::header::HeaderValue::from_str(&auth_val).unwrap());
    } else {
        let auth_val = format!("Bearer {}", plaintext_key);
        req.headers_mut().insert(hyper::header::AUTHORIZATION, hyper::header::HeaderValue::from_str(&auth_val).unwrap());
    }

    let target_uri = format!("{}{}{}", target_base, forward_path, query);

    // 组装新请求交由 reqwest 发送 (简单起见，这里我们将 hyper body 整体吃下并发给远端)
    // 实际生产环境应当使用 reqwest::Body::wrap_stream 或使用 hyper-tls 进行完全的原生字节流级透传
    let client = reqwest::Client::new();
    let method = req.method().clone();
    
    // Extract headers to copy
    let mut req_builder = client.request(method.clone(), &target_uri);
    for (name, value) in req.headers() {
        if name != hyper::header::HOST {
            // reqwest's HeaderName/HeaderValue are mostly compatible since both derive from `http` crate, but hyper 1.0 vs http crate might differ
            req_builder = req_builder.header(name.as_str(), value.as_bytes());
        }
    }

    // Read full body
    let body_bytes = req.collect().await?.to_bytes();
    req_builder = req_builder.body(body_bytes);

    // Send the request
    let res = match req_builder.send().await {
        Ok(r) => r,
        Err(_) => return Ok(Response::builder()
            .status(hyper::StatusCode::BAD_GATEWAY)
            .body(Full::new(Bytes::from("Bad Gateway")))
            .unwrap()),
    };

    let status = res.status();
    let mut response_builder = Response::builder().status(status.as_u16());
    
    for (name, value) in res.headers() {
        response_builder = response_builder.header(name.as_str(), value.as_bytes());
    }

    let response_bytes = res.bytes().await.unwrap_or_default();
    
    Ok(response_builder.body(Full::new(response_bytes)).unwrap_or_else(|_| {
        Response::builder()
            .status(hyper::StatusCode::INTERNAL_SERVER_ERROR)
            .body(Full::new(Bytes::from("Failed to build response")))
            .unwrap()
    }))
}

pub async fn start_proxy_server(state: Arc<AppState>, port: u16) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    let listener = TcpListener::bind(addr).await?;
    println!("KeyForge Local Proxy Server listening on http://{}", addr);

    loop {
        let (stream, _) = listener.accept().await?;
        let io = hyper_util::rt::TokioIo::new(stream);
        let app_state = state.clone();

        tokio::task::spawn(async move {
            let service = service_fn(move |req| {
                let state_clone = app_state.clone();
                proxy_handler(req, state_clone)
            });

            if let Err(err) = http1::Builder::new()
                .serve_connection(io, service)
                .await
            {
                println!("Error serving connection: {:?}", err);
            }
        });
    }
}
