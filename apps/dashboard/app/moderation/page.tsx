// floverexstudiosdiscordbot
// 
// Copyright 2026 FlovereX Studios All Right Reserved
// 
// You are strictly prohibited from:
// 
// Copying or redistributing this code.
// Using this code in your own projects (private or commercial).
// Modifying this code and claiming it as your own.
// Permission to use this software is granted only to specific clients under a written contract.
// 
// To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { fetchModerationCases } from "@/lib/moderation";
import { ModerationQueue } from "@/components/ModerationQueue";

export default async function ModerationPage() {
  const session = getSession();
  if (!session) redirect("/auth/login");

  try {
    const cases = await fetchModerationCases({ limit: 50 });

    return (
      <div className="flex flex-col md:flex-row gap-6 w-full max-w-7xl mx-auto mt-8">
        {/* Left column: Recent actions (placeholder) */}
        <div className="w-full md:w-1/3 flex flex-col gap-6">
          <div className="bg-[#23272f] border border-[#31343b] rounded-lg shadow p-6">
            <h2 className="text-lg font-bold text-white mb-2 tracking-wide">
              Recent actions
            </h2>
            <div className="text-slate-400 text-sm">No recent actions yet.</div>
          </div>
        </div>

        {/* Right column: Moderation Queue */}
        <div className="w-full md:w-2/3 flex flex-col gap-6">
          <div className="bg-[#23272f] border border-[#31343b] rounded-lg shadow p-6">
            <h1 className="text-2xl font-bold text-white mb-1 tracking-wide">
              Moderation Queue
            </h1>
            <p className="text-slate-400 mb-4 text-sm">
              Monitor and manage moderation cases across your community.
            </p>
            <div className="mt-2">
              <ModerationQueue cases={cases} />
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    return (
      <div className="flex flex-col md:flex-row gap-6 w-full max-w-7xl mx-auto mt-8">
        <div className="w-full md:w-1/3 flex flex-col gap-6">
          <div className="bg-[#23272f] border border-[#31343b] rounded-lg shadow p-6">
            <h2 className="text-lg font-bold text-white mb-2 tracking-wide">
              Recent actions
            </h2>
            <div className="text-slate-400 text-sm">No recent actions yet.</div>
          </div>
        </div>
        <div className="w-full md:w-2/3 flex flex-col gap-6">
          <div className="bg-[#23272f] border border-[#31343b] rounded-lg shadow p-6 text-center">
            <h1 className="text-2xl font-bold text-white mb-1 tracking-wide">
              Moderation Queue
            </h1>
            <p className="text-slate-400 mb-4 text-sm">
              Monitor and manage moderation cases across your community.
            </p>
            <div className="mt-8">
              <h3 className="text-xl font-semibold text-white mb-2">
                Unable to load cases
              </h3>
              <p className="text-slate-400">
                {error instanceof Error
                  ? error.message
                  : "An error occurred while fetching moderation cases."}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
