# Jood – Shared Family & Childcare Calendar (Proof of Concept)

**Live Demo (GitHub Pages):** https://harjbains.github.io/jood/  
**Static Sample ICS Subscription Feed (for Zoho/Outlook URL testing):** https://harjbains.github.io/jood/jood-demo.ics *(static snapshot of the sample week — does not automatically reflect Local Demo Mode edits)*

Jood is a shared family and childcare calendar proof of concept demonstrating how two adults can coordinate commitments, spot scheduling overlaps early, and exchange calendar events cleanly via ICS without exposing private personal information.

## Current Status

### Phase 1 – Shared Calendar (Complete)
- Shared responsive calendar for two adults (**Alex** & **Sam**) with distinct colours and filter pills.
- **Day**, **Week**, and **Month** calendar views powered by FullCalendar.
- Add, edit, delete, and drag/resize commitments (description, responsible adult, date, start/end time, optional notes).
- **Automatic overlap detection** with visual indicators on events, an interactive Conflict Summary Banner, and live overlap warnings inside the Add/Edit form before saving:
  - **Double-booked:** the same adult committed to two overlapping events.
  - **Both adults busy:** simultaneous commitments across both adults (childcare coverage alert).
- Pre-seeded with realistic current-week family and work commitments in **Local Demo Mode**.

### Phase 2 – ICS Export (Complete)
- RFC 5545-compliant `.ics` export (`src/lib/ics-export.ts`) with strict `CRLF` line endings, text escaping, and 75-octet line folding.
- Every Jood event maintains a **stable unique identifier (`UID`)** across edits and increments `SEQUENCE` on updates.
- **Single-event export:** click any event and choose **Export `.ics`** inside the event modal (also displays the stable `UID` and revision).
- **Filtered calendar export:** click **Export `.ics`** in the header bar to download the currently visible commitments (`All`, `Alex`, or `Sam`) as a single `.ics` file.
- Private email addresses are never included in exported `.ics` files or family-facing views.

---

## Technology Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Calendar UI:** FullCalendar (`@fullcalendar/react`, `daygrid`, `timegrid`, `interaction`)
- **Database & Auth:** Supabase (`@supabase/supabase-js`)
- **Icons:** Lucide React
- **Hosting:** Vercel (connected to the `jood` GitHub repository)

---

## Project Structure

```text
jood/
├── supabase/
│   ├── schema.sql               # PostgreSQL schema, triggers, and RLS policies
│   └── seed.sql                 # Default household, two adults, and sample events
├── src/
│   ├── app/
│   │   ├── globals.css          # Tailwind v4 and FullCalendar styling
│   │   ├── layout.tsx           # Root layout and metadata
│   │   └── page.tsx             # Main page entry
│   ├── components/
│   │   ├── JoodLogo.tsx         # Brand wordmark SVG
│   │   ├── ConflictBanner.tsx   # Automatic overlap summary panel
│   │   ├── EventModal.tsx       # Add / Edit / Delete modal with live overlap check
│   │   └── JoodCalendarApp.tsx  # Main calendar workspace
│   ├── lib/
│   │   ├── constants.ts         # Default household and adult palette
│   │   ├── date-utils.ts        # Local date/time helpers
│   │   ├── ics-export.ts        # RFC 5545 .ics export generator & download helper
│   │   ├── overlaps.ts          # Overlap detection engine
│   │   ├── sample-data.ts       # Realistic weekly sample data
│   │   ├── events-repository.ts # Unified Supabase + Local Demo storage layer
│   │   └── supabase/client.ts   # Optional Supabase browser client
│   └── types/
│       └── calendar.ts          # Shared TypeScript interfaces
├── .env.example                 # Environment variable template (no secrets)
└── README.md
```

---

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Run in Local Demo Mode (zero configuration)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Supabase environment variables configured, Jood runs automatically in **Local Demo Mode** (persisting edits in `localStorage` and offering a **Reset Demo** button).

### 3. Connect Supabase (optional for Phase 1, recommended before deployment)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase **SQL Editor**, run [`supabase/schema.sql`](./supabase/schema.sql), followed by [`supabase/seed.sql`](./supabase/seed.sql).
3. Copy `.env.example` to `.env.local` and fill in your project credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_JOOD_HOUSEHOLD_ID=00000000-0000-4000-8000-000000000001
```

4. Restart `npm run dev`. The header pill will switch to **Supabase Connected**.

> **Security note:** Never commit `.env.local`, passwords, or Supabase `service_role` keys to Git.

---

## Useful Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run build` | Create production build & verify TypeScript |
| `npm run lint` | Run ESLint checks |
| `npm start` | Serve production build locally |

---

## Deployment (Vercel)

Once reviewed and pushed to GitHub (`jood`):
1. Import the `jood` GitHub repository in [Vercel](https://vercel.com).
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_JOOD_HOUSEHOLD_ID` in Vercel Project Settings → Environment Variables.
3. Deploy — Vercel will automatically build and serve the Next.js application.
