import { format } from "date-fns";
import { Download, Folder, File as FileIcon, Pencil, Trash2 } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBytes } from "@/lib/format";
import { useFileManagerStore } from "@/store/file-manager-store";
import type { FileEntry } from "@/types/file-entry";

interface FileTableProps {
  entries: FileEntry[];
  onOpenFolder: (path: string) => void;
  onDownload: (entry: FileEntry) => void;
  onRename: (entry: FileEntry) => void;
  onDelete: (entry: FileEntry) => void;
}

export function FileTable({ entries, onOpenFolder, onDownload, onRename, onDelete }: FileTableProps) {
  const { selectedPaths, toggleSelected } = useFileManagerStore();

  if (entries.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        此文件夹为空
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10" />
          <TableHead>名称</TableHead>
          <TableHead className="w-28 text-right">大小</TableHead>
          <TableHead className="w-44">修改时间</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <ContextMenu key={entry.path}>
            <ContextMenuTrigger asChild>
              <TableRow
                className="cursor-default select-none"
                onDoubleClick={() => entry.isDir && onOpenFolder(entry.path)}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedPaths.includes(entry.path)}
                    onCheckedChange={() => toggleSelected(entry.path)}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {entry.isDir ? (
                      <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <FileIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate">{entry.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {entry.isDir ? "—" : formatBytes(entry.size)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {format(new Date(entry.modified), "yyyy-MM-dd HH:mm")}
                </TableCell>
              </TableRow>
            </ContextMenuTrigger>
            <ContextMenuContent>
              {entry.isDir && (
                <ContextMenuItem onClick={() => onOpenFolder(entry.path)}>打开</ContextMenuItem>
              )}
              {!entry.isDir && (
                <ContextMenuItem onClick={() => onDownload(entry)}>
                  <Download /> 下载
                </ContextMenuItem>
              )}
              <ContextMenuItem onClick={() => onRename(entry)}>
                <Pencil /> 重命名
              </ContextMenuItem>
              <ContextMenuItem variant="destructive" onClick={() => onDelete(entry)}>
                <Trash2 /> 删除
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </TableBody>
    </Table>
  );
}
