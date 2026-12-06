import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { formatDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Audit trail — BudgetBrick" };

export default async function AuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  await getProjectForUser(id, user);
  const { events } = await getProjectData(id);

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-md border border-line bg-card px-4 py-3 text-sm">
        <Lock className="mt-0.5 size-4 shrink-0 text-blueprint" />
        <span>Append-only. Nobody — owner, contractor or us — can edit or delete these entries.</span>
      </p>

      {events.length === 0 ? (
        <div className="grid-paper rounded-lg border border-dashed border-line p-8 text-center">
          <p className="font-medium">No entries yet</p>
          <p className="mt-1 text-sm text-muted">Every signature, proof, change and payment is logged here as it happens.</p>
        </div>
      ) : (
        <ol className="relative rounded-lg border border-line bg-card">
          {events.map((e) => (
            <li key={e.id} className="grid gap-1 border-b border-line p-4 last:border-b-0 sm:grid-cols-[9rem_1fr] sm:gap-4">
              <time dateTime={e.createdAt.toISOString()} className="font-mono tabular text-xs text-muted sm:pt-0.5">
                {formatDateTime(e.createdAt)}
              </time>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{e.actorName}</span>
                  <Badge tone={e.actorRole === "owner" ? "blue" : "brick"}>{e.actorRole === "owner" ? "Owner" : "Contractor"}</Badge>
                  <span>{e.action}</span>
                </p>
                {e.detail && <p className="mt-1 break-words text-sm text-muted">{e.detail}</p>}
                {e.device && <p className="mt-1 font-mono text-xs text-muted">{e.device}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
