import { useEffect, useState } from "react";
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
import { useMoveEntry } from "@/hooks/use-webdav";
import { parentPath, joinPath } from "@/lib/format";
import type { FileEntry } from "@/types/file-entry";

interface RenameDialogProps {
  accountId: string;
  entry: FileEntry | null;
  onOpenChange: (open: boolean) => void;
}

export function RenameDialog({ accountId, entry, onOpenChange }: RenameDialogProps) {
  const [name, setName] = useState("");
  const moveEntry = useMoveEntry(accountId);

  useEffect(() => {
    if (entry) setName(entry.name);
  }, [entry]);

  async function handleRename() {
    if (!entry || !name.trim() || name === entry.name) {
      onOpenChange(false);
      return;
    }
    const to = joinPath(parentPath(entry.path), name.trim());
    try {
      await moveEntry.mutateAsync({ from: entry.path, to });
      toast.success("已重命名");
      onOpenChange(false);
    } catch (err) {
      toast.error(`重命名失败: ${err}`);
    }
  }

  return (
    <Dialog open={Boolean(entry)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>重命名</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleRename()}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleRename} disabled={moveEntry.isPending}>
            确定
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
