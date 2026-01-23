import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import CustomCommandsClient from "./client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CustomCommandsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const guildId = session.selectedGuildId;
  if (!guildId) {
    return (
      <div className="min-h-screen bg-gray-950 p-8">
        <div className="max-w-6xl">
          <h1 className="text-4xl font-bold text-white mb-2">
            Custom Commands
          </h1>
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
            <p className="text-red-400">⚠️ No guild selected</p>
          </div>
        </div>
      </div>
    );
  }

  return <CustomCommandsClient guildId={guildId} />;
}
