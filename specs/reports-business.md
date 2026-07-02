# Reports — Business

## Purpose
Business reports translate raw sales, purchase, and expense transactions into the documents an owner, accountant, or external auditor reads to judge profitability and outstanding obligations: Profit & Loss, Business Status, Account Receivables, Account Payables, Sales Ledger, and Expense Ledger. These reports are the primary input for monthly board reviews and for year-end tax filings prepared by an external accountant.

## Business Workflow
1. From `/reports`, the user clicks one of the Business cards.
2. Select an inquiry period via `AdvancedDateRangePicker` (presets: This Month, Last Month, This Quarter, This Year, Custom). Persisted to `localStorage` via `usePersistedState` so the filter survives navigation.
3. For Profit & Loss, additionally set Base Currency (KHR/USD), USD↔KHR exchange rate (default `4011`), Include transactions with no-purpose, Include VAT.
4. For AR/AP, set As-of date, name search, and Show only with balance.
5. Click Search to materialise results. P&L hides the filter row after Search and offers a "Back to Inquiry Option" link.
6. Inspect the report: P&L is a collapsible tree (Type → No-Purpose bucket → Group → Purpose → Item); click a leaf row to open a transactions modal. Sales/Expense Ledger is a per-contact section with All / Unknown tabs.
7. Export to Excel or Print using the action row in the page header.

## What's Implemented (V2)
- Profit & Loss: `src/app/(dashboard)/reports/business/profit-loss/page.tsx` — live P&L tree built from `mockInvoices` (Sales), `mockBills` (Purchases), `mockReceipts` (Expenses); groups by `purposeAccount`; toggles for Include VAT and Include no-purpose; KHR is the canonical currency and amounts are converted to display currency by `convert()`; transaction drill-down modal lists Date / Purpose / Description / Contacts / Currency / Amount.
- Business Status: `src/app/(dashboard)/reports/business/business-status/page.tsx` — per-contact per-day rows aggregating Sales, Expenses, Received, Paid; All / Unknown contact-group tab; per-currency totals row (USD + KHR).
- Account Receivables: `src/app/(dashboard)/reports/business/account-receivables/page.tsx` — `listContactsSync()` × outstanding `mockInvoices` (non-Paid); opening balance from `invoiceSettingsStore.arBalances` when `arBalanceForwardingEnabled`; per-currency total.
- Account Payables: `src/app/(dashboard)/reports/business/account-payables/page.tsx` — same shape but bills + `apBalances` + `apBalanceForwardingEnabled`.
- Sales Ledger: `src/app/(dashboard)/reports/business/sales-ledger/page.tsx` — per-contact section showing Supply Price, VAT, Sales Amt, Received Amt, AR Balance; All / Unknown tab; source `mockInvoices` joined with `listContactsSync()`.
- Expense Ledger: `src/app/(dashboard)/reports/business/expense-ledger/page.tsx` — mirror of Sales Ledger using `mockBills`, showing Supply Price, VAT, Expenses Amt, Paid Amt, AP Balance.
- Shared dependencies: `PageHeader` for the title/action row, `AdvancedDateRangePicker` for the inquiry period, `usePersistedState` for filter persistence, `exportToExcel` / `printTable` for output.
- No business-specific components are factored into `src/components/reports/` yet; all logic lives in each page file.

## Key Reports / Screens

| Report | What it shows | Route | Source data |
|---|---|---|---|
| Profit & Loss | Hierarchical Sales / Purchases / Expenses → Group → Purpose → Item with Net Profit/Loss footer | `/reports/business/profit-loss` | `mockInvoices`, `mockBills`, `mockReceipts` |
| Business Status | Per-contact per-day Sales/Expenses/Received/Paid, USD + KHR totals | `/reports/business/business-status` | `mockInvoices`, `mockBills` |
| Account Receivables | Per-contact opening balance + outstanding invoice balance = AR balance | `/reports/business/account-receivables` | `listContactsSync()`, `mockInvoices`, `invoiceSettingsStore.arBalances` |
| Account Payables | Per-contact opening balance + outstanding bill balance = AP balance | `/reports/business/account-payables` | `listContactsSync()`, `mockBills`, `invoiceSettingsStore.apBalances` |
| Sales Ledger | Per-customer transactional ledger (Supply Price, VAT, Sales, Received, AR running balance) | `/reports/business/sales-ledger` | `mockInvoices` + contacts |
| Expense Ledger | Per-supplier transactional ledger (Supply Price, VAT, Expenses, Paid, AP running balance) | `/reports/business/expense-ledger` | `mockBills` + contacts |

