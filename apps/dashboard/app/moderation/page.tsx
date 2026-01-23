import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ModerationPageClient } from "@/components/ModerationPageClient";

// Force dynamic rendering - required for session cookies
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ModerationPage() {
  console.log("[Moderation Page] Checking session...");
  const session = getSession();
  console.log("[Moderation Page] Session result:", session ? "exists" : "null");

  // Check if user is authenticated
  if (!session) {
    console.log("[Moderation Page] No session, redirecting to login");
    redirect("/auth/login");
  }

  console.log("[Moderation Page] Session valid, rendering page");

  // TODO: Temporarily disabled for debugging
  // Check if user has admin access (at least one admin guild)
  // if (!session.adminGuilds || session.adminGuilds.length === 0) {
  //   redirect("/auth/login?error=no_admin_access");
  // }

  return <ModerationPageClient />;
}
