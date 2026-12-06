"use client";

import { useRef } from "react";
import { X } from "lucide-react";

/**
 * Thumbnail that opens the full photo in a dialog. Photos are stored as data: URLs, which browsers
 * refuse to open in a new tab, so they are shown in place instead.
 */
export function PhotoViewer({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} title="Open full size" className="rounded focus-visible:outline-2 focus-visible:outline-blueprint">
        {/* eslint-disable-next-line @next/next/no-img-element -- stored data URL */}
        <img src={src} alt={alt} className={className} />
      </button>
      <dialog
        ref={dialogRef}
        aria-label={alt}
        // A click on the backdrop (the dialog element itself, outside the picture) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto max-h-[90vh] max-w-[92vw] overflow-visible bg-transparent p-0 backdrop:bg-ink/70"
      >
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- stored data URL */}
          <img src={src} alt={alt} className="max-h-[90vh] max-w-[92vw] rounded object-contain" />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close photo"
            className="absolute top-2 right-2 inline-flex size-9 items-center justify-center rounded-full bg-card text-ink shadow"
          >
            <X className="size-4" />
          </button>
        </div>
      </dialog>
    </>
  );
}
