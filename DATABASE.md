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
| `photo_url` | text (`text`), **optional** | A link to a photo of this exercise in the `photos` bucket. Empty when there's no photo. | So a row can have a picture. Many rows won't, and that's fine. It only accepts links into my own bucket. |

**Rules the database enforces:** every column except `photo_url` must be filled in; sets and reps must be above 0; weight can't be negative; `photo_url` must point into the `photos` bucket.

**Who can see it:** anyone can read the table from the website (its Photos page shows it). The website can change only one thing: it can fill in an empty `photo_url`, once. After that, the photo can't be changed or removed from the website. Adding, editing or deleting rows is only possible in the Supabase dashboard or with SQL. The app's own tables (`workouts`, `user_settings`, `cart_items`, `bookings`) are separate and are not affected.

The exact SQL that created the table is in [`supabase/migrations/20261213160000_create_workout_log.sql`](supabase/migrations/20261213160000_create_workout_log.sql).

## My rows

Three exercises from this week (Dec 7–13, 2026), added with [`supabase/sql/01_insert_rows.sql`](supabase/sql/01_insert_rows.sql):

| id | workout_date | exercise | muscle_group | sets | reps | weight_kg | is_bodyweight |
|---|---|---|---|---|---|---|---|
| 1 | 2026-12-07 (Mon) | Bench Press | Chest | 3 | 8 | 60.00 | false |
| 2 | 2026-12-09 (Wed) | Squat | Legs | 4 | 6 | 80.00 | false |
| 3 | 2026-12-11 (Fri) | Pull-up | Back | 3 | 10 | 0.00 | true |

`id` and `created_at` were filled in by the database.

## Two questions I asked my data

The SQL for both is in [`supabase/sql/02_questions.sql`](supabase/sql/02_questions.sql).

### 1. How much weight did I lift in total this week?

For each exercise, total weight = sets × reps × weight. Then add them up for Dec 7–13.

```sql
select sum(sets * reps * weight_kg) as total_kg_lifted
from public.workout_log
where workout_date between '2026-12-07' and '2026-12-13';
```

**Answer: 3,360 kg.**

| exercise | sets × reps × weight | total |
|---|---|---|
| Bench Press | 3 × 8 × 60 kg | 1,440 kg |
| Squat | 4 × 6 × 80 kg | 1,920 kg |
| Pull-up | 3 × 10 × 0 kg (bodyweight) | 0 kg |
| **This week** | | **3,360 kg** |

Pull-ups add 0 because the table records bodyweight moves as 0 kg (`is_bodyweight = true`). The real effort was 30 pull-ups at my own body weight.

### 2. Which muscle group did I train the most?

Add up the sets for each muscle group and sort from most to least.

```sql
select muscle_group, sum(sets) as total_sets
from public.workout_log
group by muscle_group
order by total_sets desc;
```

**Answer: Legs, with 4 sets.** Back and Chest are tied with 3 sets each.

| muscle_group | total_sets |
|---|---|
| Legs | 4 |
| Back | 3 |
| Chest | 3 |

## How to check it

- **Supabase → Table Editor → `workout_log`:** the 3 rows above. Column types show as `int8`, `timestamptz`, `date`, `text`, `int4`, `numeric` and `bool`.
- **The answers:** in the Table Editor, Bench Press 3 × 8 × 60 = 1,440 and Squat 4 × 6 × 80 = 1,920 add up to 3,360. Legs is the only row with 4 sets.

## Storage bucket: `photos`

Photos uploaded on the website's **Photos** page (`/photos`) are stored here.

| Setting | Value | Why |
|---|---|---|
| Public | yes | Every photo has a link anyone can open. |
| File types | JPG, PNG, WebP, GIF, AVIF, HEIC/HEIF | Images only. SVG is left out because it can carry code. |
| Size limit | 5 MB per photo | Keeps storage small and uploads quick. |
| Folder | `uploads/` | Every new photo gets a random name in this folder, so names never clash. |

