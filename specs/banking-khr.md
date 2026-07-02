# Banking — KHR

## Purpose
The Banking → KHR section is the dual-currency mirror of the USD bank workspace, dedicated to riel-denominated accounts. Cambodian SMBs operate with both currencies side by side, so the app keeps the workflows identical but filters every list, KPI, and confirmation to KHR-only data. This is where bookkeepers monitor balances, inspect statements, and confirm the purpose of every credit and debit movement for their KHR bank accounts.

## Business Workflow
1. User opens any of the four KHR pages from the side nav: Account Inquiry, Transaction History, Credit Confirmation, Debit Confirmation.
2. Account Inquiry shows all KHR accounts with balances; one row can be selected to trigger a (mock) real-time sync, except for Manual accounts.
3. From an account row, clicking the bank/account drills into Transaction History pre-filtered to that bank or account number.
4. In Transaction History, the bookkeeper reviews deposits and withdrawals, edits memos, and can add a Manual Transaction for accounts that are not API-synced.
5. In Credit Confirmation, each incoming KHR transaction is reviewed and given a Purpose (e.g. A/R Received, Advance Received, Interest Earnings, Loan Borrowing). The flow can auto-suggest the matching invoice and lock the confirmation when settled.
6. In Debit Confirmation, each outgoing KHR transaction is given a Purpose (A/P Paid, Bank Fee, Loan Repayment, Cash Advance, etc.) and links to the corresponding bill or cash advance.
7. Confirmed rows propagate to the Cash Book / A/R / A/P ledgers and to Reports.

## What's Implemented (V2)
- Four thin route pages under `src/app/(dashboard)/banking/khr/`:
  - `account-inquiry/page.tsx` → renders `<AccountInquiryView currency="KHR" />`
  - `transaction-history/page.tsx` → renders `<TransactionHistoryView currency="KHR" />`
  - `credit-confirmation/page.tsx` → renders `<ConfirmationView kind="credit" currency="KHR" />`
  - `debit-confirmation/page.tsx` → renders `<ConfirmationView kind="debit" currency="KHR" />`
- Shared components in `src/components/banking/`:
  - `AccountInquiryView.tsx` — accounts grid + sync action.
  - `TransactionHistoryView.tsx` — bank statement view with manual transaction support.
  - `ConfirmationView.tsx` — split between Credit and Debit modes.
  - `ManualTransactionDialog.tsx` — add/edit manual transaction.
  - `TransactionDetailsDialog.tsx` — read-only details with memo edit.
  - `CreditConfirmPurposeDialogs.tsx` and `DebitConfirmPurposeDialogs.tsx` — purpose-routing flows (single and bulk).
- Data: `mockKHRAccounts` in `src/lib/mockData/bankAccounts.mock.ts`; `mockBankTransactions` filtered by `currency === "KHR"`; `mockCreditConfirmations` and `mockDebitConfirmations` filtered by `currency === "KHR"`.

## Key Screens
**Account Inquiry — `/banking/khr/account-inquiry`**
- Filter: bank select (All Banks + unique banks from `mockKHRAccounts`).
- Table columns: select | Bank | Account No. | Account Type | Account Nickname | Balance (right) | Available Balance (right) | Last Update | Results (Complete / Error badge).
- Footer: `Total(KHR) · N account(s)` with totals formatted as `R{integer}`.
- Manual accounts cannot be selected (checkbox disabled with tooltip); Update button calls a mock sync.

**Transaction History — `/banking/khr/transaction-history`**
- Filters: date from/to, bank, account, type (deposit / withdrawal), search; supports deep-link via `?bank=...&accountNo=...` from Account Inquiry.
- Columns (configurable via ViewSetting): Date | Time | Bank | Account No. | Account Type | Account Nickname | Ref No. | Deposit | Withdrawal | Balance | Remarks | Memo.
- Add a manual transaction with `ManualTransactionDialog`; click a row to open `TransactionDetailsDialog`.

**Credit Confirmation — `/banking/khr/credit-confirmation`**
- Filters: date range, bank, account, status (All / Unconfirmed / Confirmed), advance-suspense-only toggle, unconfirmed-first sort, search.
- Columns: select | Date | Time | Account | From (counterparty) | Reference | Credit (R-prefixed) | Received | Purpose | Status.
- Purpose flow (single or bulk): `ConfirmPurposeFlow` / `BulkConfirmPurposeFlow` — picks purpose, optionally matches invoice (preview via `InvoiceDetailModal`), locks the row.

**Debit Confirmation — `/banking/khr/debit-confirmation`**
- Same layout, columns mirrored for outflows (To, Debit instead of Credit, From). Preview via `BillDetailModal`.

## Data Model / Fields
`BankAccount` (KHR rows in `mockKHRAccounts`):
- `id`, `bank`, `accountNo`, `accountType` (`Current (KHR)` / `Savings (KHR)`), `accountNickname`, `balance`, `availableBalance`, `currency: "KHR"`, `inputType` (`manual` | `api`), `lastUpdate`, `syncResult` (`Complete` | `Error` | `null`), `isActive`.

`BankTransaction` (KHR rows): `id`, `date` (dd-mm-yyyy), `time?`, `bank`, `accountNo`, `accountType`, `accountNickname`, `refNo?`, `deposit`, `withdrawal`, `balance`, `remarks`, `memo`, `currency: "KHR"`, `inputType`.

`CreditConfirmation` / `DebitConfirmation`: `id`, `bankTxnId?`, `date`, `time`, `accountNo`, `accountNickname`, `credit` or `debit`, `received`, `projectSite`, `remarks`, `purpose`, `description`, `from` or `to`, `reference`, `currency: "KHR"`, `status` (`Confirmed` / `Unconfirmed`), `settledInvoiceNo?`.

Amounts use the `R` prefix throughout (`sym = "R"` in the shared views, no thousand-decimal places for KHR).

## Integrations
- **Account Management:** the KHR account list is the read view of accounts marked active in `mockKHRAccounts` (Account Management is the editor).
- **Account Permission:** Switch toggles in `/banking/account-permission` decide which employees see each KHR account; this view honors that gate at the data layer (today the demo shows all).
- **Sales Invoices (A/R):** credit confirmations can link to an invoice via `settledInvoiceNo`; previewing opens `InvoiceDetailModal`.
- **Purchases Bills (A/P):** debit confirmations can link to a bill; preview via `BillDetailModal`.
- **Cash Advances:** advance-related purposes route through `CreditConfirmPurposeDialogs` / `DebitConfirmPurposeDialogs` and can settle/issue an advance transaction.
- **Cash Book:** confirmed transactions can be mirrored as Cash Book entries when the purpose is a cash settlement.
- **Cheque:** issued cheques that are Cleared eventually post to the linked KHR account's history.

## Notes / Open Items
- V1 reference: column order, KHR `R` prefix formatting, badge styles for `Complete`/`Error`, and the manual-account tooltip on Inquiry are direct V1 patterns.
- The `KHR (R)` currency tab label matches the cash-book wording (`KHR (R)`); no `₭` glyph anywhere.
- Real-time bank sync is a mock — the Update button just rewrites `lastUpdate` to `"0 days ago"` and `syncResult` to `Complete`.
- Manual rows cannot be selected for sync but can be edited via the manual transaction dialog.
- View column visibility persists under `wabooks-transaction-history-columns` (shared across USD and KHR pages, by design).
- Skeletons: bulk Excel upload, real bank-API connection, and per-account permission enforcement at the data layer are out of scope for V2 preview.
