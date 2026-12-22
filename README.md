# Gym Tracker

Log workouts, book classes and get AI-written routines. One Supabase backend, two apps:

| Folder | What it is |
|---|---|
| `src/` | The website (Next.js), deployed from this folder |
| `mobile/` | The phone app (Expo / React Native). See [mobile/README.md](mobile/README.md) |
| `shared/` | Types, calculations, state and database calls used by both |
| `supabase/` | Database migrations and Edge Functions. See [DATABASE.md](DATABASE.md) |

Each app has its own `package.json`, so their dependencies can't clash.

## Run the website

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in.
3. `npm run dev`, then open http://localhost:3000

Checks: `npm run lint` and `npm run build`.

`shared/` must stay free of React, Next.js, React Native and browser APIs. Run both apps' checks after
changing it.
