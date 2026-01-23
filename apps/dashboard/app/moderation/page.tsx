import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ModerationPageClient } from "@/components/ModerationPageClient";

export default async function ModerationPage() {
  const session = getSession();

  // Check if user is authenticated
  if (!session) {
    redirect("/auth/login");
  }

  // TODO: Temporarily disabled for debugging
  // Check if user has admin access (at least one admin guild)
  // if (!session.adminGuilds || session.adminGuilds.length === 0) {
  //   redirect("/auth/login?error=no_admin_access");
  // }

  return <ModerationPageClient />;
}
