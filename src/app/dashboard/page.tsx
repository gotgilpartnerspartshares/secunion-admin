import { LogoutButton } from "@/components/LogoutButton";
import { PushConsole } from "@/components/PushConsole";

export default function DashboardPage() {
  return (
    <div className="flex-1 bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            SECU Push 관리자
          </h1>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <PushConsole />
        </div>
      </main>
    </div>
  );
}
