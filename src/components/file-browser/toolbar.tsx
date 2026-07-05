import { open, save } from "@tauri-apps/plugin-dialog";
import { ArrowUp, Download, FolderPlus, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useDeleteEntry, useDownloadFile, useUploadFile } from "@/hooks/use-webdav";
import { joinPath, parentPath } from "@/lib/format";
import { useFileManagerStore } from "@/store/file-manager-store";
import type { FileEntry } from "@/types/file-entry";

interface ToolbarProps {
  accountId: string;
  path: string;
  entries: FileEntry[];
  onRefresh: () => void;
  onNewFolder: () => void;
}

export function Toolbar({ accountId, path, entries, onRefresh, onNewFolder }: ToolbarProps) {
  const { navigateTo, selectedPaths, clearSelection } = useFileManagerStore();
  const uploadFile = useUploadFile(accountId);
  const downloadFile = useDownloadFile(accountId);
  const deleteEntry = useDeleteEntry(accountId);

  async function handleUpload() {
    const selection = await open({ multiple: true });
    const files = Array.isArray(selection) ? selection : selection ? [selection] : [];
    if (files.length === 0) return;

    for (const localPath of files) {
      const fileName = localPath.split(/[\\/]/).pop() ?? "file";
      try {
        await uploadFile.mutateAsync({ localPath, remotePath: joinPath(path, fileName) });
      } catch (err) {
        toast.error(`上传 ${fileName} 失败: ${err}`);
      }
    }
    toast.success("上传完成");
  }

  async function handleDownloadSelected() {
    const targets = entries.filter((e) => selectedPaths.includes(e.path) && !e.isDir);
    if (targets.length === 0) {
      toast.info("请先选择要下载的文件");
      return;
    }
    for (const entry of targets) {
      const localPath = await save({ defaultPath: entry.name });
      if (!localPath) continue;
      try {
        await downloadFile.mutateAsync({ remotePath: entry.path, localPath });
      } catch (err) {
        toast.error(`下载 ${entry.name} 失败: ${err}`);
      }
    }
    toast.success("下载完成");
  }

  async function handleDeleteSelected() {
    if (selectedPaths.length === 0) return;
    try {
      for (const p of selectedPaths) {
        await deleteEntry.mutateAsync(p);
      }
      toast.success("已删除");
      clearSelection();
    } catch (err) {
      toast.error(`删除失败: ${err}`);
    }
  }

  return (
    <div className="flex items-center gap-2 border-b px-4 py-2">
      <Button
        size="icon"
        variant="ghost"
        disabled={path === "/"}
        onClick={() => navigateTo(parentPath(path))}
      >
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" onClick={onRefresh}>
        <RefreshCw className="h-4 w-4" />
      </Button>
      <div className="mx-1 h-5 w-px bg-border" />
      <Button variant="outline" size="sm" onClick={onNewFolder}>
        <FolderPlus className="h-4 w-4" /> 新建文件夹
      </Button>
      <Button variant="outline" size="sm" onClick={handleUpload} disabled={uploadFile.isPending}>
        <Upload className="h-4 w-4" /> 上传
      </Button>
      {selectedPaths.length > 0 && (
        <>
          <Button variant="outline" size="sm" onClick={handleDownloadSelected}>
            <Download className="h-4 w-4" /> 下载所选 ({selectedPaths.length})
          </Button>
          <Button variant="outline" size="sm" onClick={handleDeleteSelected}>
            <Trash2 className="h-4 w-4" /> 删除所选
          </Button>
        </>
      )}
    </div>
  );
}
