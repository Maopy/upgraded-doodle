import { AppShell } from "@/components/layout/app-shell";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/providers/query-provider";

function App() {
  return (
    <QueryProvider>
      <AppShell />
      <Toaster />
    </QueryProvider>
  );
}

export default App;
