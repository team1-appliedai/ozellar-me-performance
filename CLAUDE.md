# Ozellar ME Performance Dashboard — Project Context

## App Overview

**Ozellar ME Performance** is a maritime vessel monitoring dashboard focused on Main Engine (ME) performance analysis for Technical Superintendents. It provides real-time and historical performance analytics for 2-stroke electronically-controlled ME-C/ME-GI engines.

The app connects to MongoDB where voyage reports are stored as structured documents (`MePerformanceDoc`). Each document corresponds to a noon report or port arrival/departure, enriched with shop trial baseline data (`VesselBaselineData`) for deviation tracking.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| UI | Tailwind CSS, custom components |
| Charts | Recharts |
| Database | MongoDB (via Mongoose) |
| Icons | Lucide React |
| Auth | None (internal tool) |
| Deployment | Vercel (planned) |

---

## Repository

| Field | Value |
|-------|-------|
| GitHub | https://github.com/sriram5608/ozellar-performance (private) |
| Branch | `main` |
| Latest Commit | `6da2e63` |
| Commit Date | 2026-03-01 |
| Commit Message | "Initial commit: ME Performance Analysis Dashboard" |

---

## Project Structure

```
dashboard/
├── app/
│   ├── api/                        # API routes (MongoDB queries)
│   └── vessel/[vesselName]/        # Vessel detail pages
│       └── VesselDetail.tsx        # Main tab controller
├── components/
│   └── me-performance/
│       ├── MEEngineOverview.tsx    # Visual engine block + AI insights
│       ├── MERadarChart.tsx        # Multi-axis performance radar
│       ├── MESFOCAnalysis.tsx      # SFOC 4-chart analysis
│       ├── MECylinderBalance.tsx   # Per-cylinder comparison
│       ├── METCPerformance.tsx     # Turbocharger analysis
│       └── MEParameterDetail.tsx  # Generic single-parameter detail
├── lib/
│   └── me-performance/
│       └── helpers.ts              # Data extraction helpers
└── types/
    └── me-performance.ts           # Shared TypeScript types
```

---

## ME Performance Tabs (Current: 12 tabs)

| Tab ID | Component | Description |
|--------|-----------|-------------|
| `me-overview` | `MEEngineOverview` | Visual engine block, per-cylinder bars, side cards, AI Insights |
| `me-radar` | `MERadarChart` | Multi-axis radar vs baseline |
| `me-sfoc` | `MESFOCAnalysis` | SFOC trend (dual Y-axis), vs-load scatter, ISO correction |
| `me-cylinder-balance` | `MECylinderBalance` | Per-cylinder Pmax/Pcomp/ExhTemp/MIP/Power (6 params) |
| `me-tc-performance` | `METCPerformance` | TC RPM trend, vs-load scatter, deviations table |
| `me-pmax` | `MEParameterDetail` | Pmax KPIs + per-cyl bar + scatter + deviation history |
| `me-pcomp` | `MEParameterDetail` | Pcomp KPIs + per-cyl bar + scatter + deviation history |
| `me-exhaust-temp` | `MEParameterDetail` | Exhaust temp KPIs + per-cyl bar + scatter + deviation |
| `me-scav-press` | `MEParameterDetail` | Scav press KPIs + scatter + deviation (no per-cyl bar) |
| `me-fuel-index` | `MEParameterDetail` | Fuel index KPIs + scatter + deviation (no per-cyl bar) |
| `me-engine-speed` | `MEParameterDetail` | Engine RPM KPIs + scatter + deviation |
| `me-pressure-rise` | `MEParameterDetail` | Pmax–Pcomp KPIs + scatter + deviation |

> **Removed**: `me-tc-rpm` and `me-load-rpm` tabs (redundant / no baseline insight)

---

## Key Design Decisions

### Deviation Thresholds
- Good: < 5% deviation from baseline
- Warning: 5–10% deviation
- Critical: > 10% deviation

### ISO SFOC Correction
- Formula: `SFOC_ISO = SFOC_measured × (LCV_actual / 42.7)`
- LCV field: `fuelOilSystem[0]['foLCV(MJ/Kg)']` (primary), fallback to `correctedLCV(MJ/kg)`
- Shows amber warning if LCV is 0/missing

### Per-Cylinder Charts
- Only rendered for: `pmax`, `pcomp`, `exhaust-temp`
- Scav press, fuel index, engine speed, pressure rise: no per-cyl bar (manifold/global values)

### Adaptive Layout (MEParameterDetail)
- With per-cyl data: cylinder bar | scatter (top row) + full-width deviation (bottom)
- Without per-cyl data: scatter | deviation side-by-side (same height, no dead space)

