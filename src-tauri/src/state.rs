use std::sync::Mutex;

use tauri::AppHandle;

use crate::accounts::{self, Account, AccountStore};
use crate::error::AppError;
use crate::webdav::WebdavManager;

pub struct AppState {
    pub accounts: Mutex<AccountStore>,
    pub webdav: WebdavManager,
}

impl AppState {
    pub fn new(app: &AppHandle) -> Result<Self, AppError> {
        accounts::init_keyring_store()?;
        Ok(Self {
            accounts: Mutex::new(AccountStore::new(app)?),
            webdav: WebdavManager::new(),
        })
    }

    pub fn get_account(&self, id: &str) -> Result<Account, AppError> {
        self.accounts.lock().unwrap().get(id)
    }
}
