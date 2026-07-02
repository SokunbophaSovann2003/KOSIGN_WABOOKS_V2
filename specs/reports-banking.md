# Reports — Banking

## Purpose
Banking reports give the business owner and accountant a daily snapshot of every cash and bank position held by the company: physical cash on hand, current accounts, savings accounts, time deposits, and outstanding loans, in both KHR and USD. The Daily Cash and Daily Financial reports are the two snapshots an owner reviews each morning to confirm liquidity and reconcile against the bank statements; they are also the source for treasury sign-off and external auditor walkthroughs.

## Business Workflow
1. User opens Reports landing page (`/reports`) and clicks Banking → Daily Cash or Daily Financial.
2. Set the as-of date (defaults to today) and the currency filter (All / USD / KHR).
3. For Daily Financial, optionally toggle: Show account nickname, Show active accounts only, Include internal transfers.
4. Click Search to apply filters; the page recomputes opening balance, debit/credit count and amounts, and closing balance per currency from the cash book and bank account stores.
5. Review the per-currency Financial Status summary (KHR Total / USD Total) and the per-section detail tables (Cash, Current Accounts, Savings Accounts, Time Deposits, Loan).
6. Drill into a row by clicking the underlined bank/account number (Daily Financial only — links to the banking account drawer in V1; not wired in V2).
7. Export to Excel (`exportToExcel`) or Print (`printTable`) via the icon row above the title block.

## What's Implemented (V2)
- `/reports` landing dashboard: `src/app/(dashboard)/reports/page.tsx` — KPI tiles (revenue, expenses, net profit, cash balance), 6-month revenue-vs-expense line chart, P&L pie, A/R aging bar, top 5 customers/suppliers, recent activity table. Period selector: thisMonth / lastMonth / thisQuarter / thisYear. Data from `mockInvoices`, `mockBills`, `mockApprovals`.
- Banking → Daily Cash: `src/app/(dashboard)/reports/banking/daily-cash/page.tsx` — single page with as-of date filter, currency radio (All/USD/KHR), Excel + Print actions, KHR Total / USD Total summary tables, Cash detail (Opening Balance, Debit count, Debit, Credit count, Credit, Balance), Current Accounts, Savings Accounts, Time Deposits, Loan sections.
- Banking → Daily Financial: `src/app/(dashboard)/reports/banking/daily-financial/page.tsx` — superset of Daily Cash, adds Show nickname / Active only / Include internal transfers checkboxes, additional "Internal Debit" and "Internal Credit" columns on Current and Savings Accounts, Line of Credit column on Loan.
- Inline `Section` and `BankAccountSection` helper components defined in the Daily Cash and Daily Financial page files (not extracted to `src/components/reports/`).
- `src/components/reports/` contains only `EFilingPage.tsx` today — no Banking-specific shared components are factored out yet.

## Key Reports / Screens

| Report | What it shows | Route | Source data |
|---|---|---|---|
| Overall Dashboard | KPI tiles, trend chart, P&L pie, A/R aging, top customers, top suppliers, recent activity | `/reports` | `mockInvoices`, `mockBills`, `mockApprovals` |
| Daily Cash | Snapshot of cash + bank balances as of a date, per currency, with debit/credit movement counts | `/reports/banking/daily-cash` | `useCashBookStore`, `mockUSDAccounts`, `mockKHRAccounts`, `mockTimeDeposits`, `mockLoans` |
| Daily Financial | Daily Cash + internal-transfer columns, account nickname, line of credit, active-only filter | `/reports/banking/daily-financial` | Same as Daily Cash + `BankAccount.accountNickname` |

## Data Model / Fields

Input filters:
- `asOf` — ISO date string, defaults to today; display formatted as `dd-MM-yyyy`.
- `currency` — `"all" | "USD" | "KHR"` radio.
- Daily Financial toggles: `showNickname`, `activeOnly`, `includeInternal`.

Cash position fields (computed per currency from `cashBookStore.entries`):
- `opening` — balance from the `opening_balance` entry.
- `debit`, `credit` — sum of debit/credit columns for entries up to `asOf`.
- `debitCount`, `creditCount` — count of non-zero debit/credit rows.
- `balance` — `opening + credit - debit`.

Bank account fields: `bank`, `accountNo`, `accountNickname`, `currency`, `balance`, `accountType` (`Current…`/`Savings…`), `isActive`.
Time deposit fields: `bank`, `accountNo`, `accountNickname`, `depositTitle`, `maturityDate`, `currency`, `balance`.
Loan fields: `bank`, `accountNo`, `accountNickname`, `loanTitle`, `maturityDate`, `currency`, `loanCommitment` (line of credit), `loanBalance`.

KHR amounts use the `R` prefix via local `fmtKhr` (`R{value.toLocaleString()}`). USD uses `$` with two decimals.

## Integrations
- Source: `useCashBookStore` (cash debit/credit ledger), `mockData/bankAccounts.mock` (USD + KHR accounts), `mockData/timeDeposits.mock`, `mockData/loans.mock`. All mock — no API client wired in V2.
- Export: `src/lib/export-excel.ts` writes section-tagged rows to `daily_cash_{dd-MM-yyyy}.xlsx` / `daily_financial_{dd-MM-yyyy}.xlsx`.
- Print: `src/lib/print-table.ts` opens a printable view.
- Outbound: none — banking reports do not push to GDT or to a bank e-statement.

## Notes / Open Items
- V2 layout mirrors V1: filter row, centered title with as-of/currency context line, per-currency summary tables, then detail tables. Daily Financial section header uses the blue vertical bar (`w-1 h-4 bg-blue-500`) per the V1 clone pattern.
- Bank account rows in Daily Financial currently render `0` for No. of Debits / Debit / No. of Credits / Credit and internal-transfer columns — skeleton placeholders. The wiring exists for cash but not yet for per-bank-account flow (gap once `bankAccountStore` exposes movement data).
- Internal transfer split is exposed as a checkbox but the calculation is not yet implemented.
- No PDF export in V2; Excel + Print only.
- Cross-currency totals intentionally not aggregated — KHR Total and USD Total stay separate, matching V1.
- Active-only filter applies to bank accounts only; time deposits and loans do not respect it yet.
- No drill-down navigation from a bank account row in V2 (V1 navigates to the account drawer); rows use `underline` styling to signal intent.
- Cambodia-specific: NBC daily exchange rate is not used here — exchange rate input appears only on Profit & Loss and Salary e-filing, not Daily Cash/Daily Financial.
