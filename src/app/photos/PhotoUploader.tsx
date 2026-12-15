"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { btn } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "photos";
const MAX_BYTES = 5 * 1024 * 1024; // must match the bucket's file_size_limit
/** Must match the bucket's allowed_mime_types. */
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/heif": "heif",
};
/** Some browsers leave file.type empty for iPhone photos; fall back to the extension. */
const BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  heic: "image/heic",
  heif: "image/heif",
};
const ACCEPT = Object.keys(TYPES).join(",") + ",.heic,.heif";

type Result =
  | { id: string; name: string; state: "uploading" }
  | { id: string; name: string; state: "done"; url: string; previewable: boolean }
  | { id: string; name: string; state: "declined"; reason: string };

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function contentType(file: File): string | null {
  if (TYPES[file.type]) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type === "" || file.type === "application/octet-stream" ? (BY_EXTENSION[ext] ?? null) : null;
}

/** Why a file can't be added, in plain words, or null if it's fine. */
function checkFile(file: File): string | null {
  const type = contentType(file);
  if (!type) {
    return "Sorry, this isn't a photo we can take. Please choose a JPG, PNG, WebP, GIF, AVIF or HEIC image.";
  }
  if (file.size > MAX_BYTES) {
    return `Sorry, this photo is ${mb(file.size)}, and the limit is 5 MB. Try a smaller version, or take a screenshot of it.`;
  }
  if (file.size === 0) return "Sorry, this file is empty. Please choose another photo.";
  return null;
}

/** Turns a storage error into a polite sentence. */
function politeError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("size") || m.includes("too large") || m.includes("413")) {
    return "Sorry, this photo is over the 5 MB limit. Try a smaller version.";
  }
  if (m.includes("mime") || m.includes("type") || m.includes("415")) {
    return "Sorry, this isn't a photo we can take. Please choose a JPG, PNG, WebP, GIF, AVIF or HEIC image.";
  }
  return "Sorry, something went wrong while adding this photo. Please try again in a moment.";
}

export function PhotoUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [dragging, setDragging] = useState(false);

  const update = (id: string, next: Result) =>
    setResults((rs) => rs.map((r) => (r.id === id ? next : r)));

  async function addFiles(files: File[]) {
    if (files.length === 0) return;
    const supabase = createClient();
    const queued = files.map((file) => ({ file, id: crypto.randomUUID() }));
    setResults((rs) => [
      ...queued.map(({ file, id }): Result => {
        const reason = checkFile(file);
        return reason
          ? { id, name: file.name, state: "declined", reason }
          : { id, name: file.name, state: "uploading" };
      }),
      ...rs,
    ]);

    await Promise.all(
      queued.map(async ({ file, id }) => {
        if (checkFile(file)) return;
        const type = contentType(file)!;
        const path = `uploads/${id}.${TYPES[type]}`;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { contentType: type, upsert: false, cacheControl: "31536000" });
        if (error) {
          update(id, { id, name: file.name, state: "declined", reason: politeError(error.message) });
          return;
        }
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
        update(id, {
          id,
          name: file.name,
          state: "done",
          url: data.publicUrl,
          previewable: !type.startsWith("image/hei"),
        });
      }),
    );
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    void addFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void addFiles(Array.from(e.dataTransfer.files));
  }

  return (
    <div className="mt-6 space-y-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-xl border-2 border-dashed p-8 text-center transition ${
          dragging ? "border-accent bg-accent/5" : "border-line bg-surface"
        }`}
      >
        <p className="text-sm font-medium">Drop photos here</p>
        <p className="mt-1 text-xs text-muted">JPG, PNG, WebP, GIF, AVIF or HEIC · up to 5 MB each</p>
        <button type="button" onClick={() => inputRef.current?.click()} className={`${btn.primary} mt-4`}>
          Choose photos
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          onChange={onPick}
          className="sr-only"
          aria-label="Choose photos"
          data-testid="photo-input"
        />
      </div>

      {results.length > 0 && (
        <ul className="space-y-3" aria-live="polite">
          {results.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
              {r.state === "done" && r.previewable ? (
                // eslint-disable-next-line @next/next/no-img-element -- user uploads from Supabase
                <img src={r.url} alt={r.name} className="size-14 shrink-0 rounded-lg object-cover" />
              ) : (
                <div
                  className={`grid size-14 shrink-0 place-items-center rounded-lg text-lg ${
                    r.state === "declined" ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted"
                  }`}
                  aria-hidden
                >
                  {r.state === "declined" ? "!" : r.state === "uploading" ? "…" : "✓"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{r.name}</p>
                {r.state === "uploading" && <p className="text-xs text-muted">Adding…</p>}
                {r.state === "declined" && (
                  <p role="alert" className="text-xs text-danger">
                    {r.reason}
                  </p>
                )}
                {r.state === "done" && (
                  <p className="text-xs text-muted">
                    Added.{" "}
                    <a href={r.url} target="_blank" rel="noreferrer" className="font-medium text-accent hover:underline">
                      Open photo
                    </a>
                  </p>
                )}
              </div>
              {r.state === "done" && (
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(r.url)}
                  className={btn.secondary}
                >
                  Copy link
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted">
        Photos can&apos;t be deleted from this website. To remove one, ask the site owner.
      </p>
    </div>
  );
}
