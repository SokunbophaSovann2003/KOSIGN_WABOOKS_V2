# Reports — E-Filing

## Purpose
E-Filing reports produce the monthly tax templates that a Cambodian business submits to the General Department of Taxation (GDT). The four templates — Sales, Purchases, Salary, Withholding Tax — line up with the VAT return (monthly), the salary tax (Tax on Salary), and the withholding tax return that every registered taxpayer is required to file. The accountant generates a template per tax month, downloads it, then uploads to the GDT e-Filing portal; the records table is a download history so the bookkeeper can prove what was filed and when.

## Business Workflow
1. From `/reports`, the user clicks an E-Filing tile (Sales, Purchases, Salary, Withholding Tax).
2. Top filter row: select Inquiry Period (year only — 2026, 2025, 2024, 2023, 2022). The table refreshes to show all records whose `period` (`YYYY-MM`) starts with the selected year.
3. Click **Generate** — opens a popover. Choose Tax Year, Tax Month (`01`-`12`), and (Salary only) the exchange Rate (default `4011`).
4. Click Confirm. A new row is prepended to the table with `type`, `period`, `lastDownload` set to the current timestamp (`dd-MM-yyyy HH:mm:ss`), and `downloadBy` set to the current user from `useAuthStore`.
5. Click **Download** on any row — `downloadEFilingTemplate(type, period)` generates the GDT-shaped CSV/XLSX template for that month.
6. The accountant opens the downloaded file, reviews the line items, and uploads it to the GDT e-Filing portal (external — outside WABOOKS).
7. The download history table stays as the audit trail of who filed what month.

## What's Implemented (V2)
- E-Filing Sales: `src/app/(dashboard)/reports/e-filing/sales/page.tsx` — thin wrapper passing `title="Sales"`, `type="Sales"`, `records={mockEFilingSales}` to the shared page component.
- E-Filing Purchases: `src/app/(dashboard)/reports/e-filing/purchases/page.tsx` — same pattern with `mockEFilingPurchases`.
- E-Filing Salary: `src/app/(dashboard)/reports/e-filing/salary/page.tsx` — derives the record list from `mockPayrolls` (one record per unique `monthYear`, sorted descending), passes `withRate` and `defaultRate={4011}` to render the Rate column and Rate input.
- E-Filing Withholding Tax: `src/app/(dashboard)/reports/e-filing/withholding-tax/page.tsx` — wrapper with `type="WithHolding"` and `mockEFilingWithholding`.
- Shared component: `src/components/reports/EFilingPage.tsx` — the only file in `src/components/reports/`. Renders the back link, year-only inquiry filter, Generate popover (Tax Year / Tax Month / optional Rate), table (Type, Period, optional Rate, Last Download, Download by, Download button), and empty state.
- Download helper: `src/lib/efiling-download.ts` (`downloadEFilingTemplate(type, period)`) — produces the per-template file.
- Mock data: `src/lib/mockData/reports/eFiling.mock.ts` exports `EFilingType` (`"Sales" | "Purchases" | "Salary" | "WithHolding"`), `EFilingRecord`, and per-type seed arrays.

## Key Reports / Screens

| Report | What it shows | Route | Source data |
|---|---|---|---|
| Sales (VAT) | Monthly sales template for the GDT VAT return (output VAT) | `/reports/e-filing/sales` | `mockEFilingSales` |
| Purchases (VAT) | Monthly purchases template for the GDT VAT return (input VAT) | `/reports/e-filing/purchases` | `mockEFilingPurchases` |
| Salary | Monthly Tax on Salary template; includes exchange rate column | `/reports/e-filing/salary` | `mockPayrolls` (one row per unique month-year) |
| Withholding Tax | Monthly Withholding Tax template (rent, services, professional fees, dividends) | `/reports/e-filing/withholding-tax` | `mockEFilingWithholding` |

## Data Model / Fields

`EFilingType`: `"Sales" | "Purchases" | "Salary" | "WithHolding"`.

