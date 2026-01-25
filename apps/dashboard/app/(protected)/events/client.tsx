"use client";

import { useState } from "react";
import {
  Button,
  Card,
  FormField,
  SuccessBanner,
  ErrorBanner,
} from "@/components/ui";

interface EventsClientProps {
  guildId: string;
}

interface ScheduledEvent {
  id: string;
  name: string;
  description: string;
  cronExpression: string;
  nextRun: string;
  enabled: boolean;
}

const MOCK_EVENTS: ScheduledEvent[] = [
  {
    id: "1",
    name: "Daily Announcement",
    description: "Post daily news in #announcements",
    cronExpression: "0 9 * * *",
    nextRun: "2026-01-24 09:00",
    enabled: true,
  },
];

export default function EventsClient({ guildId }: EventsClientProps) {
  const [events, setEvents] = useState<ScheduledEvent[]>(MOCK_EVENTS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    name: "",
    description: "",
    cronExpression: "0 9 * * *",
  });

  const handleCreate = async () => {
    if (!newEvent.name || !newEvent.cronExpression) {
      setError("Name and cron expression required");
      return;
    }

    setIsLoading(true);
    try {
      const evt: ScheduledEvent = {
        id: String(events.length + 1),
        name: newEvent.name,
        description: newEvent.description,
        cronExpression: newEvent.cronExpression,
        nextRun: new Date().toISOString(),
        enabled: true,
      };
      setEvents([...events, evt]);
      setSuccess("Event scheduled!");
      setNewEvent({ name: "", description: "", cronExpression: "0 9 * * *" });
      setShowForm(false);
    } catch (err) {
      setError("Failed to create event");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleEvent = (id: string) => {
    setEvents(
      events.map((e) => (e.id === id ? { ...e, enabled: !e.enabled } : e)),
    );
  };

  const handleDelete = (id: string) => {
    if (!confirm("Delete this event?")) return;
    setEvents(events.filter((e) => e.id !== id));
    setSuccess("Event deleted");
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-6xl">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Events</h1>
            <p className="text-gray-400">
              Schedule automated events and announcements
            </p>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ Schedule Event"}
          </Button>
        </div>

        {error && (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        )}
        {success && (
          <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />
        )}

        {showForm && (
          <div className="mb-8">
            <Card title="Schedule New Event">
              <div className="space-y-4">
                <FormField label="Event Name">
                  <input
                    type="text"
                    value={newEvent.name}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    placeholder="e.g., Daily Announcement"
                  />
                </FormField>

                <FormField label="Description">
                  <input
                    type="text"
                    value={newEvent.description}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, description: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    placeholder="What will this event do?"
                  />
                </FormField>

                <FormField label="Cron Expression (UTC)">
                  <input
                    type="text"
                    value={newEvent.cronExpression}
                    onChange={(e) =>
                      setNewEvent({
                        ...newEvent,
                        cronExpression: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    placeholder="0 9 * * * (9 AM daily)"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Format: minute hour day month weekday |{" "}
                    {newEvent.cronExpression}
                  </p>
                </FormField>

                <Button
                  onClick={handleCreate}
                  disabled={isLoading}
                  isLoading={isLoading}
                >
                  Schedule Event
                </Button>
              </div>
            </Card>
          </div>
        )}

        {events.length > 0 ? (
          <div className="space-y-4">
            {events.map((evt) => (
              <Card
                key={evt.id}
                title={evt.name}
                description={evt.description || "No description"}
              >
                <div className="space-y-3">
                  <div className="bg-gray-800/50 p-3 rounded text-sm">
                    <p className="text-gray-400">
                      Cron:{" "}
                      <span className="font-mono text-gray-200">
                        {evt.cronExpression}
                      </span>
                    </p>
                    <p className="text-gray-400 mt-1">
                      Next Run: {evt.nextRun}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant={evt.enabled ? "primary" : "secondary"}
                      onClick={() => toggleEvent(evt.id)}
                    >
                      {evt.enabled ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => handleDelete(evt.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No events scheduled yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
