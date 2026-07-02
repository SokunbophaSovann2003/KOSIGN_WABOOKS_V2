# Cheque

## Purpose
The Cheque sub-feature is the manual register of cheques issued and received by the business. Cambodian SMBs still settle a large share of B2B payables and receivables with paper cheques, and they need to track the cheque number, issuing bank, status (Issued / Cleared / Cancelled), purpose, and supporting proof for each one. Cheques tie into A/R, A/P, and bank reconciliation so a Cleared cheque settles the linked invoice or bill.

## Business Workflow
1. Bookkeeper opens the Cheque register and filters by date range, type (Credit / Debit), or currency (USD / KHR).
2. New cheque is added manually with a counterparty (selected from Contacts or typed manually), currency, amount, issuing bank, cheque number, purpose/account, status, and optional proof file name.
3. While the cheque is Issued it sits as a pending settlement candidate.
4. When the bank clears the cheque, the bookkeeper opens the row and switches status to Cleared — this triggers settlement of the linked invoice/bill payment reference (`Cheque {chequeNo}`).
5. If reissued or voided, status is set to Cancelled.
6. Period totals print or export to Excel; rows can be bulk-deleted.
7. Footer totals show per-currency Credit and Debit subtotals across the filtered set.

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/cheque/page.tsx` — list, filters, add/edit modal, bulk delete, footer totals, pagination.
- Seed data: `src/lib/mockData/cheques.mock.ts` (`mockCheques`, `saveCheques`, type `Cheque`, `ChequeStatus`).
- Cashflow link: `unsettleByPaymentReference` in `src/lib/utils/cashFlowMatcher.ts` is called when a cheque is changed from Cleared back to Issued/Cancelled, releasing the previously-settled invoice/bill.
- Excel export via `exportChequesToExcel` in `src/lib/export-excel.ts`.
- Filters persist via `usePersistedState` (`wabooks_cheque_filter_date_from`, `..._date_to`).
- Name picker has a toggle between Contacts (Combobox from `mockContacts`) and Manual (free-text Input).
- Bank list is derived from `mockUSDAccounts` + `mockKHRAccounts`.
- Purpose options (hardcoded): `A/R Received`, `A/P Paid`, `Simplified Receipt Paid`, `Loan Repayment`, `Bank Fee`, `Other`.

## Key Screens
**Route:** `/banking/cheque`
- **Header:** PageHeader "Cheque", Excel / Print / Add buttons.
- **Filter row:** AdvancedDateRangePicker, Type select (All / Credit / Debit), Currency radio group (All / KHR / USD), search input on the right (searches name, chequeNo, issuedBank, purposeAccount).
- **BulkActionBar** for multi-select delete.
- **Table columns:** select | Date | Type | Name | Currency | Amount (right-aligned, green for Credit) | Issued Bank | Cheque No. (mono) | Purpose/Account | Status | Description | Proof (paperclip icon). All columns are sortable.
- **Footer totals:** per-currency line showing transaction count and Credit / Debit subtotals (e.g. `Total (KHR) · 3 transaction(s) · Credit R1,000 Debit R12,000`).
- **Pagination:** page-size select (10 / 15 / 25 / 50), first/prev/next/last buttons.
- **Add / Edit modal:** "New Cheque (Manual)" or "Cheque Details". Form fields:
  - Type (Credit / Debit radio)
  - Date (date input, dd-mm-yyyy storage)
  - Name (Contact combobox or Manual input — toggle pill, blue for Contacts, teal for Manual)
  - Currency (KHR / USD)
  - Amount (number with step 0.01)
  - Issuing Bank (Select from unique banks)
  - Cheque No.
  - Purpose (Select from 6 options)
  - Description
  - Status (Issued / Cleared / Cancelled)
  - Proof (filename, mock attach via `prompt`).
- Footer: Delete (red) on edit; Save (blue #0069B9) submits validation (chequeNo, name, amount > 0).

## Data Model / Fields
`Cheque` (see `src/lib/mockData/cheques.mock.ts`):
- `id`, `date` (dd-mm-yyyy)
- `type` — `"Credit"` (incoming from customer) | `"Debit"` (outgoing to vendor)
- `name` — counterparty (Contact display name or manual string)
- `currency` — `"USD"` (`$` prefix) | `"KHR"` (`R` prefix)
- `amount`
- `issuedBank` — bank that issued the cheque book
- `chequeNo` — printed cheque number (free text, may contain leading zeros)
- `purposeAccount` — one of 6 purposes
- `status` — `"Issued"` | `"Cleared"` | `"Cancelled"`
- `description`
- `proof` — file name (mock)

KHR amounts always format as `R{integer}`; USD as `${amount.toFixed(2)}`.

## Integrations
- **Contacts:** name field is a Combobox over `mockContacts` display names; falls back to manual entry.
- **Banking accounts (Account Management):** issuing bank list is derived from the unique banks across `mockUSDAccounts` and `mockKHRAccounts`.
- **Sales Invoices / Purchases Bills (A/R, A/P):** a Cleared cheque settles invoice/bill payments tagged with the payment reference `Cheque {chequeNo}`. Reverting status from Cleared calls `unsettleByPaymentReference` to release that settlement.
- **Cash Book / Bank Transactions:** debit cheques eventually post as withdrawals against the issuing bank account once cleared (this side is partly manual — V2 mirrors V1 manual workflow).
- **Reports:** outstanding (Issued) cheques feed cheque-register reports.

## Notes / Open Items
- V1 reference: column order, footer totals, status traffic-light wording, and the Contacts/Manual pill toggle on the Name field are direct V1 patterns.
- Date storage is the dd-mm-yyyy string format used elsewhere in V2 (`parseDDMMYYYYMs` helper).
- KHR amounts use the `R` prefix throughout (`₭` is never used).
- Proof file upload is a placeholder — the modal asks via `prompt()` and stores a filename only.
- Print button is a stub (`<Printer />` icon only, no `onClick` wired).
- Status workflow is honor-system: there is no bank-side clearance feed; the user manually marks Cleared.
- Bulk delete is hard-delete (no soft-delete or audit trail).
- The Cheque register is independent of `Bank Transactions` — a Cleared cheque does not auto-create a bank transaction row in `TransactionHistoryView`.
