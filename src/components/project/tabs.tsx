"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ProjectTabs({ id, counts }: { id: string; counts: { changes: number; payments: number } }) {
  const path = usePathname();
  const base = `/projects/${id}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/changes`, label: "Change orders", badge: counts.changes },
    { href: `${base}/payments`, label: "Payments", badge: counts.payments },
    { href: `${base}/audit`, label: "Audit trail" },
    { href: `${base}/settlement`, label: "Settlement" },
  ];
  return (
    <nav className="no-print -mb-px flex gap-1 overflow-x-auto" aria-label="Project sections">
      {tabs.map((t) => {
        const active = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            // Don't prefetch every tab: each one runs the session + ledger queries.
            prefetch={false}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm ${active ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label}
            {t.badge ? <span className="rounded bg-brick px-1.5 text-[11px] font-semibold text-white">{t.badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
