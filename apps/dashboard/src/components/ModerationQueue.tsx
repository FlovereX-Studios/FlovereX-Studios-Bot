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
      return "bg-emerald-500/20 text-emerald-200 border-emerald-400/40";
    case "REVIEW":
      return "bg-amber-500/20 text-amber-200 border-amber-400/40";
    case "RESOLVED":
      return "bg-slate-500/20 text-slate-200 border-slate-400/40";
    case "APPEALED":
      return "bg-rose-500/20 text-rose-200 border-rose-400/40";
    default:
      return "bg-slate-500/20 text-slate-200 border-slate-400/40";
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
      <div className="glass-panel p-10 text-center text-slate-300">
        <h3 className="text-xl font-semibold text-slate-100">
          No moderation cases yet
        </h3>
        <p className="mt-2 text-sm text-slate-400">
          Final warnings, strikes, and actions synced from Discord will appear
          here in real time.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel overflow-hidden">
      <table className="min-w-full border-collapse">
        <thead className="bg-slate-900/60">
          <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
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
              className="border-t border-slate-800/60 bg-slate-950/40 text-sm text-slate-200 hover:bg-slate-900/60"
            >
              <td className="px-6 py-4">
                <div className="font-medium text-slate-100">
                  #{item.caseNumber}
                </div>
                <div className="text-xs text-slate-400">{item.guildId}</div>
              </td>
              <td className="px-6 py-4">
                <div className="font-medium text-slate-100">
                  {item.targetTag || item.targetUserId}
                </div>
                <div className="text-xs text-slate-400">
                  ID {item.targetUserId}
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="inline-flex items-center rounded-lg bg-violet-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-violet-200">
                  {item.action}
                </span>
              </td>
              <td className="px-6 py-4 max-w-[260px]">
                <p className="line-clamp-2 text-sm text-slate-300">
                  {item.reason || "No reason provided"}
                </p>
              </td>
              <td className="px-6 py-4">
                <span
                  className={`inline-flex items-center rounded-lg border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${statusColor(item.status)}`}
                >
                  {item.status}
                </span>
              </td>
              <td className="px-6 py-4 text-sm text-slate-300">
                {formatDate(item.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
