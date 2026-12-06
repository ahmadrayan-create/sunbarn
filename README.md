# SunBarn

**The munshi talks. The owner sees money. The farm runs on the sun.**

Live app: https://sunbarn.vercel.app  
Demo Owner: `demo@sunbarn.pk` / `sunbarn-demo-2026`  
Demo Munshi: Farm code `OKARA1` · PIN `1234` (`/m/OKARA1`)  
Offline Demo Shortcut: `/app?demo=1`

---

## The Problem & Who Pays

- **Who pays:** Dairy farm owners with 20–150 animals (for example, Bilal running a herd near Okara while living in Lahore).
- **What hurts:** Milk yield, feed cost, buyer credit, veterinary holds, and grid/generator electricity live in separate notebooks—so money and milk leak invisibly every day.
- **Why pay:** One saved chiller batch of milk or one chronic losing animal caught early pays for months of SunBarn.
- **Why it's better:** The munshi talks in Urdu, the farm schedules flexible loads around the sun, and the entire register works offline.

---

## What Works End to End

- **Day-Scroll Landing Story (`/`)**: Dawn (`05:00`) through Night (`21:00`) scroll-driven farm narrative with solar arc progression, transparent register pricing, and direct entry to the live demo farm, munshi app, and solar chapter.
- **Munshi Voice & Urdu App (`/m/:farmCode`)**: Public, PIN-protected mobile register opened by QR scan. Supports Urdu (`ur-PK`) and English (`en-US`) speech dictation, highlights matched phrases with human assumptions, warns immediately when milking an animal on antibiotic hold, allows inline edits/manual entry, and displays today's tasks from the nightly brief.
- **05:00 Today (`/app`)**: Nightly owner brief card, combined **Money Leak** summary (weekly losing animals + avoidable grid & diesel electricity + monthly middleman rate gap), compact `"Today under the sun"` strip, quick log composer, unresolved alerts (including overdue vaccines) with **AI advice** and WhatsApp Urdu forward, and herd snapshot.
- **06:00 Herd (`/app/herd`) & Animal Detail (`/app/animals/:id`)**: Filter chips (`All`, `Milking`, `Pregnant`, `Inseminated`, `Dry`, `Sick`, `Milk on hold`, `Losing money`), search, Add Animal drawer, 14-day Morning vs Evening milk bar chart, breeding & calving cycle tracker (due dates, heat, pregnancy check, dry-off), **AI review**, and full animal ledger.
- **10:00 Milk & Money (`/app/money`)**: Tap-to-log Today's Milk Sheet updating headline litres immediately, Buyers Ledger with billed/paid/owed balances and inline sale/payment recording, **Middleman rate gap** + **AI buyer advice**, monthly P&L, and a 300–900 **Farm Credit Score** with a printable verified farm statement (`window.print()`).
- **12:00 Sun (`/app/sun`) — Solar Command Center**: Interactive `05:00–23:00` timeline with weather selector (`Sunny ×1.0`, `Hazy/smog ×0.7`, `Cloudy/monsoon ×0.4`), battery reserve curve (shows exact depletion time or evening coverage), generator/diesel PKR avoided, automatic 1-hour 3 kW **Chiller pre-cool** before outages, **Optimize the day** + Save/Reset/Compare, inline outage/machine editors, **Explain this plan** AI summary, and WhatsApp schedule sharing.
- **17:00 Health (`/app/health`)**: Herd vaccination schedule (`FMD`, `HS`, `LSD`) with Overdue / Due soon / OK states and one-tap **Mark done today**, antibiotic milk-hold list with hold clearing, 30-day breeding calendar, quick disease watch, and open alerts.
- **Presenter Mode (`P` or `Present`)**: Full-screen night presentation view showing the munshi QR code, data-mode indicator, and four live count-up counters (`Litres today`, `Open alerts`, `Rs saved by the sun`, `Records today`) with live arrival slips playing on top.
- **Never-Fail Live, Demo, Offline & PWA**: Works against live Supabase or falls back cleanly to local `OKARA1` demo data with an offline outbox queue that syncs automatically on reconnect, plus installable PWA shell caching (`public/manifest.webmanifest` + `public/sw.js`).
- **Full EN / اردو RTL & Plans (`/app/billing`)**: Instant English and Urdu (`Noto Nastaliq Urdu`, `dir="rtl"`) switching across every view, plus Free / Farm / Enterprise register plans.

---

## Architecture

- **Frontend:** React + TypeScript + Vite SPA styled with Tailwind CSS (`milk #F7F4EC`, `ink #1F2A24`, `barn-blue #2C4A6B`, `butter-sun #E8C25A`, `alert-red #B9472F`, `grass #3E7D4F`), `react-router-dom`, `motion`, `qrcode.react`, top-level `ErrorBoundary`, and `Suspense` register fallbacks.
- **Database & Security (Supabase Postgres):** Row Level Security scopes signed-in owners strictly to their farm across `farms`, `animals`, `records`, `loads`, and `alerts`.
- **Database Triggers & RPCs:** Postgres triggers automatically update `animals.milk_hold_until` on withdrawal treatments and raise `alerts` on symptoms, milk drops, treatments, or unusual costs. RPCs handle `create_farm`, `munshi_join`, and `munshi_submit`.
- **Realtime & Offline Sync:** Supabase Realtime pushes new munshi entries to the owner view immediately; offline mutations queue in `localStorage` and flush automatically when connectivity returns.
- **AI Edge Functions + Deterministic Fallbacks:**
  - `parse-farm-message` — turns Urdu/Roman Urdu/English farm updates into structured records with highlighted `matched_phrase` spans and assumptions.
  - `farm-brief` — produces the `21:00` 2-sentence brief and 3 tomorrow actions.
  - `farm-insight` — powers `alert_advice`, `animal_review`, `buyer_advice`, and `solar_explain` with explicit `"Gemini"` vs `"On-device"` source tags and deterministic register-based fallbacks when offline or unconfigured.
- **PWA Shell (`public/sw.js`):** Cache-first for app shell, Google Fonts, and static assets; network-first for non-auth Supabase reads (never caching auth responses); offline navigation fallback to `/index.html`.

---

## Demo Logins & Checks

- **Owner login:** `demo@sunbarn.pk` / `sunbarn-demo-2026`
- **Munshi login:** `/m/OKARA1` · PIN `1234`
- **Offline/demo direct entry:** `/app?demo=1`
- **Local build & type-check:**
  ```bash
  npm install
  npm run lint
  npm run build
  ```

---

## How AI Tools Were Used

- **Runtime AI inside SunBarn:** Gemini powers the three server-side Supabase Edge Functions (`parse-farm-message`, `farm-brief`, and `farm-insight`), wrapped in `src/services/ai.ts` with transparent `"Gemini"` / `"On-device"` indicators and deterministic offline fallbacks so live demos never fail.
- **Engineering workflow:** AI coding tools accelerated TypeScript domain modeling (`calc.ts`, `energy.ts`, `farmOs.ts`), bilingual EN/اردو translation parity, and offline/PWA resilience checks under strict Design Bible constraints.

---

## Team

- Product, Frontend & Design System — SunBarn Team
- Supabase Schema, Triggers & Gemini Edge Functions — SunBarn Team
