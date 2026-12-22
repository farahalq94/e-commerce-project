# Gym Tracker: mobile app

The Expo (React Native) version of Gym Tracker. It uses the same accounts and data as the website.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the two Supabase values.
3. `npx expo start`, then scan the QR code with your phone (Expo Go), or press `w` for a browser.

Before committing: `npm run lint` and `npm run typecheck`.

## Where things go

| Folder | What's in it |
|---|---|
| `src/app/` | Screens. Each file is a route; keep them thin. |
| `src/components/ui/` | Building blocks with no knowledge of the gym: `Button`, `Card`, `Select`, `Screen`, `Grid`… |
| `src/components/` | Gym pieces made from those: `ExerciseCard`, `SessionCard`, `RestBar`… |
| `src/lib/` | Wiring to the phone: Supabase client, store, dialogs, photo picker. |
| `src/theme/` | Colours, spacing, fonts, and `createStyles`. |
| `../shared/` | Logic and state used by both the website and this app. |

## Conventions

- **State:** screens read it with `useAppData()` / `useAuth()` and change it only through the actions in
  `src/lib/store.ts`. The store updates the screen first, then saves to Supabase.
- **Shared code:** `../shared` must not import React, Next.js, React Native or browser APIs. Anything that
  differs per platform is passed in (see `StorePlatform` in `shared/store.ts`).
- **Responsive:** use `useLayout()`, `Grid` and `Split` instead of reading the window size in screens.
- **Look:** use `Text` variants and theme colours, so dark mode works by itself.
