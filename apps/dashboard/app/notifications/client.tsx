"use client";

import { useState } from "react";
import { Button, Card, SuccessBanner, ErrorBanner } from "@/components/ui";

interface NotificationsClientProps {
  guildId: string;
}

export default function NotificationsClient({
  guildId,
}: NotificationsClientProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [preferences, setPreferences] = useState({
    moderation: true,
    levels: true,
    events: true,
    announcements: true,
    quietHours: false,
    quietStart: "22:00",
    quietEnd: "08:00",
  });

  const handleToggle = (key: string) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // TODO: Call API to save preferences
      setSuccess("Notification preferences saved!");
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold text-white mb-2">Notifications</h1>
        <p className="text-gray-400 mb-8">Configure notification preferences</p>

        {success && (
          <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />
        )}

        {/* Notification Types */}
        <Card title="Notification Types">
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.moderation}
                onChange={() => handleToggle("moderation")}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-white">Moderation Alerts</p>
                <p className="text-sm text-gray-400">
                  Ban, kick, and timeout notifications
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.levels}
                onChange={() => handleToggle("levels")}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-white">Level Updates</p>
                <p className="text-sm text-gray-400">
                  Member level-up notifications
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.events}
                onChange={() => handleToggle("events")}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-white">Event Notifications</p>
                <p className="text-sm text-gray-400">
                  Scheduled event reminders
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.announcements}
                onChange={() => handleToggle("announcements")}
                className="w-4 h-4 rounded"
              />
              <div className="flex-1">
                <p className="font-medium text-white">Announcements</p>
                <p className="text-sm text-gray-400">
                  Important server announcements
                </p>
              </div>
            </label>
          </div>
        </Card>

        {/* Quiet Hours */}
        <div className="mt-6">
          <Card title="Quiet Hours">
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.quietHours}
                  onChange={() => handleToggle("quietHours")}
                  className="w-4 h-4 rounded"
                />
                <span className="text-white">
                  Enable quiet hours (suppress non-urgent notifications)
                </span>
              </label>

              {preferences.quietHours && (
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Start Time (UTC)
                    </label>
                    <input
                      type="time"
                      value={preferences.quietStart}
                      onChange={(e) =>
                        setPreferences({
                          ...preferences,
                          quietStart: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      End Time (UTC)
                    </label>
                    <input
                      type="time"
                      value={preferences.quietEnd}
                      onChange={(e) =>
                        setPreferences({
                          ...preferences,
                          quietEnd: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Save Button */}
        <div className="mt-8">
          <Button
            onClick={handleSave}
            disabled={isLoading}
            isLoading={isLoading}
          >
            Save Preferences
          </Button>
        </div>
      </div>
    </div>
  );
}
