"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { btn } from "@/components/ui";
import { canPreview, checkPhoto, PHOTO_ACCEPT, PHOTO_HINT, uploadPhoto } from "@shared/photos";
import { createClient } from "@/lib/supabase/client";

type Result =
  | { id: string; name: string; state: "uploading" }
  | { id: string; name: string; state: "done"; url: string }
  | { id: string; name: string; state: "declined"; reason: string };

export function PhotoUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [dragging, setDragging] = useState(false);

  const update = (next: Result) => setResults((rs) => rs.map((r) => (r.id === next.id ? next : r)));

  async function addFiles(files: File[]) {
    const queued = files.map((file) => ({ file, id: crypto.randomUUID() }));
    setResults((rs) => [
      ...queued.map(({ file, id }): Result => {
        const reason = checkPhoto(file);
        return reason
          ? { id, name: file.name, state: "declined", reason }
          : { id, name: file.name, state: "uploading" };
      }),
      ...rs,
    ]);
    await Promise.all(
      queued.map(async ({ file, id }) => {
        if (checkPhoto(file)) return;
        const res = await uploadPhoto(createClient(), file, file);
        update(
          res.ok
            ? { id, name: file.name, state: "done", url: res.url }
            : { id, name: file.name, state: "declined", reason: res.reason },
        );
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
        className={`rounded-[1.25rem] border-2 border-dashed p-10 text-center transition ${
          dragging ? "border-accent bg-accent/5" : "border-line bg-surface"
        }`}
      >
        <p className="font-display text-2xl">Drop photos here</p>
        <p className="mt-1 text-xs text-muted">{PHOTO_HINT} each</p>
        <button type="button" onClick={() => inputRef.current?.click()} className={`${btn.primary} mt-4`}>
          Choose photos
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_ACCEPT}
          multiple
          onChange={onPick}
          className="sr-only"
          aria-label="Choose photos"
        />
      </div>

      {results.length > 0 && (
        <ul className="space-y-3" aria-live="polite">
          {results.map((r) => (
            <li key={r.id} className="flex items-center gap-3 card p-3">
              {r.state === "done" && canPreview(r.url) ? (
                // eslint-disable-next-line @next/next/no-img-element -- user uploads from Supabase
                <img src={r.url} alt={r.name} className="size-14 shrink-0 rounded-xl object-cover" />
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
    </div>
  );
}
