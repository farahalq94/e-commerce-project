export type Unit = "kg" | "lb";

export interface WorkoutSet {
  id: string;
  weight: number | null;
  reps: number | null;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  name: string;
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  notes: string;
  createdAt: number;
  exercises: WorkoutExercise[];
}

export interface AppData {
  workouts: Workout[];
  unit: Unit;
}
