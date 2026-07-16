# Jio Platforms IPO Command Center

Interactive analyst dashboard for the Jio Platforms Limited DRHP (filed June 19, 2026): financials, cap table, subsidiary network graph, governance, risk register and issue mechanics — with per-investor-type "lenses" (retail, HNI, QIB, large NII, FPI).

All figures are from the Draft Red Herring Prospectus (restated consolidated). **Not investment advice.**

## Run locally

```bash
npm install
npm run dev
```

## Deploy to Vercel

Push this repo to GitHub, then import it at [vercel.com/new](https://vercel.com/new). Vercel auto-detects Vite — no configuration needed (build command `vite build`, output `dist`).

## Stack

Vite · React 18 · Tailwind CSS v4 · Recharts · d3-force · lucide-react
