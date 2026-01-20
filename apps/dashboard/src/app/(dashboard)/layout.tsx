import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const NAV_ITEMS = [
  {
    label: "Moderation Queue",
    href: "/moderation",
    description: "Review new cases, escalations, and appeals.",
  },
  {
    label: "Event Schedules",
    href: "/events",
    description: "Coordinate live ops, giveaways, and quests.",
  },
  {
    label: "Analytics",
    href: "/analytics",
    description: "Track engagement and moderation pulse (coming soon).",
  },
];

function getAvatarUrl(userId: string, avatar: string | null) {
  if (!avatar) return null;
  return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=128`;
}

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = getSession();

  if (!session) {
    redirect("/auth/login");
  }

  const avatarUrl = getAvatarUrl(session.userId, session.avatar);

  return (
    <div className="shell">
      <aside className="glass-panel flex flex-col gap-8 p-6">
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-[0.35em] text-violet-200/70">
            FlovereX Studios
          </span>
          <h1 className="text-2xl font-semibold text-slate-100">
            Control Center
          </h1>
          <p className="text-sm text-slate-300/80">
            Real-time command hub for moderation & live ops.
          </p>
        </div>

        <nav className="flex flex-col gap-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-transparent bg-slate-900/40 px-4 py-3 transition hover:border-violet-400/40 hover:bg-slate-900/80"
            >
              <p className="text-sm font-medium text-slate-100 group-hover:text-white">
                {item.label}
              </p>
              <p className="text-[0.75rem] text-slate-400 group-hover:text-slate-300">
                {item.description}
              </p>
            </Link>
          ))}
        </nav>

        <footer className="mt-auto space-y-3 text-xs text-slate-500">
          <p>Version 0.1 – Preview build.</p>
          <p>
            Need help? Ping the DevOps squad in{" "}
            <span className="text-violet-200">#fx-bot-lab</span>.
          </p>
        </footer>
      </aside>

      <div className="shell-main">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-violet-200/70">
              Welcome back
            </p>
            <h2 className="text-2xl font-semibold text-slate-100">
              {session.username}
            </h2>
            <p className="text-sm text-slate-400">
              Monitor community health, coordinate live campaigns, and keep
              FlovereX buzzing.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-2 shadow-lg shadow-slate-900/40">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={session.username}
                width={48}
                height={48}
                className="rounded-full border border-violet-500/40"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-violet-500/40 bg-slate-800 text-lg font-semibold">
                {session.username.slice(0, 2).toUpperCase()}
              </div>
            )}
            <form action="/logout" method="post">
              <button
                type="submit"
                className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-medium text-white shadow-md shadow-violet-700/30 transition hover:bg-violet-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-200"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <main className="mt-8 space-y-8">{children}</main>
      </div>
    </div>
  );
}
