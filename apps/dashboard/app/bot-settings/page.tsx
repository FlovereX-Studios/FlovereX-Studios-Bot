import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import BotSettingsClient from "./client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function BotSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  return <BotSettingsClient />;
}
