use std::fs;
use std::path::PathBuf;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};
use uuid::Uuid;

use crate::error::AppError;

const KEYRING_SERVICE: &str = "com.upgradeddoodle.webdav";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub name: String,
    pub url: String,
    pub username: String,
    #[serde(default)]
    pub allow_insecure_tls: bool,
    pub created_at: DateTime<Utc>,
}

/// Fields submitted from the UI when creating or editing an account.
/// `password` is only present when the user sets/changes it; the plaintext
/// never touches disk directly, it is handed straight to the OS keyring.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountInput {
    pub name: String,
    pub url: String,
    pub username: String,
    pub password: Option<String>,
    #[serde(default)]
    pub allow_insecure_tls: bool,
}

pub struct AccountStore {
    file_path: PathBuf,
}

impl AccountStore {
    pub fn new(app: &AppHandle) -> Result<Self, AppError> {
        let dir = app
            .path()
            .app_config_dir()
            .map_err(|e| AppError::Storage(e.to_string()))?;
        fs::create_dir_all(&dir)?;
        Ok(Self {
            file_path: dir.join("accounts.json"),
        })
    }

    fn load(&self) -> Result<Vec<Account>, AppError> {
        if !self.file_path.exists() {
            return Ok(Vec::new());
        }
        let raw = fs::read_to_string(&self.file_path)?;
        if raw.trim().is_empty() {
            return Ok(Vec::new());
        }
        Ok(serde_json::from_str(&raw)?)
    }

    fn save(&self, accounts: &[Account]) -> Result<(), AppError> {
        let raw = serde_json::to_string_pretty(accounts)?;
        fs::write(&self.file_path, raw)?;
        Ok(())
    }

    pub fn list(&self) -> Result<Vec<Account>, AppError> {
        self.load()
    }

    pub fn get(&self, id: &str) -> Result<Account, AppError> {
        self.load()?
            .into_iter()
            .find(|a| a.id == id)
            .ok_or_else(|| AppError::AccountNotFound(id.to_string()))
    }

    pub fn add(&self, input: AccountInput) -> Result<Account, AppError> {
        let mut accounts = self.load()?;
        let account = Account {
            id: Uuid::new_v4().to_string(),
            name: input.name,
            url: input.url,
            username: input.username,
            allow_insecure_tls: input.allow_insecure_tls,
            created_at: Utc::now(),
        };
        if let Some(password) = input.password {
            set_password(&account.id, &password)?;
        }
        accounts.push(account.clone());
        self.save(&accounts)?;
        Ok(account)
    }

    pub fn update(&self, id: &str, input: AccountInput) -> Result<Account, AppError> {
        let mut accounts = self.load()?;
        let existing = accounts
            .iter_mut()
            .find(|a| a.id == id)
            .ok_or_else(|| AppError::AccountNotFound(id.to_string()))?;
        existing.name = input.name;
        existing.url = input.url;
        existing.username = input.username;
        existing.allow_insecure_tls = input.allow_insecure_tls;
        if let Some(password) = input.password {
            set_password(id, &password)?;
        }
        let updated = existing.clone();
        self.save(&accounts)?;
        Ok(updated)
    }

    pub fn delete(&self, id: &str) -> Result<(), AppError> {
        let mut accounts = self.load()?;
        accounts.retain(|a| a.id != id);
        self.save(&accounts)?;
        let _ = delete_password(id);
        Ok(())
    }
}

pub fn set_password(account_id: &str, password: &str) -> Result<(), AppError> {
    keyring::Entry::new(KEYRING_SERVICE, account_id)?.set_password(password)?;
    Ok(())
}

pub fn get_password(account_id: &str) -> Result<String, AppError> {
    Ok(keyring::Entry::new(KEYRING_SERVICE, account_id)?.get_password()?)
}

pub fn delete_password(account_id: &str) -> Result<(), AppError> {
    keyring::Entry::new(KEYRING_SERVICE, account_id)?.delete_credential()?;
    Ok(())
}

#[cfg(target_os = "macos")]
fn init_native_store() -> Result<(), keyring::Error> {
    let store = apple_native_keyring_store::keychain::Store::new()?;
    keyring_core::set_default_store(store);
    Ok(())
}

#[cfg(windows)]
fn init_native_store() -> Result<(), keyring::Error> {
    let store = windows_native_keyring_store::Store::new()?;
    keyring_core::set_default_store(store);
    Ok(())
}

#[cfg(all(unix, not(target_os = "macos")))]
fn init_native_store() -> Result<(), keyring::Error> {
    let store = zbus_secret_service_keyring_store::Store::new()?;
    keyring_core::set_default_store(store);
    Ok(())
}

/// `keyring` 4.x's `Entry::new` never auto-initializes a default credential
/// store (its bootstrap check is a no-op, see open-source-cooperative/keyring-rs
/// v1.rs `SET_CREDENTIAL_STORE` logic), so we set one explicitly at startup
/// before any `Entry` is created, mirroring what that bootstrap was meant to do.
pub fn init_keyring_store() -> Result<(), AppError> {
    init_native_store()?;
    Ok(())
}
