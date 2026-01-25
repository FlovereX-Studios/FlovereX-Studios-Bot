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

"use client";

import { useState } from "react";
import { saveBotSettings, saveAutomodConfig } from "@/lib/actions";
import { Button, Card, SuccessBanner, ErrorBanner } from "@/components/ui";

export default function BotSettingsClient() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveGeneral = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData(e.currentTarget);
      const prefix = formData.get("prefix");
      const status = formData.get("status");
      const guildId = process.env.NEXT_PUBLIC_GUILD_ID || "YOUR_GUILD_ID";

      const result = await saveBotSettings(guildId, {
        prefix,
        status,
      });

      if (result.success) {
        setSuccess("General settings saved successfully!");
      } else {
        setError(result.error || "Failed to save settings");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAutomod = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData(e.currentTarget);
      const guildId = process.env.NEXT_PUBLIC_GUILD_ID || "YOUR_GUILD_ID";

      const config = {
        enabled: formData.get("automodEnabled") === "on",
        rules: {
          spam: formData.get("spam") === "on",
          invites: formData.get("invites") === "on",
          badWords: formData.get("badWords") === "on",
        },
      };

      const result = await saveAutomodConfig(guildId, config);

      if (result.success) {
        setSuccess("AutoMod settings saved successfully!");
      } else {
        setError(result.error || "Failed to save AutoMod settings");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-4xl">
        <h1 className="text-4xl font-bold text-white mb-2">Bot Settings</h1>
        <p className="text-gray-400 mb-8">
          Configure bot behavior and preferences
        </p>

        {success && (
          <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />
        )}
        {error && (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        )}

        <div className="space-y-6">
          {/* General Settings */}
          <Card title="General Settings">
            <form onSubmit={handleSaveGeneral} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Bot Prefix
                </label>
                <input
                  type="text"
                  name="prefix"
                  defaultValue="!"
                  className="w-full bg-gray-800 border border-gray-700 rounded px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Bot Status
                </label>
                <select
                  name="status"
                  defaultValue="online"
                  className="w-full bg-gray-800 border border-gray-700 rounded px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="online">Online</option>
                  <option value="idle">Idle</option>
                  <option value="dnd">Do Not Disturb</option>
                  <option value="invisible">Invisible</option>
                </select>
              </div>
              <Button variant="primary" isLoading={loading}>
                Save General Settings
              </Button>
            </form>
          </Card>

          {/* AutoMod Settings */}
          <Card title="AutoMod Settings">
            <form onSubmit={handleSaveAutomod} className="space-y-3">
              <div className="space-y-3">
                <label className="flex items-center p-3 bg-gray-800 rounded cursor-pointer hover:bg-gray-700 transition-colors">
                  <input
                    type="checkbox"
                    name="automodEnabled"
                    defaultChecked
                    className="w-4 h-4"
                  />
                  <span className="ml-3 text-gray-300">Enable AutoMod</span>
                </label>
                <label className="flex items-center p-3 bg-gray-800 rounded cursor-pointer hover:bg-gray-700 transition-colors">
                  <input
                    type="checkbox"
                    name="spam"
                    defaultChecked
                    className="w-4 h-4"
                  />
                  <span className="ml-3 text-gray-300">Spam detection</span>
                </label>
                <label className="flex items-center p-3 bg-gray-800 rounded cursor-pointer hover:bg-gray-700 transition-colors">
                  <input
                    type="checkbox"
                    name="invites"
                    defaultChecked
                    className="w-4 h-4"
                  />
                  <span className="ml-3 text-gray-300">Invite link filter</span>
                </label>
                <label className="flex items-center p-3 bg-gray-800 rounded cursor-pointer hover:bg-gray-700 transition-colors">
                  <input type="checkbox" name="badWords" className="w-4 h-4" />
                  <span className="ml-3 text-gray-300">Bad word filter</span>
                </label>
              </div>
              <Button variant="primary" isLoading={loading}>
                Save AutoMod Settings
              </Button>
            </form>
          </Card>

          {/* Logging */}
          <Card title="Logging">
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Moderation Log Channel
                </label>
                <select className="w-full bg-gray-800 border border-gray-700 rounded px-4 py-2 text-white focus:border-blue-500 focus:outline-none">
                  <option value="">Select channel...</option>
                  <option>#mod-logs</option>
                  <option>#general</option>
                </select>
              </div>
              <Button variant="primary">Save Logging Settings</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
