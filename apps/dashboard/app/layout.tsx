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

import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Sidebar } from "@/components/Sidebar";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "FlovereX Studios Control Center",
  description: "Moderation & live ops dashboard for FlovereX Studios.",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  return (
    <html lang="en" className="theme-dark">
      <body className="dashboard-body">
        <Sidebar session={session} />
        <main className="ml-64">{children}</main>
      </body>
    </html>
  );
}
