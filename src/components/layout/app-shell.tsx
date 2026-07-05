import { ConnectionSidebar } from "@/components/connections/connection-sidebar";
import { FileBrowser } from "@/components/file-browser/file-browser";

export function AppShell() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <ConnectionSidebar />
      <FileBrowser />
    </div>
  );
}
