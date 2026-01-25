import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getModerationCases } from "@/lib/actions";
import { StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AnalyticsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const guildId = session.selectedGuildId;
  if (!guildId) {
    return (
      <div className="min-h-screen bg-gray-950 p-8">
        <div className="max-w-6xl">
          <h1 className="text-4xl font-bold text-white mb-2">Analytics</h1>
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
            <p className="text-red-400">⚠️ No guild selected</p>
            <p className="text-red-400/70 text-sm mt-1">
              Please select a server from the sidebar to view analytics.
            </p>
          </div>
        </div>
      </div>
    );
  }

  let moderationCases: any[] = [];
  let error: string | null = null;

  try {
    const result = await getModerationCases(guildId, { limit: 100 });
    if (result.success) {
      moderationCases = result.data || [];
    } else {
      error = result.error || "Failed to load analytics data";
    }
  } catch (e) {
    error = "Error connecting to the API";
    console.error("Analytics fetch error:", e);
  }

  const casesByType = moderationCases.reduce((acc: any, c) => {
    acc[c.action] = (acc[c.action] || 0) + 1;
    return acc;
  }, {});

  const totalCases = moderationCases.length;
  const resolutionTime =
    moderationCases.length > 0
      ? Math.round(
          moderationCases.reduce((sum, c) => {
            const created = new Date(c.createdAt).getTime();
            const updated = new Date(c.updatedAt).getTime();
            return sum + (updated - created);
          }, 0) /
            moderationCases.length /
            1000 /
            60,
        )
      : 0;

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-6xl">
        <h1 className="text-4xl font-bold text-white mb-2">Analytics</h1>
        <p className="text-gray-400 mb-8">View bot statistics and insights</p>

        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
            <p className="text-red-400">⚠️ {error}</p>
            <p className="text-red-400/70 text-sm mt-1">
              Make sure your guild ID is configured and the API is running.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Total Moderation Cases"
            value={totalCases}
            color="blue"
            subtext="Last 30 days"
          />
          <StatCard
            label="Total Bans"
            value={casesByType.ban || 0}
            color="red"
            subtext="Permanent actions"
          />
          <StatCard
            label="Total Timeouts"
            value={casesByType.timeout || 0}
            color="yellow"
            subtext="Temporary mutes"
          />
          <StatCard
            label="Avg Resolution Time"
            value={`${resolutionTime}m`}
            color="green"
            subtext="Minutes to resolve"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4">
              Actions Breakdown
            </h2>
            {Object.keys(casesByType).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(casesByType).map(([action, count]: any) => (
                  <div
                    key={action}
                    className="flex justify-between items-center"
                  >
                    <span className="text-gray-300 capitalize">{action}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{
                            width: `${(count / totalCases) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-white font-semibold w-8 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">
                No moderation data available
              </p>
            )}
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4">
              Recent Activity
            </h2>
            {moderationCases.length > 0 ? (
              <div className="space-y-3">
                {moderationCases.slice(0, 5).map((c, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center p-2 hover:bg-gray-800 rounded transition-colors"
                  >
                    <div>
                      <p className="text-gray-300 text-sm">
                        <span className="capitalize font-medium text-white">
                          {c.action}
                        </span>{" "}
                        - {c.reason || "No reason provided"}
                      </p>
                      <p className="text-gray-500 text-xs">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-400">
                      {c.status || "active"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No recent activity</p>
            )}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
          <h2 className="text-xl font-bold text-white mb-4">
            Moderation Cases
          </h2>
          {moderationCases.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">
                      Action
                    </th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">
                      Reason
                    </th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {moderationCases.slice(0, 10).map((c, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                            c.action === "ban"
                              ? "bg-red-900/30 text-red-400"
                              : c.action === "timeout"
                                ? "bg-yellow-900/30 text-yellow-400"
                                : c.action === "warn"
                                  ? "bg-blue-900/30 text-blue-400"
                                  : "bg-gray-800 text-gray-400"
                          }`}
                        >
                          {c.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-300">
                        {c.reason || "-"}
                      </td>
                      <td className="py-3 px-4 text-gray-500">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-medium ${
                            c.status === "active"
                              ? "text-green-400"
                              : "text-gray-400"
                          }`}
                        >
                          {c.status || "active"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No moderation cases yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
