import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ModerationPageClient } from "@/components/ModerationPageClient";

export default async function ModerationPage() {
  const session = getSession();
  if (!session) redirect("/auth/login");

  return <ModerationPageClient />;
}
