# Time Deposit

## Purpose
Time Deposit tracks the business's term-deposit accounts — both Fixed Deposits (lump sum locked for a term) and Installment Deposits (recurring monthly contributions). Cambodian SMBs commonly park surplus cash in 6- to 24-month fixed deposits to earn interest, so the app keeps a single screen showing each deposit's bank, subscription amount, balance, maturity date, and rate.

## Business Workflow
1. Owner opens Banking → Time Deposit to view all term deposits.
2. **Add** opens the shared `NewBankAccountModal` pre-set to `Account Type = Time Deposits` to create a new entry.
3. Click any row to open the detail modal in view mode; switch to Edit to update any field.
4. Delete removes the deposit after confirmation.
5. Per-currency totals at the bottom roll up Subscription, Installment, and Balance across the filtered list.

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/time-deposit/page.tsx` — search + currency filter, table, footer totals, view/edit/delete modal.
- Add flow: reuses `src/components/banking/NewBankAccountModal.tsx` with `initialType="Time Deposits"`.
- Seed data: `src/lib/mockData/timeDeposits.mock.ts` (`mockTimeDeposits`, type `TimeDeposit`).
- Excel: `exportTimeDepositsToExcel`; print: `printTimeDeposits` in `src/lib/print-table.ts`.
- Bank list inside the edit modal uses a hardcoded `BANK_OPTIONS` array of 18 Cambodian banks (ABA, ACLEDA, Canadia, Sacombank, PPCB, Sathapana, FTBC, Maybank, ANZ Royal, Wing, Prince, Chip Mong, CPBank, SBI LY HOUR, Bred, Booyoung Khmer, Amret, Hattha).

## Key Screens
**Route:** `/banking/time-deposit`
- Header: PageHeader "Time Deposit", subtitle "Manage fixed and installment deposits".
- Filter row: search input (filters across bank, accountNo, accountNickname, depositTitle), Currency select (All / USD / KHR), Excel, Print, Add.
- Table columns: Bank | Account No. (mono) | Account Nickname | Deposit Title | Maturity Date | Currency | Subscription (right) | Installment (right) | Balance (right, bold).
- Footer per-currency totals: `Total(KHR) · N account(s)` and `Total(USD) · N account(s)` with subscription, installment, and balance subtotals on a 4-column grid.

**Detail / Edit modal**
- View mode: read-only key/value list with all fields, plus Delete + Edit buttons.
- Edit mode fields:
  - Account Type — locked to "Time Deposits"
  - Bank — searchable Combobox (`Command` + `Popover`); accepts free typing for new banks.
  - Account No.
  - Deposit Title
  - Account Category — radio: `Fixed Deposit` / `Installment Deposit`
  - Opening Date / Maturity Date (two side-by-side text inputs, dd-mm-yyyy)
  - Currency — radio: KHR / USD
  - Subscription Amount, Balance (required)
  - Monthly Payment, Interest Rate (`%`)
  - Account Nickname

## Data Model / Fields
`TimeDeposit` (see `src/lib/mockData/timeDeposits.mock.ts`):
- `id`
- `bank`, `accountNo`, `accountNickname`, `depositTitle`
- `accountCategory` — `"Fixed Deposit"` | `"Installment Deposit"`
- `openingDate`, `maturityDate` (dd-mm-yyyy strings)
- `currency` — `"USD"` (`$` prefix, 2 decimals) | `"KHR"` (`R` prefix, integer)
- `subscriptionAmount` — opening subscription
- `installmentAmount` — recurring contribution (for installment deposits)
- `balance` — current value
- `monthlyPayment` — scheduled monthly amount
- `interestRate` — annual rate, percent

## Integrations
- **Account Management:** time deposits appear in `/banking/account-management` with kind `td` and can be deleted from there as well.
- **Account Permission:** each time deposit appears in the permission grid alongside bank accounts and loans.
- **Banking USD / KHR — Credit Confirmation:** the purpose `Interest Earnings` ties an incoming interest credit to a time deposit (manual today).
- **Banking USD / KHR — Debit Confirmation:** new-deposit funding posts as a Debit Confirmation with purpose `Transfer between My Accounts` (manual link).
- **Reports:** time-deposit balances feed asset / treasury reports.

## Notes / Open Items
- V1 reference: column order, currency footer totals, and the shared Add modal mirror V1 1:1.
- KHR amounts use the `R` prefix; USD uses `$` with 2 decimals.
- No interest accrual or maturity-date alerts are computed — the record is a static snapshot.
- Opening / maturity dates in the edit modal are plain text inputs (no date picker) — leftover light-touch field.
- Bank list in the modal is hardcoded; in V1 it draws from the bank master.
- Skeletons: auto-renewal logic, maturity reminders, and interest forecast.