`EFilingRecord` (table row):
- `id` — synthetic, `gen-{timestamp}` for newly generated rows.
- `type` — one of the `EFilingType` values.
- `period` — string `YYYY-MM` (e.g. `2025-03`).
- `rate?` — number, only present on Salary rows; rendered with `R` prefix via `fmtRate(v)`.
- `lastDownload` — timestamp `dd-MM-yyyy HH:mm:ss` set at generate time.
- `downloadBy` — display name of the user who triggered Generate, pulled from `useAuthStore`.

Input filters / generate form:
- `inquiryYear` — `"2026" | "2025" | "2024" | "2023" | "2022"`.
- `genYear` — same year set.
- `genMonth` — `"01"`-`"12"`.
- `genRate` — string-typed numeric input (Salary only); sanitised via `Number(genRate.replace(/[^\d.]/g, ""))` with fallback to `defaultRate` (`4011`).

Output file shape — produced by `downloadEFilingTemplate(type, period)`; specific columns are template-driven per GDT spec (Sales: supplier TIN, invoice no., date, taxable supply, VAT, total; Purchases: mirror columns for inputs; Salary: employee TIN, gross salary, exempt allowances, taxable base, ToS tax; Withholding: payee TIN, payment type code, gross, withholding rate, tax withheld).

## Integrations
- Source data:
  - Sales template → `mockInvoices` (in V2 the records are seeded mock; in production the template should pull from `salesStore` / `mockInvoices`).
  - Purchases template → `mockBills`.
  - Salary template → `mockPayrolls` — V2 already wires this to the live payroll mock, deriving one record per unique `monthYear`.
  - Withholding template → withholding-flagged expenses / payments (not yet sourced from live data; uses `mockEFilingWithholding` seed).
- Exchange rate: Salary template carries the per-month USD↔KHR rate inline because the GDT salary return must be filed in KHR; default rate is `4011`.
- Export targets:
  - Local file download (CSV/XLSX) via `downloadEFilingTemplate`.
  - The downloaded file is the GDT-format upload; WABOOKS does not call the GDT e-Filing portal directly — the accountant uploads manually.
- Auth: `useAuthStore.user.name` is recorded into `downloadBy` so the history table doubles as a filing audit log.

## Notes / Open Items
- V2 layout is V1-faithful: page-level Back link to `/reports`, inquiry period row above the table, Generate popover with red-dot required indicators, table with the Download button styled blue-on-white.
- Years are hard-coded to `2022-2026` in `EFilingPage.tsx` — needs to roll forward annually (consider deriving from `new Date().getFullYear()`).
- Only Salary uses the `withRate` flag; Sales / Purchases / Withholding hide the Rate column. If a future Withholding rate (14%, 10%, 4%, 6%, 15%) becomes mandatory per row, the model needs a `rate` per line, not per filing.
- `downloadEFilingTemplate` is implemented in `src/lib/efiling-download.ts` (not opened here) — it must emit the exact GDT column order; any drift breaks the upload.
- The Withholding template does not yet differentiate between resident vs non-resident, and between the GDT-defined withholding categories (rent 10%, services to non-residents 14%, etc.) — flag for V2 follow-up.
- Sales/Purchases templates are independent of the Profit & Loss screen — they include VAT-bearing line items only; sales without VAT (export, exempt) must still appear with `0` VAT, not be excluded.
- No bulk generate (e.g. generate Q1 2026 in one click) — V1 also lacks this, parity maintained.
- The history table is local state (`useState`) and does not persist across reloads — V1 persists to backend; V2 gap (acceptable while backend is mocked).
- Cambodia-specific regulatory notes:
  - VAT return (Sales + Purchases templates) is due the 20th of the following month.
  - Tax on Salary (Salary template) is also due the 20th of the following month.
  - Withholding Tax is filed with the monthly tax return on the same 20th deadline.
  - The GDT e-Filing portal requires the taxpayer's TIN (Tax Identification Number) on the upload — TIN is held on the company profile (not in this screen) and must already be configured before any template is meaningful.
