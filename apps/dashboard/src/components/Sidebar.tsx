"use client";

import { usePathname } from "next/navigation";
import React from "react";
import { GuildSelector } from "./GuildSelector";
import type { SessionPayload } from "@/lib/session";

interface NavItem {
  label: string;
  href: string;
  icon: string;
  category: "settings" | "management" | "features";
}

const navItems: NavItem[] = [
  // Settings
  {
    label: "Quick setup",
    href: "/quick-setup",
    icon: "⚡",
    category: "settings",
  },
  {
    label: "Bot settings",
    href: "/bot-settings",
    icon: "⚙️",
    category: "settings",
  },

  // Management
  {
    label: "Moderation",
    href: "/moderation",
    icon: "🛡️",
    category: "management",
  },
  { label: "Roles", href: "/roles", icon: "👥", category: "management" },
  {
    label: "Custom Commands",
    href: "/custom-commands",
    icon: "💬",
    category: "management",
  },

  // Features
  {
    label: "Notifications",
    href: "/notifications",
    icon: "🔔",
    category: "features",
  },
  { label: "Events", href: "/events", icon: "📅", category: "features" },
  { label: "Analytics", href: "/analytics", icon: "📊", category: "features" },
];

export function Sidebar({ session }: { session: SessionPayload }) {
  const pathname = usePathname();

  const groupedItems = {
    settings: navItems.filter((item) => item.category === "settings"),
    management: navItems.filter((item) => item.category === "management"),
    features: navItems.filter((item) => item.category === "features"),
  };

  const NavSection = ({
    title,
    items,
  }: {
    title: string;
    items: NavItem[];
  }) => (
    <div className="mb-8">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-4">
        {title}
      </p>
      <nav className="space-y-1">
        {items.map((item) => {
          const isActive = pathname === item.href;
          return (
            <a
              key={item.href}
              href={item.href}
              className={`nav-link group flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all ${
                isActive
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-gray-300 hover:text-white hover:bg-gray-700/50"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-gradient-to-b from-gray-900 to-gray-950 border-r border-gray-800 flex flex-col overflow-y-auto">
      {/* Logo */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center">
            <span className="text-white font-bold">FX</span>
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">
              FlovereX
            </h1>
            <p className="text-gray-400 text-xs">Control Center</p>
          </div>
        </div>
      </div>

      {/* Guild Selector */}
      <div className="p-4 border-b border-gray-800">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">
          Server
        </p>
        <GuildSelector session={session} />
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto p-4">
        <NavSection title="Settings" items={groupedItems.settings} />
        <NavSection title="Management" items={groupedItems.management} />
        <NavSection title="Features" items={groupedItems.features} />
      </div>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-800 mt-auto">
        <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800/50 transition-colors cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">You</p>
            <p className="text-xs text-gray-400 truncate">Administrator</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
