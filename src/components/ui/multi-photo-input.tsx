"use client";

import { useState } from "react";

const MAX_PHOTOS = 3;
const MAX_SIDE_PX = 1600;
const JPEG_QUALITY = 0.8;

/** Phone photos are 3–6 MB; shrink them in the browser so uploads stay well under the limit. */
async function compress(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function MultiPhotoInput({ name = "photos", label = "Photos of the finished work" }: { name?: string; label?: string }) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <label className="block text-sm font-medium">
        {label} <span className="font-normal text-muted">(up to {MAX_PHOTOS}; large photos are shrunk automatically)</span>
        <input
          type="file"
          name={name}
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const input = e.currentTarget;
            const picked = Array.from(input.files ?? []);
            setError(null);
            if (picked.length > MAX_PHOTOS) {
              input.value = "";
              setPreviews([]);
              return setError(`Pick up to ${MAX_PHOTOS} photos.`);
            }
            setBusy(true);
            const shrunk = await Promise.all(picked.map(compress));
            const dt = new DataTransfer();
            shrunk.forEach((f) => dt.items.add(f));
            input.files = dt.files;
            setPreviews(shrunk.map((f) => URL.createObjectURL(f)));
            setBusy(false);
          }}
          className="mt-1 block w-full text-sm file:mr-3 file:rounded file:border file:border-line file:bg-card file:px-3 file:py-1.5 file:text-sm"
        />
      </label>
      {busy && <p className="mt-1 text-xs text-muted">Preparing photos…</p>}
      {error && <p className="mt-1 text-xs text-bad">{error}</p>}
      {previews.length > 0 && (
        <div className="mt-2 flex gap-2">
          {previews.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img key={src} src={src} alt={`Selected photo ${i + 1}`} className="h-20 w-28 rounded border border-line object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}
