use std::collections::HashMap;

use chrono::{DateTime, Utc};
use percent_encoding::percent_decode_str;
use reqwest_dav::types::list_cmd::ListEntity;
use reqwest_dav::{Auth, Depth};
use serde::Serialize;
use tokio::sync::Mutex;
use url::Url;

use crate::accounts::Account;
use crate::error::AppError;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub name: String,
    /// Path relative to the account's WebDAV root; feed this back into
    /// list/get/put/delete calls for this account.
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
    pub modified: DateTime<Utc>,
    pub mime_type: Option<String>,
}

pub struct WebdavManager {
    clients: Mutex<HashMap<String, reqwest_dav::Client>>,
}

impl WebdavManager {
    pub fn new() -> Self {
        Self {
            clients: Mutex::new(HashMap::new()),
        }
    }

    pub async fn client_for(
        &self,
        account: &Account,
        password: &str,
    ) -> Result<reqwest_dav::Client, AppError> {
        let mut clients = self.clients.lock().await;
        if let Some(client) = clients.get(&account.id) {
            return Ok(client.clone());
        }
        let agent = reqwest::Client::builder()
            .danger_accept_invalid_certs(account.allow_insecure_tls)
            .build()?;
        let client = reqwest_dav::ClientBuilder::new()
            .set_agent(agent)
            .set_host(account.url.clone())
            .set_auth(Auth::Basic(
                account.username.clone(),
                password.to_string(),
            ))
            .build()?;
        clients.insert(account.id.clone(), client.clone());
        Ok(client)
    }

    pub async fn invalidate(&self, account_id: &str) {
        self.clients.lock().await.remove(account_id);
    }
}

/// The `href` returned by PROPFIND is an absolute path on the server
/// (e.g. `/remote.php/dav/files/alice/Documents/photo.jpg`), which includes
/// whatever base path the account's host URL points at. We strip that base
/// so callers can keep passing around WebDAV-root-relative paths.
fn host_root_path(host: &str) -> String {
    Url::parse(host)
        .map(|u| u.path().trim_end_matches('/').to_string())
        .unwrap_or_default()
}

fn relative_path(href: &str, root: &str) -> String {
    let decoded = percent_decode_str(href).decode_utf8_lossy().to_string();
    let trimmed = decoded.trim_end_matches('/');
    let rel = trimmed.strip_prefix(root).unwrap_or(trimmed);
    format!("/{}", rel.trim_start_matches('/'))
}

fn normalize(path: &str) -> String {
    let trimmed = path.trim_end_matches('/');
    if trimmed.is_empty() {
        "/".to_string()
    } else {
        trimmed.to_string()
    }
}

pub async fn list_dir(
    client: &reqwest_dav::Client,
    host: &str,
    path: &str,
) -> Result<Vec<FileEntry>, AppError> {
    let root = host_root_path(host);
    let entities = client.list(path, Depth::Number(1)).await?;

    let mut entries: Vec<FileEntry> = entities
        .into_iter()
        .filter_map(|entity| {
            let (href, is_dir, size, modified, mime_type) = match entity {
                ListEntity::File(f) => (f.href, false, f.content_length.max(0) as u64, f.last_modified, Some(f.content_type)),
                ListEntity::Folder(d) => (d.href, true, 0u64, d.last_modified, None),
            };
            let rel_path = relative_path(&href, &root);
            if normalize(&rel_path) == normalize(path) {
                // PROPFIND with Depth 1 includes the queried resource itself; skip it.
                return None;
            }
            let name = rel_path
                .trim_end_matches('/')
                .rsplit('/')
                .next()
                .unwrap_or("")
                .to_string();
            Some(FileEntry {
                name,
                path: rel_path,
                is_dir,
                size,
                modified,
                mime_type,
            })
        })
        .collect();

    entries.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });

    Ok(entries)
}

/// One-off connection check used by the "add connection" dialog; deliberately
/// bypasses the client cache since the account may not be persisted yet.
pub async fn test_connection(
    url: &str,
    username: &str,
    password: &str,
    allow_insecure_tls: bool,
) -> Result<(), AppError> {
    let agent = reqwest::Client::builder()
        .danger_accept_invalid_certs(allow_insecure_tls)
        .build()?;
    let client = reqwest_dav::ClientBuilder::new()
        .set_agent(agent)
        .set_host(url.to_string())
        .set_auth(Auth::Basic(username.to_string(), password.to_string()))
        .build()?;
    client.list("/", Depth::Number(0)).await?;
    Ok(())
}
