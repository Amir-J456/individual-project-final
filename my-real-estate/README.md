# HomePal

This is a property management app dashboard catered to UK homowners for a final year project at City St George's University of London.
HomePal gives homeowners a compact, user friendly view of their property in regards to:

- estimated market value
- local sales data
- documents storage
- condition assessment tool, using HM Land Registry open data.

**Deployment link:** https://individual-project-final-1xcpg62lp-jahir-amirs-projects.vercel.app

---

## Features

- **Property Valuation** — estimated market value based on recent HM Land Registry transactions near your postcode, with additional adjusted for market trend and property condition.
- **Condition Assessment** — This is a checklist guiding user through series of questions to deteremine the additional perecentage increase/decrease to their property based on its conditions.
- **Market Analysis** — yearly price trends based on the area. average prices by property type displayed via a barchart and displays 5 of the most recent transactions of properties in your nearby area.
- **Document Manager** — upload/download documents related to your property. They can have tags to label the documents with e.g. certificates, surverys etc. Search bar to filter your documents.

---

## Folder Structure

```
my-real-estate/
├── app/
│   ├── api/                  # Next.js API routes
│   │   ├── valuation/        # HM Land Registry Price Paid data
│   │   └── market/           # HM Land Registry HPI data
│   ├── auth/
│   │   └── callback/         # OAuth PKCE callback handler
│   ├── (auth)/               # Login and signup pages
│   ├── components/           # Shared UI (sidebar, navbar)
│   ├── domains/              # Feature pages and Jest tests
│   │   ├── overview/
│   │   ├── Valuation/
│   │   ├── documentManager/
│   │   ├── marketAnalysis/
│   │   └── settings/
│   ├── lib/                  # Supabase client, shared caching layer
│   └── globals.css
├── public/
└── package.json
```

---

## Stack

- **Frontend** — Next.js 16, React 19, TypeScript
- **Backend** — Next.js API routes, Supabase (auth, database, storage)
- **Data** — HM Land Registry Price Paid API, UK HPI API
- **Charts** — Recharts
- **Testing** — Jest, React Testing Library

---

## DISCLAIMER:

- **Database is hosted on supabase, but for reference i have put the code in the schema.sql**

---

## Install & Run

Requires Node.js 18+.

```bash
cd my-real-estate
npm install
npm run dev
```

Create a `.env.local` file in `my-real-estate/` with your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_KEY=...
```

Open [http://localhost:3000](http://localhost:3000).

---

## Tests

```bash
cd my-real-estate
npm test
```

Tests cover rendering, user interactions, Supabase calls, and core logic (condition scoring, valuation breakdown, document upload/delete).
