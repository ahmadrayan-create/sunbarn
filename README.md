# SunBarn

**The munshi talks. The owner sees money. The farm runs on the sun.**

Live demo: `[Add your deployed Vercel URL here]`  
Demo Owner: `demo@sunbarn.pk` / `sunbarn-demo-2026`  
Demo Munshi: Farm code `OKARA1` · PIN `1234` (`/m/OKARA1`)

---

## The Person & The Problem

Bilal owns a 40-animal dairy farm near Okara and lives in Lahore. His munshi runs daily shed operations in a paper register and calls him throughout the day. Because milk yield, bulk feed bills, veterinary treatments, and electricity outages live on separate pages:

1. Bilal cannot tell which animals lose money every day against feed cost.
2. Antibiotic milk withdrawal periods slip through paper pages and risk spoiling an entire evening chiller batch.
3. During daytime load-shedding, 25 kW of rooftop solar panels sit underused while chillers warm up and flexible tube-well pumps / fodder cutters pull expensive grid electricity.

---

## What Works End to End

- **Scroll-Driven Farm Day Story (`/`)**: Dawn (`05:00`) to night (`21:00`) interactive landing story with sun arc progression, register pricing table, and one-click demo access.
- **Munshi Register App (`/m/:farmCode`)**: Public, PIN-protected mobile web app opened via QR code. Supports Urdu/English voice dictation (`ur-PK` with `en-US` fallback via Web Speech API) or text, highlights matched phrases in the original message, warns immediately if a milked animal is on antibiotic hold, lets the munshi edit or remove parsed lines, includes manual entry fallback, and displays today's tasks from the owner's nightly brief.
- **Live Presenter QR & Realtime Sync (`/app`)**: Clicking **Show munshi QR** opens a full-screen QR overlay for `/m/<code>` with PIN instructions. As soon as a munshi record arrives via Supabase Realtime, the overlay closes automatically and plays the live arrival slip.
- **Today Money Leak & Per-Animal Profit**: Computes 7-day rolling yield vs shared daily feed cost per animal, surfaces weekly losing-animal leaks alongside avoidable monthly grid electricity costs, and links directly to each animal's 8-day ledger (`/app/animals/:id`).
- **Milk Safety Guard & Open Alerts**: Automatically excludes animals on `milk_hold_until` from sellable revenue, warns during milking confirmation, and provides one-tap **Tell munshi** WhatsApp instructions in Urdu plus alert resolution.
- **Solar Farm Day (`/app?tab=sun`)**: Pure TypeScript solar generation curve (`05:00–23:00`) and load-shedding timeline. **Optimize the day** glides flexible machines (pumps, chaff cutters) under midday solar peak, inserts 1-hour 3 kW **Chiller pre-cool** blocks before outages, counts up daily/monthly PKR savings and protected evening litres, and persists schedules to `farms.schedule`.
- **21:00 Nightly Brief & WhatsApp Loop**: Summarizes the day in 2 sentences + 3 numbered actions (cached daily per language in `farms.schedule.brief`) with a **Send to my WhatsApp** link (`wa.me`).
- **Bilingual EN / اردو & Plans (`/app/billing`)**: Instant RTL Urdu (`Noto Nastaliq Urdu` with Western digits) and English switching across all views, plus Free (10-animal cap), Farm, and Enterprise plan switching.

---

## Core Loop & Database Automation

1. **Munshi submits an update** on `/m/OKARA1` -> `parse-farm-message` converts Urdu, Roman Urdu, or English text into structured `records` (`milk`, `health`, `treatment`, `feed`, `expense`) with `matched_phrase` and assumptions.
2. **Confirmed entries save via RPC** `munshi_submit(p_code, p_pin, p_source_text, p_records)` into `records`.
3. **Database automation triggers** fire automatically on `records` inserts:
   - Treatment entries with `withdrawal_days` update `animals.milk_hold_until` automatically.
   - Fever/symptom notes, sudden milk drops, treatments, or abnormal costs insert rows into `alerts`.
4. **Supabase Realtime** pushes `records`, `alerts`, and `animals` changes to the owner's `/app` session immediately—closing the Presenter QR overlay if open, playing the arrival slip, highlighting affected herd rows, and recalculating profit and sellable revenue.

---

## Architecture: Supabase & Edge Functions

SunBarn deploys as static files (`vite build`) backed directly by Supabase (Row Level Security scopes signed-in owners strictly to their farm):

### Tables
- `farms`: `id, owner_id, name, district, code, munshi_pin, milk_price_pkr, tariff_pkr, solar_kw, load_shedding, schedule, plan, language`
- `animals`: `id, farm_id, tag, name, breed, kind, status, milk_hold_until`
- `records`: `id, farm_id, animal_id, type, litres, session, symptom, medicine, withdrawal_days, item, quantity, unit, amount_pkr, assumption, source_text, matched_phrase, created_by, created_at`
- `loads`: `id, farm_id, name, kind, kw, hours, flexible, default_start`
- `alerts`: `id, farm_id, animal_id, kind, reason, source_phrase, resolved, created_at`

### RPCs & Edge Functions
- `create_farm(p_name, p_district, p_milk_price, p_solar_kw, p_tariff)`
- `munshi_join(p_code, p_pin)`
- `munshi_submit(p_code, p_pin, p_source_text, p_records)`
- `supabase.functions.invoke('parse-farm-message')`
- `supabase.functions.invoke('farm-brief')`

---

## How AI Is Used

All AI calls execute server-side inside Supabase Edge Functions (never from the browser) and have deterministic fallbacks in `src/services/ai.ts`:

- **`parse-farm-message`**: Extracts multi-entry milking yields, health symptoms, antibiotic withdrawal periods, feed bills, and expenses from natural Urdu/English farm notes while returning exact `matched_phrase` substrings and human assumptions. Falls back cleanly to `ManualEntryForm` if offline or unmatched.
- **`farm-brief`**: Distills live farm metrics (`litresToday`, `litresAvg7`, `sellableRevenueToday`, `openAlerts`, `animalsOnHold`, `losingAnimals`, `solarSavingMonth`) into a concise 2-sentence summary and 3 prioritized actions for tomorrow, with a deterministic register-template fallback.

---

## Running Locally & Deploying

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Connect Supabase**
   Update `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `src/lib/supabase.ts` with your project credentials. (If left as placeholders, `/login`, `/app`, and `/m/:farmCode` display a calm `"Backend not connected yet"` notice while keeping the landing story visible.)
3. **Run development server**
   ```bash
   npm run dev
   ```
4. **Type-check & build static files**
   ```bash
   npm run lint
   npm run build
   ```
5. **Deploy**
   `vercel.json` is preconfigured with SPA rewrites (`/(.*) -> /index.html`). Deploy `dist/` to Vercel or any static host.

---

## Team

- `[Member 1 — Frontend & Design System]`
- `[Member 2 — Supabase Schema, Triggers & Edge Functions]`