### Rule-Based Insights (not LLM)
- AI Insights panel in Engine Overview uses threshold logic on deviations
- No API call — all computed client-side from deviation data

---

## Data Model (Key Types)

```typescript
// Core document per noon report
MePerformanceDoc {
  vesselName: string
  reportDate: Date
  averages: Record<string, number>   // aggregated values
  cylinders: CylinderData[]          // per-cyl Pmax/Pcomp/ExhTemp/etc
  fuelOilSystem: FuelOilData[]       // LCV, consumption
  tcData: TCData                     // TC RPM, pressures, temps
}

// Shop trial baseline per vessel
VesselBaselineData {
  vesselName: string
  shopTrial: { sfoc, pmax, pcomp, tcRpm, scavPress, ... }
  polynomials: { sfocCoeffs, tcRpmCoeffs, ... }  // load-dependent curves
}
```

---

## Changelog

### v0.1.0 — 2026-03-01 (commit `6da2e63`)

**Initial build: ME Performance Analysis Dashboard**

#### Tab Changes
- Removed `tc-rpm` tab (redundant with TC Performance tab)
- Removed `load-rpm` tab (propeller law scatter, no baseline comparison value)
- Dashboard now shows 12 tabs (was 14)

#### MEEngineOverview
- Glassmorphism borders on Fuel System, Cylinder Oil, Turbocharger, Air Cooler side cards
  (`rgba(255,255,255,0.72)` bg, slate-tinted borders, `backdrop-blur-sm`, box-shadow)
- Fixed Scavenge manifold layout: pressure and temperature boxes now properly aligned (`items-start`, fixed min-widths)
- Added **AI Insights panel**: rule-based finding cards (SFOC, TC RPM, Scav Press, Exhaust Temp, cylinder status) with violet toggle button and severity dot

#### MESFOCAnalysis
- Fixed blank ISO SFOC: LCV field lookup now checks `foLCV(MJ/Kg)` first
- Dual Y-axis Historical Trend: left axis = SFOC (g/kWh), right axis = Load % (gray dashed line)
- SFOC vs Load scatter: removed overlapping axis label, moved Legend to top
- ISO correction block always visible; amber warning shown when LCV = 0
- Added trend detection: compares last month vs 3-months-ago SFOC (>2% = rising/falling/stable)
- Added **Analysis Summary panel**: Current Status + conditional Recommendations text

#### MECylinderBalance
- Removed `Fuel Pump Index` from parameters (fuel index is identical across all cylinders on ME-C engines — no diagnostic value)
- Parameters now: Pmax, Pcomp, MIP, Exhaust Temp, Power, Pmax–Pcomp (6 params)
- Added **Cylinder Balance Notes** panel with 5 diagnostic bullets

#### METCPerformance
- Added **TC Performance Analysis Notes** two-column panel (good indicators / warning signs)

#### MEParameterDetail
- Removed `tc-rpm` and `load-rpm` from `ParameterType` and `PARAM_CONFIG`
- Removed per-cylinder bar chart for `scav-press` and `fuel-index` (manifold/global values — no per-cylinder meaning)
- Added `PARAM_NOTES` record with good/warning/critical interpretation text for all 7 parameter types
- **Adaptive layout**: tabs with no per-cylinder data now show scatter + deviation side-by-side (eliminates dead space)

#### helpers.ts
- `getLCV`: checks `foLCV(MJ/Kg)` first (confirmed field name), falls back to `correctedLCV(MJ/kg)`
- `getAvgFuelIndex`: added fallbacks for `averageFuelIndex` and `fuelIndex` keys

---

## Planned Features (Next Phase)

> Note to Claude: The user is planning significant new features. Keep this section updated as features are added.

- [ ] TBD — user will define next feature set

---

## Development Notes

### Running Locally
```bash
cd dashboard
npm install
npm run dev   # http://localhost:3000
```

### Environment Variables
```
MONGODB_URI=<connection string>
```

### Adding a New ME Tab
1. Add entry to `ME_TABS` in `VesselDetail.tsx`
2. Add `ParameterType` value in `MEParameterDetail.tsx` + entry in `PARAM_CONFIG` and `PARAM_NOTES`
3. Or create a new component for complex tabs (like MECylinderBalance/METCPerformance)

### Baseline Data
- Stored in `VesselBaselineData` collection
- Polynomial coefficients used for load-dependent baselines (TC RPM, SFOC, etc.)
- `getPolynomialFit(load, coefficients)` in helpers.ts

---

*Last updated: 2026-03-01*
