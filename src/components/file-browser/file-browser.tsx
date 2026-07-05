import { useState } from "react";
import { toast } from "sonner";
import { save } from "@tauri-apps/plugin-dialog";

import { BreadcrumbNav } from "@/components/file-browser/breadcrumb-nav";
import { EmptyState } from "@/components/file-browser/empty-state";
import { FileTable } from "@/components/file-browser/file-table";
import { NewFolderDialog } from "@/components/file-browser/new-folder-dialog";
import { RenameDialog } from "@/components/file-browser/rename-dialog";
import { Toolbar } from "@/components/file-browser/toolbar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeleteEntry, useDirectoryListing, useDownloadFile } from "@/hooks/use-webdav";
import { useFileManagerStore } from "@/store/file-manager-store";
import type { FileEntry } from "@/types/file-entry";

export function FileBrowser() {
  const { activeAccountId, currentPath, navigateTo } = useFileManagerStore();
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [renaming, setRenaming] = useState<FileEntry | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FileEntry | null>(null);

  const { data: entries, isLoading, refetch } = useDirectoryListing(activeAccountId, currentPath);
  const downloadFile = useDownloadFile(activeAccountId ?? "");
  const deleteEntry = useDeleteEntry(activeAccountId ?? "");

  if (!activeAccountId) return <EmptyState />;

  async function handleDownload(entry: FileEntry) {
    const localPath = await save({ defaultPath: entry.name });
    if (!localPath) return;
    try {
      await downloadFile.mutateAsync({ remotePath: entry.path, localPath });
      toast.success(`已下载 ${entry.name}`);
    } catch (err) {
      toast.error(`下载失败: ${err}`);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteEntry.mutateAsync(pendingDelete.path);
      toast.success("已删除");
    } catch (err) {
      toast.error(`删除失败: ${err}`);
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden">
      <Toolbar
        accountId={activeAccountId}
        path={currentPath}
        entries={entries ?? []}
        onRefresh={() => refetch()}
        onNewFolder={() => setNewFolderOpen(true)}
      />
      <div className="border-b px-4 py-2">
        <BreadcrumbNav path={currentPath} onNavigate={navigateTo} />
      </div>
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <FileTable
            entries={entries ?? []}
            onOpenFolder={navigateTo}
            onDownload={handleDownload}
            onRename={setRenaming}
            onDelete={setPendingDelete}
          />
        )}
      </div>

      <NewFolderDialog
        open={newFolderOpen}
        onOpenChange={setNewFolderOpen}
        accountId={activeAccountId}
        currentPath={currentPath}
      />
      <RenameDialog accountId={activeAccountId} entry={renaming} onOpenChange={() => setRenaming(null)} />

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除「{pendingDelete?.name}」？</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.isDir
                ? "此操作会删除该文件夹及其所有内容，且无法撤销。"
                : "此操作无法撤销。"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
