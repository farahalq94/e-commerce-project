# Database

The Gym Tracker stores its data in Supabase (project **gym-tracker**, region Frankfurt).
This file explains the **`workout_log`** table in plain words: what it holds, each column, and why it is there.

## The table: `workout_log`

**One row = one exercise I did on one day.** For example: "On Monday I did Bench Press, 3 sets of 8 reps at 60 kg."

Each detail has its own column, so I can filter and add things up: show only leg exercises, add up all the weight from this week, and so on.

| Column | Type | What it means | Why it's there |
|---|---|---|---|
| `id` | number (`bigint`), made automatically | A unique number for each row: 1, 2, 3… | So every row can be found, changed or deleted on its own, even if two rows look the same. |
| `created_at` | date and time (`timestamptz`), filled in automatically | When the row was added to the database. | A record of when I logged it, which can be later than the day I trained. |
| `workout_date` | date (`date`) | The day I did the exercise. | To ask questions about a day or a week, like "what did I do this week?" |
| `exercise` | text (`text`) | The exercise name, e.g. `Bench Press`. | To filter by exercise and track one lift over time. |
| `muscle_group` | text (`text`) | The main muscle worked: `Chest`, `Legs`, `Back`… | To filter by body area and see what I train most or least. |
| `sets` | whole number (`integer`), must be above 0 | How many sets I did. | Needed to count total sets and total weight lifted. |
| `reps` | whole number (`integer`), must be above 0 | Reps in each set. | Needed to work out total weight lifted (sets × reps × weight). |
| `weight_kg` | number with decimals (`numeric`), 0 or more | The weight used, in kilograms. 0 for bodyweight moves. | Weights must be numbers so they can be added up and compared. Decimals allow 62.5 kg. |
| `is_bodyweight` | true/false (`boolean`) | `true` if the exercise uses my body as the weight (pull-ups, push-ups). | So a 0 kg row isn't mistaken for a missing weight. |

**Rules the database enforces:** every column must be filled in; sets and reps must be above 0; weight can't be negative.

**Who can see it:** row level security is switched on with no rules, so the table can only be read through the Supabase dashboard or SQL, never from the public website. The app's own tables (`workouts`, `user_settings`, `cart_items`, `bookings`) are separate and are not affected.

The exact SQL that created the table is in [`supabase/migrations/20261213160000_create_workout_log.sql`](supabase/migrations/20261213160000_create_workout_log.sql).

## My rows

Three exercises from this week (Dec 7–13, 2026), added with [`supabase/sql/01_insert_rows.sql`](supabase/sql/01_insert_rows.sql):

| id | workout_date | exercise | muscle_group | sets | reps | weight_kg | is_bodyweight |
|---|---|---|---|---|---|---|---|
| 1 | 2026-12-07 (Mon) | Bench Press | Chest | 3 | 8 | 60.00 | false |
| 2 | 2026-12-09 (Wed) | Squat | Legs | 4 | 6 | 80.00 | false |
| 3 | 2026-12-11 (Fri) | Pull-up | Back | 3 | 10 | 0.00 | true |

`id` and `created_at` were filled in by the database.
