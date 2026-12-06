# Marketplace API Change Radar

Tracks Shopify, Amazon SP-API and eBay API changes and turns them into business impact, deadlines and actions.

> **The data is a curated, source-verified set** of real API changes in `src/data/verified/records.json`. Every record links to the vendor's official documentation. Priority is never stored: it is calculated by `src/lib/scoring.ts`.

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build check
npm test        # unit tests: scoring engine + dataset quality gate (duplicates, sources, rationales)
```
Deadlines are measured from the visitor's current date, so overdue and due-soon counts never go stale.
Deploys to Vercel with default settings.
