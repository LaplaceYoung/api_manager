use crate::db::Database;
use rusqlite::Connection;
use std::sync::Arc;
use tokio::sync::Mutex;
use zeroize::Zeroize;

pub struct AppState {
    pub db: Mutex<Option<crate::db::Database>>,
    // 32字节长度的主密钥 (AES-256)
    pub master_key: Mutex<Option<[u8; 32]>>,
    pub is_proxy_active: Mutex<bool>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            db: Mutex::new(None),
            master_key: Mutex::new(None),
            is_proxy_active: Mutex::new(false),
        }
    }
}

pub type SharedAppState = Arc<AppState>;

impl AppState {
    /// 清理内存中的主密钥，用于超时锁屏或手动锁定
    pub async fn lock_vault(&self) {
        if let Ok(mut key_guard) = self.master_key.try_lock() {
            if let Some(mut key) = key_guard.take() {
                key.zeroize();
            }
        }
    }
}
