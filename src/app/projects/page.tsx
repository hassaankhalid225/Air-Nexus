import Link from "next/link";
import { Plus, MapPin } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { listProjects } from "@/lib/projects";
import { formatPKR } from "@/lib/format";
import { isSigned, waitingCounts } from "@/lib/domain";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Projects — BudgetBrick" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = await listProjects(user);
  const isOwner = user.role === "owner";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">{isOwner ? "Your sites" : "Sites you're building"}</p>
          <h1 className="mt-1 text-2xl font-semibold">Projects</h1>
        </div>
        {isOwner && (
          <Link href="/projects/new" className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-paper hover:bg-ink/85">
            <Plus className="size-4" /> New project
          </Link>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="grid-paper mt-6 rounded-lg border border-dashed border-line p-10 text-center">
          <p className="text-lg font-medium">No projects yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            {isOwner
              ? "Start one with your plot, your contractor and the payment stages you agreed on."
              : "When an owner adds you as their contractor, the project shows up here for you to sign."}
          </p>
          {isOwner && (
            <Link href="/projects/new" className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-paper">
              <Plus className="size-4" /> Start a project
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {projects.map(({ project, ownerName, contractorName, ledger, milestones, changeOrders, payments }) => {
            const verified = milestones.filter((m) => m.status === "verified").length;
            const signed = isSigned(project);
            const forMe = waitingCounts(isOwner ? "owner" : "contractor", milestones, changeOrders, payments);
            const waitingOnMe =
              forMe.milestones + forMe.changes + forMe.payments > 0 || !(isOwner ? project.ownerSignedAt : project.contractorSignedAt);
            return (
              <li key={project.id}>
                <Link href={`/projects/${project.id}`} className="block rounded-lg border border-line bg-card p-5 transition hover:border-ink/40">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">{project.title}</h2>
                      <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                        <MapPin className="size-3.5" /> {project.location}
                      </p>
                    </div>
                    {!signed ? <Badge tone="warn">Awaiting signatures</Badge> : waitingOnMe ? <Badge tone="brick">Needs you</Badge> : <Badge tone="ok">Up to date</Badge>}
                  </div>
                  <p className="mt-3 text-sm text-muted">
                    {isOwner ? `Contractor: ${contractorName}` : `Owner: ${ownerName}`}
                  </p>
                  <div className="mt-4 h-1.5 overflow-hidden rounded bg-line">
                    <div className="h-full bg-blueprint" style={{ width: `${milestones.length ? (verified / milestones.length) * 100 : 0}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{verified} of {milestones.length} milestones verified</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Contract total</dt>
                      <dd className="font-mono tabular font-medium">{formatPKR(ledger.contractTotal)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Net payable</dt>
                      <dd className="font-mono tabular font-semibold text-brick">{formatPKR(ledger.netPayable)}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
