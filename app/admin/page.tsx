import { AdminView } from "@/components/AdminView";

// Guarded by proxy.ts: without the session cookie (issued via the hidden logo bookmark) this route is a 404.
export default function AdminPage() {
  return <AdminView />;
}
