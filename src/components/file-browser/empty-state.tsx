import { CloudOff } from "lucide-react";

export function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
      <CloudOff className="h-10 w-10" />
      <p className="text-sm">请选择或添加一个 WebDAV 连接开始浏览文件</p>
    </div>
  );
}