## Data Model / Fields

Input filters (common):
- `dateFrom`, `dateTo` — `Date | undefined`, persisted as ISO strings in `usePersistedState`.
- `search` — name substring filter on contact display name.
- `groupTab` — `"all" | "unknown"` for Business Status, Sales Ledger, Expense Ledger.
- AR/AP: `asOfDate` (yyyy-mm-dd), `showOnlyWithBalance` checkbox.

Profit & Loss specific filters:
- `baseCurrency` — `"KHR" | "USD"`, default `KHR`.
- `exchangeRate` — number, default `4011`.
- `includeNoPurpose` — show / hide the "Sales/Purchases/Expenses with No-Purpose/Account" bucket.
- `includeVat` — when true, line amounts use `total` (`subtotal + tax`); when false, `subtotal`.

P&L tree shape (`PLType`):
- `id`, `label`, `amount` — type-level totals.
- `noPurpose: { label, amount, purposeKey }` — clickable bucket.
- `groups[]` — each `{ id, label, amount, purposes[] }`; each purpose `{ id, label, amount, items[] }`.
- `PLDetailRow`: `date`, `purposeAccount`, `description`, `contacts`, `currency`, `amount`.

Business Status row (`BusinessStatusRow`): `id`, `date`, `name`, `taxId`, `currency`, `sales`, `expenses`, `received`, `paid`, optional `isUnknown`.

Sales Ledger transaction: `supplyPrice`, `vat`, `salesAmt`, `receivedAmt`, `arBalance` (running).
Expense Ledger transaction: `supplyPrice`, `vat`, `expensesAmt`, `paidAmt`, `apBalance` (running).

KHR formatting uses the `R` prefix everywhere (`fmt(val, "KHR")` → `R{value}`); USD uses `${value.toFixed(2)}`. Zero values render as `-`.

## Integrations
- Source data: `mockData/invoices.mock`, `mockData/bills.mock`, `mockData/receipts.mock` (expenses), `lib/api/contacts.listContactsSync` (contact directory), `invoiceSettingsStore` (AR/AP opening balances and balance-forwarding toggles).
- Cross-currency conversion: P&L canonicalises all amounts to KHR (using `inv.exchangeRate || exchangeRate`) then `convert()` divides by `exchangeRate` if the display currency is USD.
- Export: `exportToExcel` writes a flat row-set with indented Type labels for the P&L hierarchy; AR/AP export includes No., Name, Tax ID, Currency, Opening Balance (when enabled), AR/AP Balance.
- Print: `printTable(title, subtitle)` opens a print-formatted view.
- Outbound: none directly — P&L results feed the e-filing workflow indirectly (the GDT VAT return is generated from sales and purchase data; see `specs/reports-e-filing.md`).

## Notes / Open Items
- V1 clone faithful: blue vertical bar section headers, gray-bar table headers, centered report titles, "Please click the Search button" empty state for P&L, "Inquiry Period / Base Currency" subtitle row.
- Profit & Loss color-coding follows V1: gray-bold for Type, light-green for No-Purpose buckets and leaf items (clickable), yellow for Group and Purpose rows, red for Expenses Type, green/red footer for Net Profit/Loss.
- AR and AP opening balances depend on `invoiceSettingsStore` toggles (`arBalanceForwardingEnabled` / `apBalanceForwardingEnabled`) — when off, opening is zero. Mounted-guard pattern used to avoid hydration mismatch.
- "Unknown" group tab on Business Status / Sales Ledger / Expense Ledger filters to contacts marked `isUnknown` in mocks — production wiring requires a real `contact.group` field.
- VAT calculation: P&L's "Include VAT" toggle uses `inv.total` vs `inv.subtotal`. For receipts the formula is `r.amount + r.taxAmount` vs `r.amount`. This matches V1 but does not yet handle reverse-charge or VAT-exempt purposes separately.
- No balance sheet / cash flow statement screens yet — only P&L and AR/AP summaries. V1 has neither, so V2 parity is intact.
- Drill-down modal in P&L lists raw transactions but the Amount column is currently hard-coded to USD format (`$${r.amount.toFixed(2)}`) regardless of the row currency — minor gap to fix.
- Cambodia-specific: no automatic GDT chart-of-accounts mapping yet; "Purpose / Account" is a free-text grouping that the user maintains on each invoice/bill/receipt.
