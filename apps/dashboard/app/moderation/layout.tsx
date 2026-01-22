// floverexstudiosdiscordbot
// 
// Copyright 2026 FlovereX Studios All Right Reserved
// 
// You are strictly prohibited from:
// 
// Copying or redistributing this code.
// Using this code in your own projects (private or commercial).
// Modifying this code and claiming it as your own.
// Permission to use this software is granted only to specific clients under a written contract.
// 
// To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.

import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const NAV_SECTIONS = [
  {
    title: "SETTINGS",
    items: [
      { label: "Quick setup", href: "/setup", icon: "⚡" },
      { label: "Bot settings", href: "/settings", icon: "⚙️" },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Moderation", href: "/moderation", icon: "⚖️" },
      { label: "Roles", href: "/roles", icon: "👥" },
      { label: "Custom Commands", href: "/commands", icon: "💬" },
    ],
  },
  {
    title: "FEATURES",
    items: [
      { label: "Notifications", href: "/notifications", icon: "🔔" },
      { label: "Events", href: "/events", icon: "📅" },
      { label: "Analytics", href: "/analytics", icon: "📊" },
    ],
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
      <aside>
        <div className="mb-8">
          <div className="mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-400/80">
              FlovereX Studios
            </span>
          </div>
          <h1 className="text-lg font-bold text-white">Dashboard</h1>
        </div>

        <nav className="space-y-4 flex-1">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-slate-400">
                {section.title}
              </div>
              <div className="mt-1 space-y-1">
                {section.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-slate-300 hover:bg-slate-800/50 transition-all"
                  >
                    <span>{item.icon}</span>
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-700/50 pt-6">
          <div className="flex items-center gap-3">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={session.username}
                className="h-10 w-10 rounded-full ring-2 ring-indigo-500/30"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-indigo-500/20 ring-2 ring-indigo-500/30" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {session.username}
              </p>
              <p className="text-xs text-slate-400">Online</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="space-y-6">{children}</main>
    </div>
  );
}
