# ☀ SunBarn: the dairy farm that runs on the sun

**The munshi talks. The owner sees money. The farm runs on the sun.**

SunBarn is a subscription platform for owners of 20 to 150 animal dairy farms in Pakistan. The farm manager (munshi) just speaks or types what happened in Urdu or Roman Urdu. AI turns it into records, the database raises alerts and blocks unsafe milk automatically, the owner sees profit per animal and money leaks live, and a Solar Command Center schedules the farm's machines around rooftop solar and load-shedding. It keeps working with no internet.

**Live app:** https://sunbarn.vercel.app  ·  **Backup demo (works offline):** https://sunbarn.vercel.app/app?demo=1
Built from scratch at **Air Webathon '26**, Air University Islamabad, 6 December 2026.

| Try it | Credentials |
|---|---|
| Owner dashboard | Click **Enter demo farm**, or log in with `demo@sunbarn.pk` / `sunbarn-demo-2026` |
| Munshi app (phone) | `https://sunbarn.vercel.app/m/OKARA1`, PIN `1234` |
| Presenter mode | Press **P** in the owner app: a big QR for judges to scan |

---

## The problem

| Today on a typical farm | Cost |
|---|---|
| The munshi keeps a paper register and phones the owner all day | The owner can't see which animals lose money or what milk really costs per litre |
| Load-shedding hits while milk sits in the chiller; diesel generators fill the gap | Spoiled milk and diesel bills, while solar panels run machines at the wrong hours |
| A middleman (gawala/arthi) buys milk on credit below market rate | Money owed and a lower price every single day |
| An animal on antibiotics gets milked into the same chiller | Contaminated milk and lost buyer trust |
| Farm apps assume English, forms and constant internet | Nobody on the farm uses them |

## Founder answers
- **Customer:** dairy farm owners with 20 to 150 animals, often living in a city while a munshi runs the farm.
- **Pain:** milk, money and electricity are invisible and leak every day.
- **Why pay (Rs 4,999/month):** one saved chiller batch, one losing animal found, or one month at a fair milk rate pays for months.
- **Why better:** no forms. The munshi talks in Urdu, the database automates the rest, the farm is planned around the sun, and it works offline.

---

## What works, end to end

**Munshi app (no account, code + PIN)**
- Type or speak in Urdu, Roman Urdu or English: *"Aaj subah Rani ne 9 litre doodh diya. Rani ko bukhar hai. Wanda 2 bori aya 4200 ka."*
- AI returns structured records with the exact words highlighted and assumptions shown ("assumed Rs 4,200 per bag"); edit, then confirm.
- The owner's screen updates live with a "New from munshi" slip.

**Owner app: six sections**
| Section | Highlights |
|---|---|
| **Today** | Tonight's AI brief (2 sentences + 3 actions), Money Leak (losing animals + avoidable energy + middleman gap), live alerts with AI advice and "Tell munshi" on WhatsApp, quick log |
| **Herd** | Register with filters, add/edit animals, animal profile with milk chart, profit per day, health timeline, **breeding card** (heat +21 d, pregnancy check +60 d, due +283/310 d, dry-off), AI animal review |
| **Milk & Money** | Daily milk sheet, **buyers ledger** (gawala vs collection centre: billed, paid, owed), middleman gap with AI buyer advice, monthly P&L, cost per litre, **Farm Credit Score** (0 to 900) with a printable statement for banks |
| **Sun** | **Solar Command Center:** 24-hour timeline with solar curve, load-shedding bands and machine blocks; **Optimize the day** moves the pump and chaff cutter into solar hours and pre-cools the chiller before outages; Rs saved/day and /month, litres protected, diesel avoided, weather factor (sunny/smog/monsoon), battery band, plan explained in Urdu and sent to the munshi |
| **Health** | Vaccination schedule (FMD, HS, LSD) with overdue states, treatments and **Milk Safety Guard** holds, breeding calendar, disease quick reports |
| **Settings** | Farm, prices, tariff, solar size, load-shedding windows, machines, munshi PIN and QR, data source (Live/Demo), plans |

**Never fails in a demo**
- Automatic **Live (Supabase)** or **Demo (on-device)** mode with a status pill; `?demo=1` forces demo.
- **Offline outbox:** writes made offline update the screen at once and sync when the connection returns.
- **On-device AI fallback:** a Roman Urdu / Urdu parser and template advice when Gemini is unreachable.
- **PWA:** installable; the app shell opens without internet. Error boundary: never a white screen.
- **English / اردو** with full right-to-left layout.

---

## Architecture

```mermaid
flowchart LR
  M[Munshi phone<br/>/m/OKARA1] -->|text / voice| FE
  O[Owner<br/>dashboard] --> FE
  FE[React + TypeScript SPA<br/>Vercel · PWA] -->|RPC + REST, RLS| DB[(Supabase Postgres<br/>5 tables · RLS · triggers)]
  DB -->|Realtime| FE
  FE -->|invoke| EF[Edge Functions<br/>parse-farm-message · farm-brief · farm-insight]
  EF -->|server-side key| G[Gemini]
  FE -.offline.-> L[Demo engine + outbox<br/>localStorage · BroadcastChannel]
```

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind (custom tokens), react-router, motion, qrcode.react, built in Google AI Studio |
| Backend | Supabase: Postgres with Row Level Security, SECURITY DEFINER RPCs, an automation trigger, Realtime |
| AI | Three Supabase Edge Functions calling Gemini with JSON-schema output; the Gemini key never reaches the browser |
| Hosting | Vercel (GitHub sync), PWA service worker |

