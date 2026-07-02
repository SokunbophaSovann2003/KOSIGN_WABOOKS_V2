# Banking — USD

## Purpose
The Banking → USD section is the dollar-denominated mirror of the KHR bank workspace. Most Cambodian B2B trade — and almost all cross-border activity — settles in USD, so this is the most-visited Banking area for the majority of users. It hosts the same four workflows (Account Inquiry, Transaction History, Credit Confirmation, Debit Confirmation) filtered to USD accounts only.

## Business Workflow
1. User opens any of the four USD pages from the side nav.
2. Account Inquiry lists every active USD account with its current and available balance and last sync time; selecting a non-Manual row enables the (mock) real-time Update.
3. Clicking a bank or account number drills into Transaction History scoped to that bank/account.
4. In Transaction History, the bookkeeper inspects deposits and withdrawals, edits memos, and adds manual transactions for non-API accounts (Cash transfers, bank fees the API missed, etc.).
5. Credit Confirmation lets the bookkeeper assign a Purpose to each incoming USD movement (A/R Received, Advance Received, Interest Earnings, Transfer between My Accounts, Loan Borrowing) and link to the originating invoice. Once confirmed, the row is locked.
6. Debit Confirmation does the same for outgoing movements (A/P Paid, Cash Advance, Loan Repayment, Bank Fee, Tax, Salary), linking to bills, cash-advance ledgers, or loan accounts.
7. Confirmed entries flow into the Cash Book, A/R, A/P, and Reports.

## What's Implemented (V2)
- Four thin route pages under `src/app/(dashboard)/banking/usd/`:
  - `account-inquiry/page.tsx` → renders `<AccountInquiryView currency="USD" />`
  - `transaction-history/page.tsx` → renders `<TransactionHistoryView currency="USD" />`
  - `credit-confirmation/page.tsx` → renders `<ConfirmationView kind="credit" currency="USD" />`
  - `debit-confirmation/page.tsx` → renders `<ConfirmationView kind="debit" currency="USD" />`
- Shared components in `src/components/banking/`:
  - `AccountInquiryView.tsx` — accounts grid + (mock) Update button with last-sync orange chip.
  - `TransactionHistoryView.tsx` — bank statement table with manual-transaction add.
  - `ConfirmationView.tsx` — Credit/Debit modes via the `kind` prop.
  - `ManualTransactionDialog.tsx`, `TransactionDetailsDialog.tsx`.
  - `CreditConfirmPurposeDialogs.tsx`, `DebitConfirmPurposeDialogs.tsx` — purpose-routing flows (single and bulk).
- Data: `mockUSDAccounts` in `src/lib/mockData/bankAccounts.mock.ts`; `mockBankTransactions` filtered by `currency === "USD"`; `mockCreditConfirmations` and `mockDebitConfirmations` filtered by `currency === "USD"`.

## Key Screens
**Account Inquiry — `/banking/usd/account-inquiry`**
- "Last Update" orange chip in the header summarises the max sync age across API accounts.
- Filter: bank select (All Banks + banks from `mockUSDAccounts`).
- Columns: select | Bank | Account No. | Account Type | Account Nickname | Balance | Available Balance | Last Update | Results (`Complete` / `Error` badge).
- Footer: `Total(USD) · N account(s)` with `${amount.toFixed(2)}` formatting and a separate Available subtotal.
- Update button performs a mock sync (`lastUpdate = "0 days ago"`, `syncResult = "Complete"`).

**Transaction History — `/banking/usd/transaction-history`**
- Filters: date from/to, bank, account, type (deposit / withdrawal), search; deep-link via `?bank=...&accountNo=...`.
- Columns (configurable via ViewSetting, persisted as `wabooks-transaction-history-columns`): Date, Time, Bank, Account No., Account Type, Account Nickname, Ref No., Deposit, Withdrawal, Balance, Remarks, Memo.
- Manual transactions added via `ManualTransactionDialog`; row click opens `TransactionDetailsDialog` for memo edits.

**Credit Confirmation — `/banking/usd/credit-confirmation`**
- KPIs and filters: date range, bank, account, status (All / Unconfirmed / Confirmed), advance-suspense-only toggle, unconfirmed-first sort, search.
- Columns: select | Date | Time | Account | From | Reference | Credit (`$` prefix) | Received | Purpose | Status.
- Purpose flows (`ConfirmPurposeFlow`, `BulkConfirmPurposeFlow`) suggest the matching invoice; preview via `InvoiceDetailModal`. Once a credit is matched, `lockCreditConfirmationByBankTxnId` ties it to the invoice.

**Debit Confirmation — `/banking/usd/debit-confirmation`**
- Same shape, outflow direction. Columns include `To` instead of `From` and `Debit` instead of `Credit`. Bill preview via `BillDetailModal`.

## Data Model / Fields
`BankAccount` (USD rows): `accountType` is `Current (USD)` or `Savings (USD)`; balances are decimals with 2 fraction digits (e.g. `23512.40`).

`BankTransaction` (USD): `deposit`, `withdrawal`, `balance` as decimals; `inputType` of `api` rows carries non-empty `lastUpdate` and `refNo` like `"API-2024-003"`.

`CreditConfirmation` / `DebitConfirmation` (USD): same fields as KHR but `currency: "USD"`; rows where `settledInvoiceNo` is set are Confirmed and locked.

Formatting: `sym = "$"` and `fmt(v) = "$" + v.toLocaleString({ minimumFractionDigits: 2 })`.

## Integrations
- **Account Management:** the USD account list is sourced from `mockUSDAccounts` (filtered by `isActive`). Account Management is the editor; Inquiry is the read view with sync.
- **Account Permission:** per-employee account toggles in `/banking/account-permission` decide visibility (today the demo shows all).
- **Sales Invoices (A/R):** credit confirmations link to invoices via `bankTxnId` → `settledInvoiceNo`; `lockCreditConfirmationByBankTxnId` runs from invoice payment to mark the bank credit Confirmed.
- **Purchases Bills (A/P):** debit confirmations link to bills with preview via `BillDetailModal`.
- **Cash Advances:** advance-suspense purposes route through `DebitConfirmPurposeDialogs` to create or settle cash-advance transactions.
- **Cash Book:** confirmed entries can post mirror entries when the purpose is a cash settlement.
- **Cheque:** Cleared USD cheques surface here once posted; today the linkage is loose (Cleared cheque does not auto-create a bank transaction).
- **Loan / Time Deposit:** Loan Borrowing and Loan Repayment purposes target Loan accounts in Account Management.

## Notes / Open Items
- V1 reference: orange "Last Update" chip on Inquiry, color-coded `Complete` / `Error` badges, manual-account tooltip, ViewSetting column toggle, and the unconfirmed-first sort flag are all V1 patterns.
- USD displays use `$` with 2 decimals always; the shared `ConfirmationView` uses `sym = "$"`.
- Mock data is heavier on USD than KHR (most seeded confirmations are USD).
- Real-time bank-API sync is a mock — the Update button only updates UI fields.
- The same persisted column-visibility key is shared with the KHR page, by design — column choices follow the user across currencies.
- Skeletons: bulk Excel upload of bank statements, true API connection, and per-account permission enforcement at the data layer are out of scope for V2 preview.
