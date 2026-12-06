import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { logout } from "@/app/(auth)/actions";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AssistantPanel } from "@/components/assistant/assistant-panel";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b border-line bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/projects" aria-label="BudgetBrick — your projects"><Logo markClassName="size-6" /></Link>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user.name}</p>
              <p className="text-xs text-muted">{user.role === "owner" ? "Owner" : "Contractor"}</p>
            </div>
            <ThemeToggle />
            <form action={logout}>
              <button className="grid size-9 place-items-center rounded-md border border-line bg-card text-muted hover:text-ink" aria-label="Sign out">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</div>
      <AssistantPanel userId={user.id} userName={user.name} role={user.role} />
    </div>
  );
}
