"use client";

import { useState, useEffect } from "react";
import { fetchModerationCases, ModerationCase } from "@/lib/moderation";
import { ModerationQueue } from "./ModerationQueue";

export function ModerationPageClient() {
  const [cases, setCases] = useState<ModerationCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [actionFilter, setActionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [userIdFilter, setUserIdFilter] = useState("");

  useEffect(() => {
    // Debounce filter changes to prevent excessive API calls (500ms delay)
    const debounceTimer = setTimeout(() => {
      const loadCases = async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await fetchModerationCases({
            limit: 100,
            action: actionFilter || undefined,
            status: statusFilter || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            targetUserId: userIdFilter || undefined,
          });
          setCases(data);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to load cases");
        } finally {
          setLoading(false);
        }
      };

      loadCases();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [actionFilter, statusFilter, startDate, endDate, userIdFilter]);

  const handleReset = () => {
    setActionFilter("");
    setStatusFilter("");
    setStartDate("");
    setEndDate("");
    setUserIdFilter("");
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl">
      {/* Filter Panel */}
      <div className="card">
        <h2 className="text-base font-semibold text-white mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Action Filter */}
          <div className="flex flex-col">
            <label className="text-xs font-medium text-gray-400 mb-2">
              Action Type
            </label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-md text-white text-sm focus:outline-none focus:border-gray-600 transition-colors"
            >
              <option value="">All actions</option>
              <option value="ban">Ban</option>
              <option value="kick">Kick</option>
              <option value="timeout">Timeout</option>
              <option value="warn">Warn</option>
              <option value="strike">Strike</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex flex-col">
            <label className="text-xs font-medium text-gray-400 mb-2">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-md text-white text-sm focus:outline-none focus:border-gray-600 transition-colors"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="appealed">Appealed</option>
            </select>
          </div>

          {/* User ID Filter */}
          <div className="flex flex-col">
            <label className="text-xs font-medium text-gray-400 mb-2">
              User ID
            </label>
            <input
              type="text"
              value={userIdFilter}
              onChange={(e) => setUserIdFilter(e.target.value)}
              placeholder="Enter Discord ID..."
              className="px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-md text-white text-sm focus:outline-none focus:border-gray-600 transition-colors placeholder-gray-600"
            />
          </div>

          {/* Start Date */}
          <div className="flex flex-col">
            <label className="text-xs font-medium text-gray-400 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-md text-white text-sm focus:outline-none focus:border-gray-600 transition-colors"
            />
          </div>

          {/* End Date */}
          <div className="flex flex-col">
            <label className="text-xs font-medium text-gray-400 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-md text-white text-sm focus:outline-none focus:border-gray-600 transition-colors"
            />
          </div>
        </div>

        {/* Reset Button */}
        <div className="mt-4">
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#242424] border border-[#2a2a2a] hover:border-gray-600 text-white text-sm rounded-md font-medium transition-all"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Moderation Queue */}
      <div className="card">
        <h1 className="text-xl font-bold text-white mb-1">Moderation Queue</h1>
        <p className="text-gray-500 mb-6 text-sm">
          {loading
            ? "Loading cases..."
            : `${cases.length} case${cases.length !== 1 ? "s" : ""} found`}
        </p>

        {error ? (
          <div className="mt-8 text-center py-12">
            <h3 className="text-lg font-semibold text-white mb-2">
              Unable to load cases
            </h3>
            <p className="text-gray-500">{error}</p>
          </div>
        ) : loading ? (
          <div className="mt-8 text-center py-12">
            <p className="text-gray-500">Loading cases...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="mt-8 text-center py-12">
            <p className="text-gray-500">
              No cases found matching your filters.
            </p>
          </div>
        ) : (
          <div className="mt-2">
            <ModerationQueue cases={cases} />
          </div>
        )}
      </div>
    </div>
  );
}
