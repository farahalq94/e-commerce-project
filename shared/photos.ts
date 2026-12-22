import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { uid } from "./id";

/** Shared rules for the "photos" storage bucket. Keep in step with its settings in Supabase. */
const BUCKET = "photos";
const MAX_BYTES = 5 * 1024 * 1024; // the bucket's file_size_limit

/** The bucket's allowed_mime_types, with the file extension each gets. */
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

/** For <input type="file" accept={PHOTO_ACCEPT}>. */
export const PHOTO_ACCEPT = Object.keys(TYPES).join(",") + ",.heic,.heif";
export const PHOTO_HINT = "JPG, PNG, WebP, GIF, AVIF or HEIC · up to 5 MB";

const NOT_A_PHOTO =
  "Sorry, this isn't a photo we can take. Please choose a JPG, PNG, WebP, GIF, AVIF or HEIC image.";

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** What the rules need to know about a file. A browser File fits; so does a picked phone photo. */
export interface PhotoInfo {
  name: string;
  /** MIME type, or "" when unknown */
  type: string;
  size: number;
}

function contentType(file: PhotoInfo): string | null {
  if (TYPES[file.type]) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type === "" || file.type === "application/octet-stream" ? (BY_EXTENSION[ext] ?? null) : null;
}

/** Why a file can't be added, in plain words, or null if it's fine. */
export function checkPhoto(file: PhotoInfo): string | null {
  if (!contentType(file)) return NOT_A_PHOTO;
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
  if (m.includes("mime") || m.includes("415")) return NOT_A_PHOTO;
  return "Sorry, something went wrong while adding this photo. Please try again in a moment.";
}

/** Browsers other than Safari can't show HEIC/HEIF photos inline. */
export const canPreview = (url: string) => !/\.hei[cf]$/i.test(url);

export type PhotoUpload = { ok: true; url: string } | { ok: false; reason: string };

/** Checks the photo, then puts it in the bucket under uploads/ and returns its public link. */
export async function uploadPhoto(
  db: SupabaseClient<Database>,
  file: PhotoInfo,
  body: Blob | ArrayBuffer,
): Promise<PhotoUpload> {
  const problem = checkPhoto(file);
  if (problem) return { ok: false, reason: problem };
  const type = contentType(file)!;
  const path = `uploads/${uid()}.${TYPES[type]}`;
  const storage = db.storage.from(BUCKET);
  const { error } = await storage.upload(path, body, {
    contentType: type,
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) return { ok: false, reason: politeError(error.message) };
  return { ok: true, url: storage.getPublicUrl(path).data.publicUrl };
}
