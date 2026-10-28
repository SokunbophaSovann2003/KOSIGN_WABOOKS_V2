# Loan

## Purpose
The Loan sub-feature tracks bank-issued loan accounts the business holds — both Lines of Credit (revolving facilities) and General term loans. Cambodian SMBs typically carry a working-capital line plus one or more amortising loans for equipment or property, and they need a single screen showing commitment, outstanding balance, maturity date, and interest rate per loan.

## Business Workflow
1. Owner or accountant opens Banking → Loan to see all loan accounts side by side.
2. New loan is added via the Add button, which opens the shared `NewBankAccountModal` pre-set to `Account Type = Loan`.
3. Each loan row is clickable; the detail modal opens in view mode showing all fields.
4. Switching to Edit allows updating bank, account no., title, category, opening/maturity dates, currency, commitment, balance, interest rate, and nickname.
5. Delete removes the loan from the list after confirmation.
6. Loan Repayment debits from Banking USD/KHR Debit Confirmation can target a loan; Loan Borrowing credits can post against it (linkage at the Confirmation layer).
7. Totals at the bottom roll up commitment and balance per currency.

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/loan/page.tsx` — table, footer totals, pagination, detail modal with view/edit/delete.
- Seed data: `src/lib/mockData/loans.mock.ts` (`mockLoans`, type `Loan`).
- Add flow: reuses `src/components/banking/NewBankAccountModal.tsx` with `initialType="Loan"`.
- Excel export: `exportLoansToExcel` in `src/lib/export-excel.ts`.
- Sort: column-header sort on bank, accountNo, accountNickname, loanTitle, currency, loanCommitment, loanBalance, maturityDate (uses `parseDDMMYYYYMs` for date sort).

## Key Screens
**Route:** `/banking/loan`
- Header: PageHeader "Loan", Excel / Print / Add buttons.
- Table columns (all sortable): Bank | Account No. (mono, emerald) | Account Nickname | Loan Title | Currency | Loan Commitment (right) | Loan Balance (right, bold) | Maturity Date.
- Footer totals: per-currency `Total(KHR) · N account(s)` and `Total(USD) · N account(s)` showing commitment and balance subtotals.
- Pagination: page-size select + first/prev/next/last buttons.

**Detail / Edit modal**
- Opens on row click; "Loan Details" header in view mode, "Edit Loan" in edit mode.
- Fields:
  - Account Type — locked to "Loan"
  - Bank — Select from union of `mockUSDAccounts` and `mockKHRAccounts` banks
  - Account No.
  - Loan Title
  - Account Category — radio: `Lines of Credit` / `General`
  - Opening / Maturity Date — two date pickers separated by `~`, stored as dd-mm-yyyy
  - Currency — radio: KHR / USD
  - Loan Commitment (number)
  - Loan Balance (number)
  - Interest Rate (number, `%` suffix)
  - Account Nickname
- Footer: Cancel + Save in edit mode; Delete (red) + Edit (blue #0069B9) in view mode.

## Data Model / Fields
`Loan` (see `src/lib/mockData/loans.mock.ts`):
- `id`
- `bank`
- `accountNo` — bank-issued loan account number
- `accountNickname`
- `loanTitle` — descriptive label
- `accountCategory` — `"Lines of Credit"` | `"General"`
- `openingDate`, `maturityDate` (dd-mm-yyyy strings)
- `currency` — `"USD"` (`$` prefix, 2 decimals) | `"KHR"` (`R` prefix, integer)
- `loanCommitment` — original facility limit
- `loanBalance` — current outstanding
- `interestRate` — annual rate, percent

Formatting helper: `fmt(currency, v)` produces `$1,234.56` or `R1,234`.

## Integrations
- **Account Management:** loans are surfaced in `/banking/account-management` (with kind `loan`) and can be deleted from there too. The `loanCommitment` is shown as the Loan Limit column.
- **Account Permission:** each loan account appears in the permission grid alongside bank accounts and time deposits.
- **Banking USD / KHR — Debit Confirmation:** the purpose `Loan Repayment` ties an outgoing bank transaction to a loan account.
- **Banking USD / KHR — Credit Confirmation:** the purpose `Loan Borrowing` ties an incoming bank transaction to a loan account (when the bank disburses).
- **Reports:** loan balances feed liability / debt reports.

## Notes / Open Items
- V1 reference: column layout, the per-currency footer totals row, and the shared "Add" flow via `NewBankAccountModal` mirror V1 1:1.
- KHR amounts use the `R` prefix; USD uses `$` with 2 decimals.
- No amortisation schedule, payment history, or interest accrual is computed — the loan record is a static snapshot of commitment / balance / rate.
- Print button is a stub (no `onClick` handler wired).
- The `NewBankAccountModal` is shared with Time Deposit and bank account creation — pre-setting `initialType="Loan"` locks the type radio.
- Skeletons: payment schedule, automated interest accrual, and per-installment tracking are not in scope for V2.
