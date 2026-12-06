import { Camera, CheckCircle2, RotateCcw } from "lucide-react";
import type { ChangeOrder, Payment } from "@/db/schema";
import { reviewChangeWork, submitChangeWork } from "@/app/projects/actions";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton, inputClass } from "@/components/ui/form";
import { MultiPhotoInput } from "@/components/ui/multi-photo-input";
import { Badge, type Tone } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { PayItem } from "./pay-item";

const WORK_LABEL: Record<ChangeOrder["workStatus"], { text: string; tone: Tone }> = {
  not_started: { text: "Work not proved yet", tone: "neutral" },
  submitted: { text: "Work done — owner to check", tone: "warn" },
  revision: { text: "Owner asked for a fix", tone: "bad" },
  verified: { text: "Work verified", tone: "ok" },
};

/** After a change is approved: contractor proves it was built (photos), owner verifies, then pays. */
export function ChangeWork({ c, isOwner, projectId, payment }: { c: ChangeOrder; isOwner: boolean; projectId: string; payment?: Payment }) {
  if (c.status !== "approved") return null;
  const hidden = { projectId, changeId: c.id };
  const label = WORK_LABEL[c.workStatus];
  const photos = c.workPhotos ?? [];

  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium">On site</p>
        <Badge tone={label.tone}>
          {c.workStatus === "verified" && <CheckCircle2 className="size-3" />}
          {label.text}
        </Badge>
        {c.workSubmittedAt && <span className="text-xs text-muted">Sent {formatDateTime(c.workSubmittedAt)}</span>}
      </div>

      {photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {photos.map((src, i) => (
            <a key={i} href={src} target="_blank" rel="noreferrer" title="Open full size">
              {/* eslint-disable-next-line @next/next/no-img-element -- stored data URL */}
              <img src={src} alt={`CO-${c.number} work photo ${i + 1}`} className="h-24 w-36 rounded border border-line object-cover" />
            </a>
          ))}
        </div>
      )}
      {c.workNote && <p className="text-sm"><span className="text-muted">Contractor&apos;s note:</span> {c.workNote}</p>}
      {c.workStatus === "revision" && c.workRevisionNote && (
        <p className="flex items-start gap-1.5 rounded bg-bad-soft px-2 py-1 text-sm text-bad">
          <RotateCcw className="mt-0.5 size-3.5 shrink-0" /> Owner asked to fix: {c.workRevisionNote}
        </p>
      )}

      {!isOwner && (c.workStatus === "not_started" || c.workStatus === "revision") && (
        <ActionForm action={submitChangeWork} hidden={hidden} className="grid gap-3 rounded-md border border-dashed border-line p-3">
          <p className="flex items-center gap-1.5 text-sm font-medium"><Camera className="size-4" /> Show the owner this change is built</p>
          <MultiPhotoInput />
          <div>
            <label htmlFor={`wnote-${c.id}`} className="block text-sm font-medium">What was done</label>
            <input id={`wnote-${c.id}`} name="note" required minLength={5} maxLength={300} placeholder="e.g. Wall moved 2 ft, plastered and cured" className={inputClass} />
          </div>
          <div><SubmitButton pendingText="Uploading…">Send to owner for checking</SubmitButton></div>
        </ActionForm>
      )}
      {!isOwner && c.workStatus === "submitted" && <p className="text-xs text-muted">Waiting for the owner to check your photos.</p>}

      {isOwner && c.workStatus === "not_started" && <p className="text-xs text-muted">The contractor will send photos when this change is built.</p>}
      {isOwner && c.workStatus === "submitted" && (
        <ActionForm action={reviewChangeWork} hidden={hidden} className="grid gap-2 rounded-md border border-dashed border-line p-3">
          <label htmlFor={`wrev-${c.id}`} className="text-sm font-medium">Reason (needed only to reject)</label>
          <input id={`wrev-${c.id}`} name="note" maxLength={300} placeholder="e.g. New wall is not plumb near the door" className={inputClass} />
          <div className="flex flex-wrap gap-2">
            <SubmitButton variant="ok" name="decision" value="verify" pendingText="Saving…">Verify — work is correct</SubmitButton>
            <SubmitButton variant="danger" name="decision" value="revision" pendingText="Saving…">Reject — needs fixing</SubmitButton>
          </div>
        </ActionForm>
      )}

      {c.workStatus === "verified" && (c.amount ?? 0) > 0 && (
        <PayItem projectId={projectId} kind="change" itemId={c.id} amount={c.amount ?? 0} payment={payment} isOwner={isOwner} />
      )}
      {c.workStatus === "verified" && (c.amount ?? 0) < 0 && (
        <p className="text-xs text-ok">Verified — this deduction is already taken off the bill.</p>
      )}
    </div>
  );
}
