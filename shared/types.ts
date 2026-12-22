export type Unit = "kg" | "lb";

export interface WorkoutSet {
  id: string;
  weight: number | null;
  reps: number | null;
  done: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: WorkoutSet[];
}

export interface WorkoutTimer {
  /** Time accumulated in previous running stretches */
  elapsedMs: number;
  /** When the current running stretch began; null while paused */
  startedAt: number | null;
}

export interface Workout {
  id: string;
  name: string;
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  notes: string;
  createdAt: number;
  timer: WorkoutTimer;
  exercises: WorkoutExercise[];
}

export interface RestState {
  /** When the current rest period ends; null when no rest is running */
  endsAt: number | null;
  /** Length of the current rest period, in seconds */
  total: number;
}

/** One scheduled occurrence of a gym class. */
export interface ClassSession {
  /** `${classId}-${date}-${time}` */
  id: string;
  classId: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, 24h */
  time: string;
  coach: string;
}

export interface Booking {
  id: string;
  session: ClassSession;
  price: number;
  /** The online payment that booked it, if there was one */
  paymentId: string | null;
  attendee: { name: string; email: string };
  bookedAt: number;
}

export interface AppData {
  workouts: Workout[];
  unit: Unit;
  restSeconds: number;
  rest: RestState;
  cart: ClassSession[];
  bookings: Booking[];
}
