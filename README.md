# StockPilot

StockPilot is a fictional portfolio demonstration of inventory operations for retailers, wholesalers, and textile suppliers. It is a static web application for exploring stock levels, valuation, adjustments, and reporting. Production ERP and accounting work require a system with authenticated users, durable shared inventory, and controlled financial records.

## Features

- Overview with live inventory KPIs, charts, and low-stock alerts
- Searchable, filterable inventory with product details and confirmed stock-in and stock-out
- Movement history with date and type filters and filtered CSV export
- Valuation and stock reports with inventory, movement, and category CSV downloads
- Settings with a confirmed reset to the original demonstration data

The demonstration starts with 48 fictional SKUs across five categories and 96 reconciled historical movements. Suppliers and product records are synthetic. Valuation uses integer paise and displays Indian rupees. Adjustments and optional reasons stay in memory in the current browser tab. In-app navigation keeps the session, and a full reload or new tab restores the initial data.

## Technology

Next.js App Router, React, strict TypeScript, Tailwind CSS, Recharts, Radix UI Dialog, and Lucide. Inter is self-hosted. Verification uses Node.js tests, Playwright, and axe.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

For a local production preview:

```sh
npm run build
npm start
```

Open `http://127.0.0.1:3000`. The build writes a static export to `out/`.

## Verify and export

```sh
npm run lint
npm run typecheck
npm run test:unit
npx playwright install chromium
npm run build
npm run test:e2e
```

For a project site, use the same base path at build and test time:

```sh
NEXT_PUBLIC_BASE_PATH=/stockpilot-public npm run build
NEXT_PUBLIC_BASE_PATH=/stockpilot-public npm run test:e2e
```

For a separately approved GitHub Pages release of this repository, configure Pages to use GitHub Actions and manually dispatch **StockPilot Pages** from `main`. The workflow verifies the root and configured project path before uploading the final export. Serve the export as static files, preserving its route directories and `404.html`.

## Demo scope and credits

Keep entries fictional. The demo uses browser memory and local CSV downloads. It has no account system, shared persistence, inventory integrations, or financial postings.

See [asset credits](ASSET_CREDITS.md), the [Inter font license](public/licenses/OFL-Inter.txt), and the [third-party notices](public/licenses/THIRD-PARTY.txt).
