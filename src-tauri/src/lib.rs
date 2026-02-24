pub mod commands;
pub mod db;
pub mod encryption;
pub mod state;

pub mod proxy_server;

use state::{AppState, SharedAppState};
use std::fs;
use std::sync::Arc;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_state = Arc::new(AppState::default());

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(app_state.clone())
        .setup(move |app| {
            // 获取数据库路径 (在 app_data_dir 中)
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to get app data dir");
            fs::create_dir_all(&app_data_dir).expect("Failed to create app data dir");
            let db_path = app_data_dir.join("keyforge.db");

            // 初始化数据库连接
            let database = db::Database::new(db_path).expect("Failed to init database");

            // 写入 AppState (此处注意需用 tokio 异步块，因为我们把 Mutex 换成了 tokio 的)
            let state_clone = app_state.clone();
            tauri::async_runtime::spawn(async move {
                let mut db_guard = state_clone.db.lock().await;
                *db_guard = Some(database);
            });

            // 启动本地代理服务器实例 (在此暂时硬编为 8080 端口，后续可由前端下发指令自定)
            let proxy_state = app_state.clone();
            tauri::async_runtime::spawn(async move {
                if let Err(e) = proxy_server::start_proxy_server(proxy_state, 8080).await {
                    eprintln!("Failed to start proxy server: {}", e);
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::check_vault_initialized,
            commands::init_vault,
            commands::unlock_vault,
            commands::lock_vault,
            commands::check_vault_unlocked,
            commands::add_api_key,
            commands::fetch_api_keys,
            commands::get_api_key_plaintext,
            commands::ping_api_key,
            commands::delete_api_key,
            commands::update_api_key,
            commands::get_local_ip,
            commands::set_proxy_status,
            commands::get_proxy_status,
            commands::change_master_password,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
