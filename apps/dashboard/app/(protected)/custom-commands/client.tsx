"use client";

import { useState } from "react";
import {
  Button,
  Card,
  FormField,
  SuccessBanner,
  ErrorBanner,
} from "@/components/ui";

interface CustomCommandsClientProps {
  guildId: string;
}

interface CustomCommand {
  id: string;
  name: string;
  description: string;
  response: string;
}

const MOCK_COMMANDS: CustomCommand[] = [
  {
    id: "1",
    name: "rules",
    description: "Display server rules",
    response: "Please follow these rules: 1. Be respectful...",
  },
  {
    id: "2",
    name: "help",
    description: "Show available commands",
    response: "Commands: !rules, !help, !info",
  },
];

export default function CustomCommandsClient({
  guildId,
}: CustomCommandsClientProps) {
  const [commands, setCommands] = useState<CustomCommand[]>(MOCK_COMMANDS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newCmd, setNewCmd] = useState({
    name: "",
    description: "",
    response: "",
  });

  const handleCreate = async () => {
    if (!newCmd.name || !newCmd.response) {
      setError("Name and response are required");
      return;
    }

    setIsLoading(true);
    try {
      const cmd: CustomCommand = {
        id: String(commands.length + 1),
        name: newCmd.name,
        description: newCmd.description,
        response: newCmd.response,
      };
      setCommands([...commands, cmd]);
      setSuccess("Command created!");
      setNewCmd({ name: "", description: "", response: "" });
      setShowForm(false);
    } catch (err) {
      setError("Failed to create command");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this command?")) return;
    try {
      setCommands(commands.filter((c) => c.id !== id));
      setSuccess("Command deleted");
    } catch (err) {
      setError("Failed to delete command");
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-6xl">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">
              Custom Commands
            </h1>
            <p className="text-gray-400">
              Create and manage custom bot commands
            </p>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ New Command"}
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
            <Card title="Create New Command">
              <div className="space-y-4">
                <FormField label="Command Name">
                  <input
                    type="text"
                    value={newCmd.name}
                    onChange={(e) =>
                      setNewCmd({ ...newCmd, name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    placeholder="e.g., rules"
                  />
                </FormField>

                <FormField label="Description">
                  <input
                    type="text"
                    value={newCmd.description}
                    onChange={(e) =>
                      setNewCmd({ ...newCmd, description: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    placeholder="What does this command do?"
                  />
                </FormField>

                <FormField label="Response">
                  <textarea
                    value={newCmd.response}
                    onChange={(e) =>
                      setNewCmd({ ...newCmd, response: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500 h-24"
                    placeholder="What should the bot respond with?"
                  />
                </FormField>

                <Button
                  onClick={handleCreate}
                  disabled={isLoading}
                  isLoading={isLoading}
                >
                  Create Command
                </Button>
              </div>
            </Card>
          </div>
        )}

        {commands.length > 0 ? (
          <div className="space-y-4">
            {commands.map((cmd) => (
              <Card
                key={cmd.id}
                title={`!${cmd.name}`}
                description={cmd.description}
              >
                <div className="space-y-3">
                  <div className="bg-gray-800/50 p-3 rounded text-sm text-gray-300">
                    <p className="text-gray-400 text-xs mb-1">Response:</p>
                    <p>{cmd.response}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" disabled={true}>
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => handleDelete(cmd.id)}
                      disabled={isLoading}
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
            <p>No commands created yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
