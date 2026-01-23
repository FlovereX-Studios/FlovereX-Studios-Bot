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

import { ModerationCase } from "@/lib/moderation";

function statusColor(status: string) {
  switch (status) {
    case "OPEN":
      return "bg-green-500/10 text-green-400 border-green-500/30";
    case "REVIEW":
      return "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";
    case "RESOLVED":
      return "bg-gray-500/10 text-gray-400 border-gray-500/30";
    case "APPEALED":
      return "bg-red-500/10 text-red-400 border-red-500/30";
    default:
      return "bg-gray-500/10 text-gray-400 border-gray-500/30";
  }
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch (error) {
    return value;
  }
}

export function ModerationQueue({ cases }: { cases: ModerationCase[] }) {
  if (!cases.length) {
    return (
      <div className="card p-12 text-center">
        <h3 className="text-lg font-semibold text-white">
          No moderation cases yet
        </h3>
        <p className="mt-2 text-sm text-gray-500">
          Final warnings, strikes, and actions synced from Discord will appear
          here in real time.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg overflow-hidden">
      <table className="min-w-full border-collapse">
        <thead className="bg-[#141414]">
          <tr className="text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
            <th className="px-6 py-4">Case</th>
            <th className="px-6 py-4">Member</th>
            <th className="px-6 py-4">Action</th>
            <th className="px-6 py-4">Reason</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Created</th>
          </tr>
        </thead>
        <tbody>
          {cases.map((item) => (
            <tr
              key={item._id}
              className="border-t border-[#1f1f1f] bg-[#0a0a0a] text-sm text-gray-300 hover:bg-[#141414] transition-colors"
            >
              <td className="px-6 py-4">
                <div className="font-semibold text-white">
                  #{item.caseNumber}
                </div>
                <div className="text-xs text-gray-600">{item.guildId}</div>
              </td>
              <td className="px-6 py-4">
                <div className="font-medium text-white">
                  {item.targetTag || item.targetUserId}
                </div>
                <div className="text-xs text-gray-600">
                  ID {item.targetUserId}
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="inline-flex items-center rounded-md bg-blue-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-400 border border-blue-500/30">
                  {item.action}
                </span>
              </td>
              <td className="px-6 py-4 max-w-[260px]">
                <p className="line-clamp-2 text-sm text-gray-400">
                  {item.reason || "No reason provided"}
                </p>
              </td>
              <td className="px-6 py-4">
                <span
                  className={`inline-flex items-center rounded-md border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${statusColor(item.status)}`}
                >
                  {item.status}
                </span>
              </td>
              <td className="px-6 py-4 text-sm text-gray-400">
                {formatDate(item.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
