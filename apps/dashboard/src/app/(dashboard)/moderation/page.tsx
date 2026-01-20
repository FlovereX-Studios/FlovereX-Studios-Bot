import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { fetchModerationCases } from "@/lib/moderation";
import { ModerationQueue } from "@/components/ModerationQueue";

export default async function ModerationPage() {
  const session = getSession();
  if (!session) {
    redirect("/auth/login");
  }

  const cases = await fetchModerationCases({ limit: 50 });

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h3 className="text-xl font-semibold text-slate-100">
          Live Moderation Queue
        </h3>
        <p className="text-sm text-slate-400">
          Events from Discord are mirrored here in seconds. Filter by guild or
          status in future updates.
        </p>
      </header>
      <ModerationQueue cases={cases} />
    </section>
  );
}
