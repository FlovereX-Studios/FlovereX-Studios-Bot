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
  const session = await getSession();

  if (!session) {
    redirect("/auth/login");
  }

  const avatarUrl = getAvatarUrl(session.userId, session.avatar);

  return (
    <div className="shell">
      <aside>
        <div className="mb-10">
          <h1 className="text-xl font-bold text-white mb-1">
            FlovereX Studios
          </h1>
          <p className="text-sm text-gray-500">Control Center</p>
        </div>

        <nav className="space-y-6 flex-1">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="section-title px-2">{section.title}</div>
              <div className="mt-2 space-y-1">
                {section.items.map((item) => (
                  <Link key={item.href} href={item.href} className="nav-link">
                    <span className="text-base">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-gray-800 pt-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a]">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={session.username}
                className="h-10 w-10 rounded-full"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-bold">
                {session.username.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {session.username}
              </p>
              <p className="text-xs text-gray-500">Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="space-y-6">{children}</main>
    </div>
  );
}
