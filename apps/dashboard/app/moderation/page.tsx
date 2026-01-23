"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { fetchUserGuilds, getAdminGuilds } from "@/lib/auth";
import { ModerationPageClient } from "@/components/ModerationPageClient";

// Force dynamic rendering - required for session validation
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ModerationPage() {
  // Get current session
  const session = getSession();

  if (!session) {
    console.log("[Moderation Page] No session found");
    redirect("/auth/login");
  }

  // Verify user still has admin permissions with Discord
  // This ensures removed admins are denied access immediately
  try {
    console.log(
      "[Moderation Page] Verifying admin status with Discord API...",
    );
    const currentGuilds = await fetchUserGuilds(session.accessToken);
    const adminGuilds = getAdminGuilds(currentGuilds);

    if (adminGuilds.length === 0) {
      console.log(
        "[Moderation Page] User no longer has admin permissions - denying access",
      );
      redirect("/auth/login?error=no_admin_access");
    }

    console.log(
      "[Moderation Page] Admin status verified, rendering page with",
      adminGuilds.length,
      "admin guild(s)",
    );
  } catch (error) {
    console.error(
      "[Moderation Page] Failed to verify admin status:",
      error instanceof Error ? error.message : error,
    );
    redirect("/auth/login?error=session_invalid");
  }

  return <ModerationPageClient />;
}
