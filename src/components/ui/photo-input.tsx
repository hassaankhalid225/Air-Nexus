"use client";

import { useState } from "react";
import { MAX_PHOTO_BYTES } from "@/lib/domain";

/** Checks size/type in the browser before upload; the server checks again. */
export function PhotoInput({ name = "photo", required = false, label = "Site photo" }: { name?: string; required?: boolean; label?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <div>
      <label className="block text-sm font-medium">
        {label} <span className="font-normal text-muted">(JPG/PNG/WebP, max 2 MB)</span>
        <input
          type="file"
          name={name}
          accept="image/jpeg,image/png,image/webp"
          required={required}
          onChange={(e) => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            setPreview(null);
            if (!file) return setError(null);
            if (file.size > MAX_PHOTO_BYTES) {
              input.value = "";
              return setError(`That photo is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 2 MB.`);
            }
            setError(null);
            setPreview(URL.createObjectURL(file));
          }}
          className="mt-1 block w-full text-sm file:mr-3 file:rounded file:border file:border-line file:bg-card file:px-3 file:py-1.5 file:text-sm"
        />
      </label>
      {error && <p className="mt-1 text-xs text-bad">{error}</p>}
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
      {preview && <img src={preview} alt="Selected photo preview" className="mt-2 h-24 rounded border border-line object-cover" />}
    </div>
  );
}
