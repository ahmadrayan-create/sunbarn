# SunBarn

**SunBarn — The munshi talks. The owner sees money. The farm runs on the sun.**

Built for **BUILD 4 ALL (CS4ALL · December 2026)**.

---

## Live Demo Links

- **Live Web App (Instant Judge Demo):** [https://sunbarn.vercel.app/?demo=1](https://sunbarn.vercel.app/?demo=1)
- **Landing Story:** [https://sunbarn.vercel.app/](https://sunbarn.vercel.app/)
- **Munshi Mobile Field App:** [https://sunbarn.vercel.app/m/OKARA1](https://sunbarn.vercel.app/m/OKARA1) (Demo PIN: `1234`)
- **How It Works (CS & Impact Broadsheet):** [https://sunbarn.vercel.app/how-it-works](https://sunbarn.vercel.app/how-it-works)
- **Owner Live Login (optional):** `demo@sunbarn.pk` / `sunbarn-demo-2026`

---

## Inspiration (The Real-World Problem & Impact)

Across Punjab's dairy belt—from Okara and Sahiwal to Pattoki—mid-sized farms (20 to 150 cows and buffaloes) are typically overseen by an owner living in Lahore while a field manager (*munshi*) manages daily operations on site. Every day, three silent leaks erode farm margins:

1. **Paper registers and delayed reconciliation:** The munshi writes yields, feed purchases, and illnesses in a ruled notebook and summarizes them over phone calls (~2 hours/day of back-and-forth), leaving the owner unable to tell which individual animals are losing money on feed.
2. **Antibiotic milk spoilage:** When an animal receives an injection with a 3–5 day withdrawal period, there is no automated lock preventing that milk from entering the 400 L bulk chiller—risking an entire batch and buyer trust.
3. **Wasted solar & load-shedding outages:** Rooftop solar generates peak daytime kW while chaff cutters and water pumps run on peak WAPDA grid hours, or chillers lose power during afternoon outages and fall back on costly diesel generators.

SunBarn eliminates all three leaks with zero new farm hardware or staff training.

---

## What It Does

1. **"A Day on the Farm" (05:00–21:00 Interactive Scroll Narrative):** Guides visitors through a realistic Pakistani farm day—Dawn (`05:00`), Morning (`10:00`), Solar Noon (`13:00`), Dusk (`17:00`), and Nightfall (`21:00`)—as the sky shifts and the sun moves along its arc, paired with an interactive Herd ROI Calculator.
2. **Urdu/English Munshi Field App (`/m/OKARA1`):** A thumb-friendly, single-column phone register requiring only a 4-digit PIN (no email account). The munshi speaks or types in Urdu, Roman Urdu, or English (or photographs a feed slip), edits the extracted lines, confirms, and has a 10-minute undo safety option—backed by an offline-first outbox queue.
3. **Owner Real-Time Profit & Milk-Hold Safety Ledger (`/app`):** Shows live daily litres, sellable revenue, per-animal unit economics (highlighting feed-losing animals first), middleman buyer rate gaps, vaccination & breeding timelines, and active antibiotic milk-hold locks.
4. **Solar Farm Day 15-Minute Optimizer (`/app/sun`):** Models rooftop solar generation, grid tariffs, and load-shedding windows. One click shifts flexible loads (water pumps, chaff cutters, milking machines) under the solar curve and injects a 1-hour pre-cool chiller block before afternoon outages.
5. **Nightly Brief & 1-Tap Urdu WhatsApp Dispatch:** Generates a concise two-sentence daily brief and three clear action items for the munshi, ready to send on WhatsApp in Urdu with one tap.

---

## How We Built It (System Architecture & Computer Science)

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS with custom paper-register design tokens, `react-router-dom`, Motion (`motion/react`), and `qrcode.react`, deployed as a static PWA on Vercel.
- **Backend (Supabase):** PostgreSQL database (`farms`, `animals`, `records`, `loads`, `alerts`) secured with Row Level Security (RLS), `SECURITY DEFINER` RPCs (`create_farm`, `munshi_join`, `munshi_submit`, `munshi_undo_last`), Realtime subscriptions, and Edge Functions (`parse-farm-message`, `farm-brief`, `farm-insight`, `read-slip`) keeping AI API keys strictly server-side.
- **Database Automation:** Postgres triggers evaluate every newly inserted record—automatically setting `animals.milk_hold_until` on antibiotic treatments and generating actionable alerts on fever symptoms or >20% yield drops against the 7-day rolling average.
- **Pure Economics Engine (`src/services/calc.ts`):**
  $$\text{Profit}_i = (\text{Litres}_i \times \text{Price} \times \text{HoldMask}_i) - \frac{\text{TotalFeed}_{7\text{d}}}{\text{MilkingCount} \times 7}$$
  where $\text{HoldMask}_i = 0$ whenever `animals.milk_hold_until >= today`.
- **15-Minute Greedy Solar Scheduler (`src/services/energy.ts`):** Discretizes the day into 96 steps of 0.25 hours, models clear-sky solar supply via $P_{\text{solar}}(t) = P_{\text{kw}} \cdot \max\bigl(0, \sin(\pi(t - 6)/12)\bigr)$ for $t \in [6, 18]$, sorts flexible loads by descending kW, places each across non-outage slots to minimize $\max(0, P_{\text{load}} - P_{\text{solar}})$, and inserts 1-hour 3.0 kW chiller pre-cool blocks directly before load-shedding intervals.

---

## Accessibility & Inclusion by Design

- **Full Bilingual EN / اردو (RTL Nastaliq):** One tap flips `dir="rtl"` and renders natural Urdu in *Noto Nastaliq Urdu* at `2.1` line-height while isolating math formulas and tabular numerals cleanly LTR.
- **Eastern-to-Western Digit Normalization:** Automatically converts Eastern Arabic/Urdu numerals (`۰-۹`) into standard `0-9` Western digits during voice/text parsing and input handling.
- **360px Mobile-First Ergonomics:** Every route fits cleanly inside a `360px` viewport with zero horizontal scroll, semantic `<label>` / `aria-label` attributes, high-contrast `:focus-visible` outlines across day and night surfaces, and `>= 44px` tap targets.
- **Offline-First Outbox Resilience:** Unreliable rural 3G connections queue writes safely in `localStorage`, update the UI immediately, and sync silently once connectivity returns.
- **Reduced Motion & Contrast:** Respects `prefers-reduced-motion` across scroll animations and enforces WCAG AA text contrast across warm milk paper and `#1C2430` nightfall modes.

---

## Challenges We Ran Into & How We Solved Them

1. **Designing for field workers without hardware sensors:** Instead of forcing multi-field forms onto busy shed staff, we built a single Urdu voice/text composer backed by structured schema extraction and a deterministic on-device Roman Urdu / Urdu regex fallback (`localParser.ts`) that highlights exact matched phrases before confirmation.
2. **Preventing silent antibiotic contamination:** Human memory fails during 05:00 milking rush. Offloading withdrawal tracking to Postgres triggers + clear red hold stamps in both the owner register and the munshi's confirmation view makes mixing unsafe milk nearly impossible.
3. **Seamless resilience across Live, Offline, and Judge Demo modes:** A unified data-source layer (`dataSource.ts` + `demoStore.ts`) mirrors every create, update, archive, resolve, and undo operation in both Supabase and local storage—so judges can explore `?demo=1` instantly with zero login walls and zero network failures.

---

## Accomplishments & What We Learned

- Built a complete multi-role system (Owner OS + Munshi Field App + Broadsheet Story + CS Architecture View) with real database RLS, offline sync, reversible undo toasts, and solar optimization—zero mock stubs or dead controls.
- Learned that calm, domain-native typography—modeled after a physical Pakistani munshi's ruled paper register—communicates trust and clarity far better than generic dashboard cards.

---

## What's Next

- **Village Collection-Center Aggregation:** Multi-farm milk quality and chill-tank pooling across neighboring farms in Okara and Sahiwal.
- **Veterinarian Tele-Triage:** One-tap symptom and treatment ledger sharing with regional livestock doctors.
- **Seasonal Fodder Rationing:** Optimizing *wanda* and green fodder (*chara*) ratios against milk fat % and market feed prices.

---

## Originality & Third-Party Attributions

SunBarn was designed and built from scratch during the **BUILD 4 ALL** hackathon window (beginning December 6, 2026).

Third-party tools, frameworks, and services used:
- **React**, **TypeScript**, **Vite**, **React Router** (`react-router-dom`)
- **Tailwind CSS** (`@tailwindcss/vite`)
- **Motion** (`motion` / Framer Motion)
- **Supabase** (`@supabase/supabase-js` — Postgres, Auth, RLS, Realtime, Edge Functions)
- **Google Gemini API** (server-side via Supabase Edge Functions)
- **Web Speech API** (browser speech recognition)
- **qrcode.react** (Munshi QR pairing)
- **Google Fonts** (*Fraunces*, *Hanken Grotesk*, *IBM Plex Mono*, *Noto Nastaliq Urdu*)
- **Vercel** (static SPA hosting & rewrites)

---

## Local Setup & Run Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment (optional for live Supabase; demo mode works out of the box):**
   Copy `.env.example` or update `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `src/lib/supabase.ts` if connecting your own Supabase project.
3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000/?demo=1` for instant demo access, or `http://localhost:3000/m/OKARA1` (PIN `1234`) for the Munshi view.
4. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   ```
