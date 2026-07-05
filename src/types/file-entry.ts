export interface FileEntry {
  name: string;
  /** Path relative to the account's WebDAV root; pass back into API calls for this account. */
  path: string;
  isDir: boolean;
  size: number;
  modified: string;
  mimeType: string | null;
}