**Who can do what, for now:**

- **Add a photo:** anyone, signed in or not.
- **Replace or delete a photo:** nobody, from the website or the API. Only the project owner can, in the Supabase dashboard (Storage → photos).

Supabase enforces these rules itself. The Photos page checks each file first, so it can explain politely when it says no ("Sorry, this photo is 6.0 MB, and the limit is 5 MB…").

SQL: [`supabase/migrations/`](supabase/migrations/) (files named `*_photos_*`).

## Adding a photo to a row

On the website's **Photos** page, the **Workout log** section shows every row. A row without a photo has an **Add a photo** field:

1. The picked file is checked (images only, up to 5 MB) and goes to the `photos` bucket, in `uploads/`.
2. Its public link is saved in that row's `photo_url`.
3. The picture shows in the row, and stays after a reload.

SQL: [`supabase/migrations/20261215150000_workout_log_photo_url.sql`](supabase/migrations/20261215150000_workout_log_photo_url.sql).

## Edge Function: `available-classes`

A small public web address that lists the gym classes still open for booking.

**Address:** `https://gydgjfghefwavjdeedmr.supabase.co/functions/v1/available-classes`

No sign-in or key is needed: it only shares the public timetable and how many spots are left.

| Option | Example | What it does |
|---|---|---|
| `days` | `?days=3` | How many days ahead, from today: 1 to 14. Default 7. |
| `class` | `?class=pilates` | Only one class: `crossfit`, `pilates`, `yoga`, `hiit`, `spin` or `boxing`. |
| `tz` | `?tz=Europe/London` | The time zone the timetable is read in. Default `UTC`. |
| `include_full` | `?include_full=true` | Also list full sessions. By default only sessions with spots left are listed. |

Each session in the answer has its class, coach, date, weekday, start and end time, length, price, capacity, `spots_left` and `available` (true/false).

**Spots left** = the class's capacity − the website's stand-in for other members − real bookings in the `bookings` table. The function reads only how many bookings each session has, never who made them.

**Where things live:**
- Code: [`supabase/functions/available-classes/index.ts`](supabase/functions/available-classes/index.ts)
- Classes, prices and the weekly timetable: [`supabase/functions/_shared/gym-classes.json`](supabase/functions/_shared/gym-classes.json). The website reads the same file, so a change there shows in both. Redeploy the function after editing it.

## Edge Function: `workout-routine` (AI coach)

Writes a weekly workout routine with AI, through OpenRouter. The website's **Coach** page (`/routines`) uses it.

**Address:** `POST https://gydgjfghefwavjdeedmr.supabase.co/functions/v1/workout-routine`. Signed-in users only, because every call spends OpenRouter credit.

| Field | Values |
|---|---|
| `goal` | `build_muscle`, `get_stronger`, `lose_fat`, `endurance`, `general_fitness` |
| `level` | `beginner`, `intermediate`, `advanced` |
| `days_per_week` | 1 to 7 |
| `minutes_per_session` | 15 to 120 |
| `equipment` | `full_gym`, `home_gym`, `dumbbells_only`, `bodyweight_only` |
| `focus` | optional, up to 100 characters |
| `notes` | optional, up to 300 characters (injuries, things to avoid) |

It answers with a routine: a title, a summary, one entry per training day (warm-up, exercises with sets, reps, rest and a coaching cue, cool-down) and a few tips. The AI must answer in that exact shape, and the function checks it before passing it on. Exercise names match the app's own list ([`supabase/functions/_shared/exercises.json`](supabase/functions/_shared/exercises.json)), so your history lines up.

**Settings (Supabase → Edge Functions → Secrets):**
- `OPENROUTER_API_KEY`: the OpenRouter key. It never leaves Supabase.
- `OPENROUTER_MODEL` (optional): which model to use. Without it: `anthropic/claude-sonnet-5.5`, about 3 cents a routine, which needs OpenRouter credits. **Currently set to `meta/muse-ember-1.1:free`**, a free model with daily limits, until the account has credits. Delete the secret to go back to Sonnet.

