import type { Metadata } from "next";
import { PhotoUploader } from "./PhotoUploader";
import { WorkoutLogPhotos } from "./WorkoutLogPhotos";

export const metadata: Metadata = { title: "Photos · Gym Tracker" };

export default function PhotosPage() {
  return (
    <div>
      <p className="eyebrow mb-3 text-accent">Gallery</p>
      <h1 className="display">Photos</h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
        Add gym and progress photos. No account needed. Each photo gets a public link, so only
        add photos you are happy to share.
      </p>
      <PhotoUploader />
      <WorkoutLogPhotos />
      <p className="mt-10 text-xs text-muted">
        Photos can&apos;t be deleted from this website. To remove one, ask the site owner.
      </p>
    </div>
  );
}
