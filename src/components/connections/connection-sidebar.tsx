import { MoreVertical, Plus, Server } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConnectionFormDialog } from "@/components/connections/connection-form-dialog";
import { useAccounts, useDeleteAccount } from "@/hooks/use-accounts";
import { cn } from "@/lib/utils";
import { useFileManagerStore } from "@/store/file-manager-store";
import type { Account } from "@/types/account";

export function ConnectionSidebar() {
  const { data: accounts, isLoading } = useAccounts();
  const deleteAccount = useDeleteAccount();
  const { activeAccountId, setActiveAccount } = useFileManagerStore();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Account | null>(null);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(account: Account) {
    setEditing(account);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteAccount.mutateAsync(pendingDelete.id);
      if (activeAccountId === pendingDelete.id) setActiveAccount(null);
      toast.success("连接已删除");
    } catch (err) {
      toast.error(`删除失败: ${err}`);
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <div className="flex h-full w-64 shrink-0 flex-col border-r bg-sidebar">
      <div className="flex items-center justify-between px-3 py-3">
        <span className="text-sm font-semibold text-sidebar-foreground">WebDAV 连接</span>
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={openCreate}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <ScrollArea className="flex-1 px-2">
        <div className="flex flex-col gap-1 pb-4">
          {isLoading && (
            <p className="px-2 py-4 text-sm text-muted-foreground">加载中…</p>
          )}
          {!isLoading && accounts?.length === 0 && (
            <p className="px-2 py-4 text-sm text-muted-foreground">
              还没有连接，点击右上角「+」添加一个 WebDAV 服务器。
            </p>
          )}
          {accounts?.map((account) => (
            <div
              key={account.id}
              className={cn(
                "group flex items-center gap-2 rounded-md px-2 py-2 text-sm cursor-pointer hover:bg-sidebar-accent",
                activeAccountId === account.id &&
                  "bg-sidebar-accent text-sidebar-accent-foreground",
              )}
              onClick={() => setActiveAccount(account.id)}
            >
              <Server className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{account.name}</div>
                <div className="truncate text-xs text-muted-foreground">{account.username}</div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openEdit(account)}>编辑</DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setPendingDelete(account)}
                  >
                    删除
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      </ScrollArea>

      <ConnectionFormDialog open={formOpen} onOpenChange={setFormOpen} account={editing} />

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除连接「{pendingDelete?.name}」？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作会删除本地保存的连接信息与密码，不会影响服务器上的文件。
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
