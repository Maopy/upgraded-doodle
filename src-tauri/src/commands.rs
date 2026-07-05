use futures_util::StreamExt;
use tauri::State;
use tokio::io::AsyncWriteExt;

use crate::accounts::{self, Account, AccountInput};
use crate::error::AppError;
use crate::state::AppState;
use crate::webdav::{self, FileEntry};

async fn connect(
    state: &AppState,
    account_id: &str,
) -> Result<(Account, reqwest_dav::Client), AppError> {
    let account = state.get_account(account_id)?;
    let password = accounts::get_password(account_id)?;
    let client = state.webdav.client_for(&account, &password).await?;
    Ok((account, client))
}

#[tauri::command]
pub fn list_accounts(state: State<'_, AppState>) -> Result<Vec<Account>, AppError> {
    state.accounts.lock().unwrap().list()
}

#[tauri::command]
pub fn add_account(state: State<'_, AppState>, input: AccountInput) -> Result<Account, AppError> {
    state.accounts.lock().unwrap().add(input)
}

#[tauri::command]
pub async fn update_account(
    state: State<'_, AppState>,
    id: String,
    input: AccountInput,
) -> Result<Account, AppError> {
    let updated = state.accounts.lock().unwrap().update(&id, input)?;
    state.webdav.invalidate(&id).await;
    Ok(updated)
}

#[tauri::command]
pub async fn delete_account(state: State<'_, AppState>, id: String) -> Result<(), AppError> {
    state.accounts.lock().unwrap().delete(&id)?;
    state.webdav.invalidate(&id).await;
    Ok(())
}

#[tauri::command]
pub async fn test_account(input: AccountInput) -> Result<(), AppError> {
    let password = input.password.clone().unwrap_or_default();
    webdav::test_connection(&input.url, &input.username, &password, input.allow_insecure_tls).await
}

#[tauri::command]
pub async fn webdav_list_dir(
    state: State<'_, AppState>,
    account_id: String,
    path: String,
) -> Result<Vec<FileEntry>, AppError> {
    let (account, client) = connect(&state, &account_id).await?;
    webdav::list_dir(&client, &account.url, &path).await
}

#[tauri::command]
pub async fn webdav_mkdir(
    state: State<'_, AppState>,
    account_id: String,
    path: String,
) -> Result<(), AppError> {
    let (_, client) = connect(&state, &account_id).await?;
    client.mkcol(&path).await?;
    Ok(())
}

#[tauri::command]
pub async fn webdav_delete(
    state: State<'_, AppState>,
    account_id: String,
    path: String,
) -> Result<(), AppError> {
    let (_, client) = connect(&state, &account_id).await?;
    client.delete(&path).await?;
    Ok(())
}

#[tauri::command]
pub async fn webdav_move(
    state: State<'_, AppState>,
    account_id: String,
    from: String,
    to: String,
) -> Result<(), AppError> {
    let (_, client) = connect(&state, &account_id).await?;
    client.mv(&from, &to).await?;
    Ok(())
}

#[tauri::command]
pub async fn webdav_copy(
    state: State<'_, AppState>,
    account_id: String,
    from: String,
    to: String,
) -> Result<(), AppError> {
    let (_, client) = connect(&state, &account_id).await?;
    client.cp(&from, &to).await?;
    Ok(())
}

#[tauri::command]
pub async fn webdav_upload_file(
    state: State<'_, AppState>,
    account_id: String,
    local_path: String,
    remote_path: String,
) -> Result<(), AppError> {
    let (_, client) = connect(&state, &account_id).await?;
    let file = tokio::fs::File::open(&local_path).await?;
    let stream = tokio_util::io::ReaderStream::new(file);
    let body = reqwest::Body::wrap_stream(stream);
    client.put(&remote_path, body).await?;
    Ok(())
}

#[tauri::command]
pub async fn webdav_download_file(
    state: State<'_, AppState>,
    account_id: String,
    remote_path: String,
    local_path: String,
) -> Result<(), AppError> {
    let (_, client) = connect(&state, &account_id).await?;
    let response = client.get(&remote_path).await?;
    let mut stream = response.bytes_stream();

    if let Some(parent) = std::path::Path::new(&local_path).parent() {
        tokio::fs::create_dir_all(parent).await?;
    }
    let mut file = tokio::fs::File::create(&local_path).await?;
    while let Some(chunk) = stream.next().await {
        file.write_all(&chunk?).await?;
    }
    file.flush().await?;
    Ok(())
}