**Spending limits:** 10 routines per person per hour, and 200 a day for everyone together. Each request is counted in the `ai_routine_requests` table (who, when, which model, whether it worked), which only the function can read.

Code: [`supabase/functions/workout-routine/index.ts`](supabase/functions/workout-routine/index.ts).

## Roles: Member and Admin

Every account has a role, kept in the **`profiles`** table.

| Column | Type | What it means |
|---|---|---|
| `user_id` | id (`uuid`) | The account. |
| `email` | text | A copy of the account's email, so Admins can see who's who. Kept up to date automatically. |
| `role` | `member` or `admin` | What the account may do. |
| `created_at` | date and time | When the account was made. |
| `role_changed_at` | date and time, optional | When the role last changed. |

**How roles are given:**
- Everyone who signs up starts as a **Member**. A database trigger makes their profile the moment the account is created; the sign-up form can't choose a role.
- The first account, made on 2026-12-13, became the first **Admin**.
- Only an Admin can change a role, on the website's **Admin** page or in the Table Editor. The database refuses to remove the last Admin.

**What each role can do:**

| | Member | Admin |
|---|---|---|
| Log workouts, book classes, AI coach, photos | ✓ | ✓ |
| See own profile | ✓ | ✓ |
| See every account and its role | | ✓ |
| See every member's class bookings | | ✓ |
| Change someone's role | | ✓ |

Admins can only *see* other members' bookings. They can't change or cancel them, and they can't see other members' workouts.

These rules are enforced by the database, not just the website. The helper `private.is_admin()` sits in a private schema, so it isn't part of the public API.

SQL: [`supabase/migrations/20261217140000_add_roles_member_admin.sql`](supabase/migrations/20261217140000_add_roles_member_admin.sql).

## Online payment with Tap

Members pay for classes on [Tap](https://www.tap.company)'s own payment page, so card details never reach this project. **A class is booked only after Tap confirms the payment to the server.**

1. The app calls `tap-checkout`. It reads the cart from the database, takes prices from `gym-classes.json`, checks there is room, saves a `payments` row and asks Tap for a payment page.
2. The member pays on that page.
3. Tap calls the webhook, `tap-webhook`. It checks Tap's signature, asks Tap for the charge again, and books the classes.
4. The app waits for the result. If the webhook is late, it asks `tap-checkout` to check with Tap directly.

Spots are held for 20 minutes while someone pays; Tap's page closes after 15.

| Table | One row is | Who can see it |
|---|---|---|
| `payments` | One checkout: amount, classes, status (`pending`, `paid`, `failed`), Tap's charge number | The member and admins. Only the server can write. |
| `refunds` | Money owed back, because a member cancelled before the class started or paid twice | Admins, on the Admin page |

**Refunds are sent by hand:** refund the charge in the Tap dashboard, then press **Mark as refunded** on the Admin page. The button only records it; it doesn't move money.

**Settings (Supabase → Edge Functions → Secrets):**

- `TAP_SECRET_KEY`: from the Tap dashboard. A key starting `sk_test_` never takes real money, but still books classes, so use it only for testing.
- `SITE_URL` (optional): the website's address, if it changes.

**Webhook address:** `https://gydgjfghefwavjdeedmr.supabase.co/functions/v1/tap-webhook`. It is sent to Tap with every payment, so there is nothing to set up in Tap.

**Going live, in this order:**

1. Apply `20261222100000_add_tap_payments.sql`.
2. Add the `TAP_SECRET_KEY` secret.
3. Deploy `tap-checkout`, `tap-webhook` and `available-classes`, all with JWT checks off. They check sign-in or signatures themselves.
4. Deploy the website.
5. Apply `20261222110000_bookings_only_after_payment.sql`, which stops anyone booking without paying.

**Currency and time:** prices are in Kuwaiti dinar (`currency` in `gym-classes.json`), and class times are read in `Asia/Kuwait` (`timeZone` in the same file).
