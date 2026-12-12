# FanDeck

Aplicație Next.js (App Router, TypeScript, Tailwind), mobile-first, instalabilă ca PWA, cu autentificare Supabase.

## Pornire

1. Folosește Node 22, 24 sau 26 (Next 16.5.1 nu merge pe Node 27 alpha), apoi `npm install`
2. Copiază `.env.example` în `.env.local` și completează cheile din Supabase (Project Settings → API Keys).
3. În Supabase, la Authentication → URL Configuration, setează Site URL `http://localhost:3000` și adaugă `http://localhost:3000/auth/confirm` la Redirect URLs. Fă la fel pentru domeniul de producție.
4. `npm run dev`

`SUPABASE_SERVICE_ROLE_KEY` ocolește RLS: folosește-o doar în cod de server.
