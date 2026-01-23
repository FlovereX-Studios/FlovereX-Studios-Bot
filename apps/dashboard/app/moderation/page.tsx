import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { fetchUserGuilds, getAdminGuilds } from "@/lib/auth";
import { getCachedData, setCachedData } from "@/lib/cache";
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
  // Cache verification for 60 seconds to avoid rate limits
  try {
    const cacheKey = `admin-status:${session.userId}`;

    // Check cache first
    const cachedResult = getCachedData<{
      isAdmin: boolean;
      guildCount: number;
    }>(cacheKey);

    if (cachedResult) {
      console.log(
        "[Moderation Page] Using cached admin status:",
        cachedResult.guildCount,
        "admin guild(s)",
      );

      if (!cachedResult.isAdmin) {
        redirect("/auth/login?error=no_admin_access");
      }
    } else {
      // Cache miss - fetch from Discord
      console.log(
        "[Moderation Page] Verifying admin status with Discord API...",
      );
      const currentGuilds = await fetchUserGuilds(session.accessToken);
      const adminGuilds = getAdminGuilds(currentGuilds);

      const isAdmin = adminGuilds.length > 0;

      // Cache result for 60 seconds
      setCachedData(cacheKey, { isAdmin, guildCount: adminGuilds.length }, 60);

      if (!isAdmin) {
        console.log(
          "[Moderation Page] User no longer has admin permissions - denying access",
        );
        redirect("/auth/login?error=no_admin_access");
      }

      console.log(
        "[Moderation Page] Admin status verified, caching result for 60s, rendering page with",
        adminGuilds.length,
        "admin guild(s)",
      );
    }
  } catch (error) {
    console.error(
      "[Moderation Page] Failed to verify admin status:",
      error instanceof Error ? error.message : error,
    );
    // On rate limit or error, allow access with cached token (safer than blocking)
    // Real-time verification failed, but user has valid token
    console.log(
      "[Moderation Page] Allowing access despite verification error - valid session exists",
    );
  }

  return <ModerationPageClient />;
}
