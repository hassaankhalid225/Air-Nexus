import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { listContractorsForOwner } from "@/lib/projects";
import { NewProjectForm } from "./new-project-form";

export const metadata = { title: "New project — BudgetBrick" };

export default async function NewProjectPage() {
  const user = await requireUser();

  if (user.role !== "owner") {
    return (
      <div className="mx-auto max-w-lg rounded-lg border border-line bg-card p-8 text-center">
        <p className="text-lg font-medium">Only the owner starts a project</p>
        <p className="mt-1 text-sm text-muted">
          As a contractor, you will see a project here as soon as an owner adds you to it. You then review and sign the baseline.
        </p>
        <Link href="/projects" className="mt-4 inline-flex h-10 items-center gap-2 rounded-md border border-line px-4 text-sm font-medium hover:border-ink/40">
          <ArrowLeft className="size-4" /> Back to projects
        </Link>
      </div>
    );
  }

  const contractors = await listContractorsForOwner(user.id);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/projects" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Projects
      </Link>
      <p className="mt-4 font-mono text-xs uppercase tracking-widest text-muted">New contract</p>
      <h1 className="mt-1 text-2xl font-semibold">Start a project</h1>
      <p className="mt-1 max-w-xl text-sm text-muted">
        Write down the payment stages you agreed with your contractor. Both of you sign this baseline before any work starts — every later change is measured against it.
      </p>
      <NewProjectForm contractors={contractors} />
    </div>
  );
}
