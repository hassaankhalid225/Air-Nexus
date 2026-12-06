import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { ProjectTabs } from "@/components/project/tabs";
import { waitingCounts } from "@/lib/domain";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const { project, ownerName, contractorName, contractorEmail } = await getProjectForUser(id, user);
  const data = await getProjectData(id);
  const isOwner = project.ownerId === user.id;
  // Badges count items waiting on *this* user.
  const forMe = waitingCounts(isOwner ? "owner" : "contractor", data.milestones, data.changeOrders, data.payments);

  return (
    <div>
      <div className="no-print">
        <Link href="/projects" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> All projects
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold">{project.title}</h1>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
              <MapPin className="size-3.5" /> {project.location}
              {project.plotSize ? ` · ${project.plotSize}` : ""}
            </p>
          </div>
          <p className="text-sm text-muted">
            Owner <span className="font-medium text-ink">{ownerName}</span> · Contractor{" "}
            <span className="font-medium text-ink">{contractorName}</span>
            {isOwner && (
              <span className="mt-0.5 block text-xs sm:text-right">
                Contractor signs in with <span className="font-mono text-ink">{contractorEmail}</span>
              </span>
            )}
          </p>
        </div>
        <div className="mt-4 border-b border-line">
          <ProjectTabs id={id} counts={{ changes: forMe.changes, payments: forMe.payments }} />
        </div>
      </div>
      <div className="pt-6">{children}</div>
    </div>
  );
}
