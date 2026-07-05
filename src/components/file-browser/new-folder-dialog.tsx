import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useMkdir } from "@/hooks/use-webdav";
import { joinPath } from "@/lib/format";

interface NewFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  currentPath: string;
}

export function NewFolderDialog({ open, onOpenChange, accountId, currentPath }: NewFolderDialogProps) {
  const [name, setName] = useState("");
  const mkdir = useMkdir(accountId);

  async function handleCreate() {
    if (!name.trim()) return;
    try {
      await mkdir.mutateAsync(joinPath(currentPath, name.trim()));
      toast.success("文件夹已创建");
      setName("");
      onOpenChange(false);
    } catch (err) {
      toast.error(`创建失败: ${err}`);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新建文件夹</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="文件夹名称"
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleCreate} disabled={mkdir.isPending}>
            创建
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
