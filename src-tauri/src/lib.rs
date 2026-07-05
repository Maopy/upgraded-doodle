mod accounts;
mod commands;
mod error;
mod state;
mod webdav;

use state::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let state = AppState::new(app.handle())?;
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_accounts,
            commands::add_account,
            commands::update_account,
            commands::delete_account,
            commands::test_account,
            commands::webdav_list_dir,
            commands::webdav_mkdir,
            commands::webdav_delete,
            commands::webdav_move,
            commands::webdav_copy,
            commands::webdav_upload_file,
            commands::webdav_download_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
