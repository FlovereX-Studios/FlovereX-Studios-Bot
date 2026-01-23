import { ModerationPageClient } from "@/components/ModerationPageClient";

// Force dynamic rendering - required for session cookies
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ModerationPage() {
  // Middleware handles session validation and redirects to /auth/login if needed
  return <ModerationPageClient />;
}