### Data model (5 tables)
| Table | Purpose |
|---|---|
| `farms` | Owner, code + munshi PIN, milk price, tariff, solar kW, load-shedding windows, buyers, energy setup, saved solar plan, plan, language |
| `animals` | Tag, name, breed, cow/buffalo, status, `milk_hold_until`, profile (`meta`: lactation, calving, breeding stage) |
| `records` | Everything that happens: milk, health, treatment, feed, expense, sale, payment, vaccination, breeding; keeps the original message and matched phrase |
| `loads` | Farm machines: kW, hours, fixed/flexible, start time |
| `alerts` | Health, milk drop, treatment hold, heat, cost; resolved flag |

### Automation in the database
A trigger on every new record:
- health record → alert ("Rani: fever, check today")
- treatment with withdrawal days → `milk_hold_until` + alert ("Rani's milk is on hold until Wed 09 Dec. Do not mix it in the chiller.")
- milk more than 20% below the animal's 7-day average → milk-drop alert

### Security
- RLS on every table: an owner sees only their own farm.
- The munshi has no account. `munshi_join` / `munshi_submit` check the farm code + PIN on the server.
- Only the public anon key is in the client. The Gemini key is a Supabase secret.
- Admin-only functions (demo reset, seeding) are not callable from the app.

### AI, used only where a form would fail
| Where | What Gemini does | Fallback |
|---|---|---|
| Munshi message | Urdu/Roman Urdu → structured records with exact phrases | On-device parser |
| Tonight's brief | 2 sentences + 3 actions from today's numbers | Template brief |
| Alerts | Practical next steps (never a diagnosis or dose) | Template advice |
| Animal review | Keep, treat or sell, with reasons | Template |
| Buyer advice | Rate comparison and negotiation steps | Template |
| Solar plan | Explains the optimized day in Urdu for the munshi | Template |

Every AI card is labelled **Gemini** or **On-device**. No chatbot.

### Solar engine (pure functions, `src/services/energy.ts`)
- Solar output: `solar_kW × sin(π·(h − 6)/12)` from 06:00 to 18:00, scaled by weather.
- Flexible machines are placed in 15-minute steps that maximise solar coverage and avoid outage windows.
- A 1-hour chiller pre-cool is added before each outage that overlaps a chiller batch.
- Savings = avoided grid units × tariff; diesel avoided = protected outage hours × generator L/h × diesel price.

---

## Run locally
```bash
git clone https://github.com/ahmadrayan-create/sunbarn.git
cd sunbarn
npm install
npm run dev
```
Optional environment variables (defaults point to the project's Supabase backend):
```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<public anon key>
```
With no backend at all, open `/app?demo=1`: everything runs on-device.

## Project structure
```
src/
  pages/        Landing, Login, Signup, Munshi, Today, Herd, AnimalDetail, Money, Sun, Health, Settings, Billing
  components/   ConfirmationCard, MessageComposer, SunDayView, PresenterQrModal, AiInsightCard, DataStatusPill, ErrorBoundary, ...
  services/     db.ts (data access), dataSource.ts (live/demo/outbox), demo/ (seed + store),
                ai.ts, localParser.ts, calc.ts (farm maths), energy.ts (solar engine), farmOs.ts
  i18n/         English and Urdu strings
```

## Design
"A Day on the Farm": the landing page is one farm day scrolled from 05:00 to 21:00 (dawn → night, a sun crossing an arc). Each hour is a feature. Fraunces, Hanken Grotesk, IBM Plex Mono and Noto Nastaliq Urdu; a register-paper palette; a strict motion budget where every animation means something.

## Plans
| Free | Farm · Rs 4,999/month | Enterprise · Rs 12,999/month |
|---|---|---|
| Up to 10 animals, munshi app, alerts | Up to 100 animals, profit per animal, Solar Command Center, Milk Safety Guard, nightly brief, credit score | Multiple farms, collection-centre reports |

## Impact
SDG 7 (clean energy on farms), SDG 13 (resilience to heat and outages, less diesel), SDG 3 (milk safety), SDG 1 and 8 (fairer milk prices, farm income, the munshi's work made visible).

## Roadmap
Chiller temperature and milk-meter sensors · WhatsApp Business capture · Seraiki and Punjabi voice · collection-centre integrations · microfinance partners for the credit score · community solar surplus sharing.

## How we used AI tools
Google AI Studio and Gemini accelerated scaffolding and code; Claude helped with planning and the backend. The product concept, data model, solar logic, design direction and every decision are the team's own, and each member can explain their part.

## Team
Ahmad Rayan Qasim and team · Air Webathon '26
