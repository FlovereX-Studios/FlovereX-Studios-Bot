import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { ModerationPageClient } from "@/components/ModerationPageClient";

// Force dynamic rendering - required for session validation
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ModerationPage() {
  // Session is validated by middleware
  // Admin verification happens when fetching moderation cases
  const session = getSession();

  if (!session) {
    redirect("/auth/login");
  }

  return <ModerationPageClient />;
}
