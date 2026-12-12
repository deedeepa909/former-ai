# AgriPulse AI — HACKIGNITE 1.0 Frontend

> **“Predict the Market. Reduce the Loss. Maximize Farmer Revenue.”**

Frontend-only agricultural market intelligence dashboard built with React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, and Papa Parse. All data is illustrative demo data stored in browser memory (`DEMO DATA – Not Live Government Market Data`).

## Features
- **Overview**: Hero banner with crop-aware local imagery (Tomato / Onion), 4 KPIs, connected historical & forecast price trend chart (3/5/7 day horizon), market price comparison, supply vs requirement chart, best net market highlight, alerts, and recent sample prices.
- **Data Management**: Local-only CSV drop zone & browser with Papa Parse validation (<= 5 MB, quoted cells, empty-line skipping, header/width/quote checks, missing cell & duplicate row counts, `Passed` / `Review` status). Includes `sample.csv`.
- **Price Forecasting**: 3/5/7 day illustrative forecast horizon, connected trend chart, per-date cards, and sample MAE/RMSE metrics.
- **Supply-Demand Intelligence**: Arrivals, opening/closing stock, available supply, net requirement, mismatch quantity/percentage, and market-specific alerts.
- **Market Recommendation**: Net revenue ranking after distance-based transport cost (`tonnes = quintals / 10`, `₹/tonne-km`), with selectable destinations and edge-case validation.
- **What-If Simulation**: Non-compounding presets (A/B/C/Reset) and independent `-50%` to `+100%` sliders for arrivals and demand, with negative-supporting before/after chart.

## Windows VS Code Commands
Open the project folder in VS Code (`Ctrl+Shift+\`` for terminal):

```powershell
# Install dependencies (or npm ci)
npm.cmd install

# Start local development server
npm.cmd run dev

# Run TypeScript type check
npm.cmd run typecheck

# Build standalone offline bundle (dist/index.html)
npm.cmd run build
```

## Offline Single-File Demo
After running `npm.cmd run build`, open `dist\index.html` directly in any browser (double-click without a server).
