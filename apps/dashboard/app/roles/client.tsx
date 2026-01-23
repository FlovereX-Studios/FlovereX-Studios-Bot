"use client";

import { useState } from "react";
import {
  Button,
  Card,
  FormField,
  SuccessBanner,
  ErrorBanner,
} from "@/components/ui";

interface RolesClientProps {
  guildId: string;
}

interface Role {
  id: string;
  name: string;
  members: number;
  permissions: string[];
}

const MOCK_ROLES: Role[] = [
  {
    id: "1",
    name: "Moderator",
    members: 5,
    permissions: ["kick", "ban", "mute"],
  },
  {
    id: "2",
    name: "Member",
    members: 150,
    permissions: ["send_messages"],
  },
];

export default function RolesClient({ guildId }: RolesClientProps) {
  const [roles, setRoles] = useState<Role[]>(MOCK_ROLES);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newRole, setNewRole] = useState({
    name: "",
    permissions: [] as string[],
  });

  const handleCreateRole = async () => {
    if (!newRole.name.trim()) {
      setError("Role name is required");
      return;
    }

    setIsLoading(true);
    try {
      // TODO: Call API to create role
      const role: Role = {
        id: String(roles.length + 1),
        name: newRole.name,
        members: 0,
        permissions: newRole.permissions,
      };
      setRoles([...roles, role]);
      setSuccess("Role created successfully!");
      setNewRole({ name: "", permissions: [] });
      setShowForm(false);
    } catch (err) {
      setError("Failed to create role");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRole = async (id: string) => {
    if (!confirm("Delete this role?")) return;
    setIsLoading(true);
    try {
      // TODO: Call API to delete role
      setRoles(roles.filter((r) => r.id !== id));
      setSuccess("Role deleted");
    } catch (err) {
      setError("Failed to delete role");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-6xl">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Roles</h1>
            <p className="text-gray-400">
              Manage bot-assigned roles and permissions
            </p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} disabled={isLoading}>
            {showForm ? "Cancel" : "+ New Role"}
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
            <Card title="Create New Role">
              <div className="space-y-4">
                <FormField label="Role Name">
                  <input
                    type="text"
                    value={newRole.name}
                    onChange={(e) =>
                      setNewRole({ ...newRole, name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                    placeholder="e.g., Moderator"
                  />
                </FormField>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Permissions
                  </label>
                  <div className="space-y-2">
                    {[
                      { id: "kick", label: "Kick Members" },
                      { id: "ban", label: "Ban Members" },
                      { id: "mute", label: "Timeout Members" },
                    ].map((perm) => (
                      <label
                        key={perm.id}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newRole.permissions.includes(perm.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewRole({
                                ...newRole,
                                permissions: [...newRole.permissions, perm.id],
                              });
                            } else {
                              setNewRole({
                                ...newRole,
                                permissions: newRole.permissions.filter(
                                  (p) => p !== perm.id,
                                ),
                              });
                            }
                          }}
                          className="w-4 h-4 rounded"
                        />
                        <span className="text-gray-300 text-sm">
                          {perm.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={handleCreateRole}
                  disabled={isLoading}
                  isLoading={isLoading}
                >
                  Create Role
                </Button>
              </div>
            </Card>
          </div>
        )}

        {roles.length > 0 ? (
          <div className="space-y-4">
            {roles.map((role) => (
              <Card
                key={role.id}
                title={role.name}
                description={`${role.members} members`}
              >
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-400 mb-2">Permissions:</p>
                    <div className="flex flex-wrap gap-2">
                      {role.permissions.length > 0 ? (
                        role.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="px-2 py-1 bg-blue-900/30 text-blue-300 rounded text-xs"
                          >
                            {perm}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-500 text-sm">
                          No permissions
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="secondary" disabled={true}>
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => handleDeleteRole(role.id)}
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
            <p>No roles created yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
