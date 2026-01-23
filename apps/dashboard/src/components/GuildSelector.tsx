"use client";

import { useState } from "react";
import { setSelectedGuild } from "@/lib/actions";
import type { SessionPayload } from "@/lib/session";

interface GuildSelectorProps {
  session: SessionPayload;
  onGuildChange?: (guildId: string) => void;
}

export function GuildSelector({ session, onGuildChange }: GuildSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedGuild = session.adminGuilds.find(
    (g) => g.id === session.selectedGuildId,
  );

  async function handleGuildChange(guildId: string) {
    if (guildId === session.selectedGuildId) {
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await setSelectedGuild(guildId);

      if (result.success) {
        setIsOpen(false);
        // Trigger page refresh or callback
        onGuildChange?.(guildId);
        // Refresh the page to reload data for new guild
        window.location.reload();
      } else {
        setError(result.error || "Failed to change guild");
      }
    } catch (err) {
      setError("An error occurred while changing guild");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  if (session.adminGuilds.length === 0) {
    return (
      <div className="px-4 py-2 bg-red-900/20 border border-red-700/50 rounded text-red-400 text-sm">
        No guilds available
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading}
        className="w-full px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800 border border-gray-700 rounded-lg text-left text-white font-medium transition-colors flex items-center justify-between"
      >
        <span className="truncate flex items-center gap-2">
          {selectedGuild?.icon && (
            <img
              src={`https://cdn.discordapp.com/icons/${selectedGuild.id}/${selectedGuild.icon}.png`}
              alt={selectedGuild.name}
              className="w-5 h-5 rounded-full"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
          {selectedGuild?.name || "Select Guild"}
        </span>
        <span className={`transition-transform ${isOpen ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>

      {error && (
        <div className="mt-2 p-2 bg-red-900/20 border border-red-700/50 rounded text-red-400 text-sm">
          {error}
        </div>
      )}

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-50">
          <div className="max-h-60 overflow-y-auto">
            {session.adminGuilds.map((guild) => (
              <button
                key={guild.id}
                onClick={() => handleGuildChange(guild.id)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-left border-b border-gray-700/50 last:border-b-0 flex items-center gap-3 transition-colors ${
                  guild.id === session.selectedGuildId
                    ? "bg-blue-900/30 text-blue-300 hover:bg-blue-900/40"
                    : "text-gray-300 hover:bg-gray-700/50"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {guild.icon && (
                  <img
                    src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`}
                    alt={guild.name}
                    className="w-8 h-8 rounded-full"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{guild.name}</p>
                  <p className="text-xs text-gray-500 truncate">{guild.id}</p>
                </div>
                {guild.id === session.selectedGuildId && (
                  <span className="text-blue-400 font-bold">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
