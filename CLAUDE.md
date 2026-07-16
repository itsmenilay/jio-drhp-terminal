# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Jio Platforms IPO Command Center** — a single-page interactive analyst dashboard for the Jio Platforms Limited DRHP (Draft Red Herring Prospectus, filed June 19, 2026). All figures are hand-transcribed from the DRHP into inline constants; there is no backend, no API, no data files. Deployed as a static Vite site (GitHub → Vercel).

## Commands

```bash
npm run dev       # Vite dev server on :5173
npm run build     # production build to dist/
npm run preview   # serve the built dist/
```

No tests, no linter configured. Verification is: `npm run build` must pass, then click through all 11 sections in the browser with zero console errors.

## Architecture

Everything lives in **`src/App.jsx`** (~2,300 lines, deliberately one file). `src/main.jsx` mounts it; `src/index.css` is only `@import "tailwindcss"` (Tailwind v4 via `@tailwindcss/vite`, no config file).

`App.jsx` is organized top-to-bottom in labeled banner-comment blocks:

1. **DESIGN TOKENS** — `const C = { ink, panel, panel2, line, amber, cyan, ash, paper, red, violet, … }`. The values are CSS `var()` strings, **not** hex. The actual hex palettes (dark + light) are defined in the inline `<style>` block inside `JioCommandCenter` under `[data-theme="dark"]` / `[data-theme="light"]`. The theme toggles by flipping a `data-theme` attribute on the root div (circle sun/moon button in header; persisted in `localStorage` key `jio-theme`). **Consequence:** never string-append alpha to a `C.*` color (`${C.amber}40` breaks — it's a `var()` string); use `color-mix(in srgb, ${C.amber} 25%, transparent)` instead.
2. **CORE DATA** — plain const objects transcribed from the DRHP: `COMPANY`, `ISSUE`, `FINANCIALS` (FY2024–26 arrays, values in ₹ millions), `PEER_COMPARISON`, `CAP_TABLE` / `CAP_PIE_PRE/POST`, `SUBSIDIARY_DETAIL` (35 entities) + `COUNTRY_GROUPS` (14 countries), `BOARD`, `KMP`, `RISKS`, `LITIGATION_SUMMARY`, `SPECTRUM`, `MARKET_SCOPE`. Derived values (`DUPONT`, dilution percentages) are computed from these at module load — when editing a base number, check nothing downstream hard-codes the old derived value in prose strings (the persona KPI/insight texts repeat many figures as literals).
3. **HELPERS** — `fmtMoney(millionRs, unit)` converts ₹ mn → Cr / Mn / Bn / USD (fixed `FX_USD = 90`); `StatChip`, `SectionTitle`, `Panel`, `Sparkline`, `tooltipStyle`.
4. **SECTIONS** — 11 components (`Overview`, `MarketScope`, `BusinessStrategy`, `Financials`, `NetworkSpectrum`, `CapTable`, `Subsidiaries`, `Governance`, `RiskRegister`, `LegalCompliance`, `IssueMechanics`) registered in the `NAV` array; the shell renders `NAV.find(id).comp`. Nav is a horizontal pill bar under the header (not a sidebar).
5. **PERSONA SYSTEM ("View as")** — `PERSONAS` defines five investor lenses (retail, hni, institutional QIB, wholesale big-NII, fdi FPI), each with SEBI definition, analyst summary, KPI list, watch-outs, green flags. `PERSONA_SECTION_INSIGHTS[persona][sectionId]` supplies a one-liner shown by `PersonaBanner` at the top of every section while a lens is active. Selecting a persona also opens `PersonaBrief`, a bottom-sheet drawer (backdrop / ✕ / Escape close it but keep the lens; "Investor brief" pill in header reopens). State lives in the shell and flows through the `ctx` object (`{ fy, unit, fmt, persona, … }`) passed to every section.
6. **SHELL** — `JioCommandCenter` (default export): global Fiscal Year toggle (repoints stat cards via `idx`), Units toggle (re-renders all `fmt()` money), persona selector, theme toggle, nav, footer.

### Notable implementation details

- **Subsidiaries graph**: d3-force (`d3-force` package only, not full d3) runs `simulation.tick()` 600× synchronously in a `useEffect`, then renders static SVG from the settled positions — no animation loop. `fx/fy` pins the JPL root node; viewBox is computed from node extents. Clicking a node fills the side info panel from `SUBSIDIARY_DETAIL`.
- **Charts** are Recharts; colors passed as `var()` strings work because SVG paint attributes participate in the CSS cascade.
- **Tailwind v4 syntax**: important modifier is trailing (`py-3!`), not leading (`!py-3`).
- Fonts (Inter, Space Grotesk, JetBrains Mono) load from Google Fonts via `<link>` in `index.html`, not CSS `@import`.
- The original standalone file `Jio_Platforms_IPO_Command_Center (2).jsx` at repo root is superseded by `src/App.jsx` and is `.gitignore`d — never edit it.

### Data integrity rules

Figures were cross-verified for internal consistency (CAGRs, balance-sheet identity, EPS from share count, cap-table sums to 100%, USD at ₹90/$). When touching numbers, keep these invariants:
- `totalIncome − totalExpenses = pbt`; `totalEquity + totalLiabilities = totalAssets` (all three years).
- Cap-table pie slices must sum to ~100 (marquee funds group = 13.16%).
- Post-issue promoter stake = 66.43% × preIssueShares/postIssueShares ≈ 64.5% — quoted as a literal in several persona strings.
- Anything speculative (price-band simulator, implied P/E) must stay labeled illustrative — SEBI ICDR bars forward projections in DRHP-derived material; the footer's "Not investment advice" disclaimer stays.

## Deploy

Push to GitHub, import at vercel.com/new — Vercel auto-detects Vite (build `vite build`, output `dist`), zero config. Bundle is ~750 kB minified / ~211 kB gzip (Recharts dominates); code-splitting was deliberately skipped.
