import { invoke } from "@tauri-apps/api/core";
import type { Account, AccountInput } from "@/types/account";
import type { FileEntry } from "@/types/file-entry";

export const api = {
  listAccounts: () => invoke<Account[]>("list_accounts"),
  addAccount: (input: AccountInput) => invoke<Account>("add_account", { input }),
  updateAccount: (id: string, input: AccountInput) =>
    invoke<Account>("update_account", { id, input }),
  deleteAccount: (id: string) => invoke<void>("delete_account", { id }),
  testAccount: (input: AccountInput) => invoke<void>("test_account", { input }),

  listDir: (accountId: string, path: string) =>
    invoke<FileEntry[]>("webdav_list_dir", { accountId, path }),
  mkdir: (accountId: string, path: string) =>
    invoke<void>("webdav_mkdir", { accountId, path }),
  remove: (accountId: string, path: string) =>
    invoke<void>("webdav_delete", { accountId, path }),
  move: (accountId: string, from: string, to: string) =>
    invoke<void>("webdav_move", { accountId, from, to }),
  copy: (accountId: string, from: string, to: string) =>
    invoke<void>("webdav_copy", { accountId, from, to }),
  uploadFile: (accountId: string, localPath: string, remotePath: string) =>
    invoke<void>("webdav_upload_file", { accountId, localPath, remotePath }),
  downloadFile: (accountId: string, remotePath: string, localPath: string) =>
    invoke<void>("webdav_download_file", { accountId, remotePath, localPath }),
};
