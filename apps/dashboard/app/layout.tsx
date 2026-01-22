import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FlovereX Studios Control Center",
  description: "Moderation & live ops dashboard for FlovereX Studios.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="theme-dark">
      <body className="dashboard-body">{children}</body>
    </html>
  );
}
