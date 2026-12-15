import type { Metadata } from "next";
import { PhotoUploader } from "./PhotoUploader";

export const metadata: Metadata = { title: "Photos · Gym Tracker" };

export default function PhotosPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Photos</h1>
      <p className="mt-1 text-sm text-muted">
        Add gym and progress photos. No account needed. Each photo gets a public link, so only
        add photos you are happy to share.
      </p>
      <PhotoUploader />
    </div>
  );
}
