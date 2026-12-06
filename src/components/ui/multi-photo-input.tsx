"use client";

import { useEffect, useState } from "react";
import { MAX_PHOTO_BYTES, MAX_UPLOAD_TOTAL_BYTES } from "@/lib/domain";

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

  // Free the preview blob URLs when they are replaced or the form unmounts.
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  return (
    <div>
      <label className="block text-sm font-medium">
        {label} <span className="font-normal text-muted">(up to {MAX_PHOTOS}, 3 MB together; large photos are shrunk automatically)</span>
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
            setBusy(false);
            // Same limits as the server: 2 MB per photo, 3 MB for all of them together.
            const tooBig = shrunk.some((f) => f.size > MAX_PHOTO_BYTES);
            const total = shrunk.reduce((sum, f) => sum + f.size, 0);
            if (tooBig || total > MAX_UPLOAD_TOTAL_BYTES) {
              input.value = "";
              setPreviews([]);
              return setError(tooBig ? "One photo is still larger than 2 MB after shrinking — pick a smaller one." : "These photos together are larger than 3 MB — pick fewer.");
            }
            const dt = new DataTransfer();
            shrunk.forEach((f) => dt.items.add(f));
            input.files = dt.files;
            setPreviews(shrunk.map((f) => URL.createObjectURL(f)));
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
