import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { WorkoutEditor } from "./WorkoutEditor";

export default function WorkoutPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <WorkoutEditor />
    </Suspense>
  );
}
