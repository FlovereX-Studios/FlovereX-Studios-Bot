"use client";

import { useState } from "react";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { saveBotSettings } from "@/lib/actions";
import {
  Button,
  Card,
  FormField,
  SuccessBanner,
  ErrorBanner,
} from "@/components/ui";

interface QuickSetupClientProps {
  guildId: string;
}

type SetupStep =
  | "welcome"
  | "prefix"
  | "verification"
  | "moderation"
  | "complete";

export default function QuickSetupClient({ guildId }: QuickSetupClientProps) {
  const [currentStep, setCurrentStep] = useState<SetupStep>("welcome");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    prefix: "!",
    verificationRequired: true,
    moderationEnabled: true,
    automodEnabled: true,
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = async () => {
    setError(null);
    setSuccess(null);

    if (currentStep === "welcome") {
      setCurrentStep("prefix");
    } else if (currentStep === "prefix") {
      if (!formData.prefix.trim()) {
        setError("Prefix cannot be empty");
        return;
      }
      setCurrentStep("verification");
    } else if (currentStep === "verification") {
      setCurrentStep("moderation");
    } else if (currentStep === "moderation") {
      // Save all settings
      setIsLoading(true);
      try {
        const result = await saveBotSettings(guildId, formData);
        if (result.success) {
          setSuccess("Setup complete! Your bot is ready to go.");
          setCurrentStep("complete");
        } else {
          setError(result.error || "Failed to save settings");
        }
      } catch (err) {
        setError("An error occurred while saving settings");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleBack = () => {
    setError(null);
    setSuccess(null);

    if (currentStep === "prefix") {
      setCurrentStep("welcome");
    } else if (currentStep === "verification") {
      setCurrentStep("prefix");
    } else if (currentStep === "moderation") {
      setCurrentStep("verification");
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-2">Quick Setup</h1>
        <p className="text-gray-400 mb-8">
          Configure your bot in just a few steps
        </p>

        {error && (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        )}
        {success && (
          <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />
        )}

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-400">
              Step{" "}
              {[
                "welcome",
                "prefix",
                "verification",
                "moderation",
                "complete",
              ].indexOf(currentStep) + 1}{" "}
              of 5
            </span>
            <span className="text-sm font-medium text-blue-400">
              {currentStep}
            </span>
          </div>
          <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{
                width: `${((["welcome", "prefix", "verification", "moderation", "complete"].indexOf(currentStep) + 1) / 5) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Welcome Step */}
        {currentStep === "welcome" && (
          <Card title="Welcome to Quick Setup">
            <div className="text-center">
              <div className="text-6xl mb-4">👋</div>
              <h2 className="text-2xl font-bold text-white mb-3">Welcome!</h2>
              <p className="text-gray-400 mb-6">
                This quick setup will help you configure your FlovereX bot.
                You'll be able to customize the prefix, verification, and
                moderation features.
              </p>
              <p className="text-gray-500 text-sm">
                It should take about 2-3 minutes to complete.
              </p>
            </div>
          </Card>
        )}

        {/* Prefix Step */}
        {currentStep === "prefix" && (
          <Card
            title="Bot Prefix"
            description="Choose a command prefix (e.g., !, /, .)"
          >
            <FormField label="Prefix">
              <input
                type="text"
                maxLength={3}
                value={formData.prefix}
                onChange={(e) => handleInputChange("prefix", e.target.value)}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white focus:outline-none focus:border-blue-500"
                placeholder="!"
              />
            </FormField>
            <p className="text-sm text-gray-400 mt-4">
              Example: {formData.prefix}help will show available commands
            </p>
          </Card>
        )}

        {/* Verification Step */}
        {currentStep === "verification" && (
          <Card
            title="Verification"
            description="Require members to verify before accessing the server"
          >
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.verificationRequired}
                  onChange={(e) =>
                    handleInputChange("verificationRequired", e.target.checked)
                  }
                  className="w-4 h-4 rounded bg-gray-800 border border-gray-700"
                />
                <span className="text-white">
                  <p className="font-medium">Require verification</p>
                  <p className="text-sm text-gray-400">
                    Members must click a button to verify
                  </p>
                </span>
              </label>
            </div>
          </Card>
        )}

        {/* Moderation Step */}
        {currentStep === "moderation" && (
          <Card
            title="Moderation"
            description="Enable automated moderation and safety features"
          >
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.moderationEnabled}
                  onChange={(e) =>
                    handleInputChange("moderationEnabled", e.target.checked)
                  }
                  className="w-4 h-4 rounded bg-gray-800 border border-gray-700"
                />
                <span className="text-white">
                  <p className="font-medium">Enable moderation commands</p>
                  <p className="text-sm text-gray-400">
                    Ban, kick, timeout members
                  </p>
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.automodEnabled}
                  onChange={(e) =>
                    handleInputChange("automodEnabled", e.target.checked)
                  }
                  className="w-4 h-4 rounded bg-gray-800 border border-gray-700"
                />
                <span className="text-white">
                  <p className="font-medium">Enable AutoMod</p>
                  <p className="text-sm text-gray-400">
                    Automatically detect and prevent spam, harmful content
                  </p>
                </span>
              </label>
            </div>
          </Card>
        )}

        {/* Complete Step */}
        {currentStep === "complete" && (
          <Card title="Setup Complete">
            <div className="text-center">
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-2xl font-bold text-white mb-3">
                Setup Complete!
              </h2>
              <p className="text-gray-400 mb-6">
                Your FlovereX bot is now configured and ready to use.
              </p>
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-left text-sm text-gray-300 space-y-2">
                <p>
                  ✓ Prefix set to:{" "}
                  <span className="font-mono font-medium">
                    {formData.prefix}
                  </span>
                </p>
                <p>
                  ✓ Verification:{" "}
                  {formData.verificationRequired ? "Enabled" : "Disabled"}
                </p>
                <p>
                  ✓ Moderation:{" "}
                  {formData.moderationEnabled ? "Enabled" : "Disabled"}
                </p>
                <p>
                  ✓ AutoMod: {formData.automodEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>
              <p className="text-gray-500 text-sm mt-6">
                You can change these settings anytime in Bot Settings.
              </p>
            </div>
          </Card>
        )}

        {/* Navigation Buttons */}
        {currentStep !== "complete" && (
          <div className="flex gap-3 mt-8">
            <Button
              variant="secondary"
              onClick={handleBack}
              disabled={currentStep === "welcome" || isLoading}
            >
              ← Back
            </Button>
            <Button
              onClick={handleNext}
              disabled={isLoading}
              isLoading={isLoading}
            >
              {currentStep === "moderation" ? "Complete Setup" : "Next →"}
            </Button>
          </div>
        )}

        {currentStep === "complete" && (
          <div className="mt-8">
            <a
              href="/bot-settings"
              className="inline-block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors text-center"
            >
              Go to Bot Settings
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
