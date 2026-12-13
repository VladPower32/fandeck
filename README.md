# FanDeck

**Aplicația: https://fandeck-red.vercel.app**

**Prezentarea:** [clipul de 3 minute](FanDeck-demo.mp4), fără sunet. **Cum a fost făcută:** [conversația cu Claude](CONVERSATIE.md).

FanDeck transformă fanii în public la concerte. Fanul face quest-uri zilnice, deschide pachete și colecționează carduri digitale cu artiștii preferați. Cardurile și concertele la care ajunge deblochează recompense: reduceri la merch, Golden Circle, acces la repetiții, meet & greet.

Artiștii, fanii și cifrele din demo sunt simulate.

## Cum intri pe site

Nu instalezi nimic. Arată cel mai bine pe telefon, dar merge și pe laptop.

1. Deschide https://fandeck-red.vercel.app
2. Apasă **Creează unul**, sub formularul de autentificare.
3. Scrie un email, un nume de fan și o parolă nouă, de minimum 8 caractere, apoi apasă **Continuă**.
4. Apasă **Completează codul**. În demo, codul apare direct pe ecran, nu vine pe email.
5. Apasă **Creează contul**.

Ai primit un cont demo de la echipă? Scrie emailul și parola lui direct pe prima pagină și apasă **Intră în cont**.

## Ce să încerci

1. **Home:** deschide primul pachet, care e gratuit. Tragi cu degetul sau cu mouse-ul peste pachet ca să-l rupi.
2. **Quests:** revendică intrarea zilnică și votează cardul zilei. Bara de pe Home arată cât mai ai până la pachetul de azi.
3. **Colecție:** apasă pe un card ca să-l vezi mare sau ca să-l distribui.
4. **Recompense:** vezi ce carduri și câte concerte îți trebuie pentru fiecare.

Dashboardul artistului și codul QR de la concert se văd doar din conturile cu permisiune.

## Tehnologie

Next.js (App Router, TypeScript, Tailwind), mobile-first, instalabilă ca PWA, cu autentificare și bază de date Supabase. Punctele, pachetele și quest-urile se calculează pe server.

## Pornire locală, pentru dezvoltatori

1. Folosește Node 22, 24 sau 26 (Next 16.5.1 nu merge pe Node 27 alpha), apoi `npm install`
2. Copiază `.env.example` în `.env.local` și completează cheile din Supabase (Project Settings → API Keys).
3. În Supabase, la Authentication → URL Configuration, setează Site URL `http://localhost:3000` și adaugă `http://localhost:3000/auth/confirm` la Redirect URLs. Fă la fel pentru domeniul de producție.
4. `npm run dev`

`SUPABASE_SERVICE_ROLE_KEY` ocolește RLS: folosește-o doar în cod de server.
