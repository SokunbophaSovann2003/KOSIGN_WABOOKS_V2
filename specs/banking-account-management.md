# Banking — Account Management

## Purpose
Account Management is the administrator's master list of every banking account the business uses across all sub-features: current and savings accounts (USD and KHR), time deposits, and loans. From here an admin adds new accounts (Manual or Online), activates/deactivates them, reorders the display sequence, and deletes accounts that are no longer needed. It is the upstream source for what shows in the USD / KHR pages, in the permission grid, and in every account picker.

## Business Workflow
1. Admin opens Banking → Account Management.
2. The table aggregates four sources: USD bank accounts, KHR bank accounts, Time Deposits, and Loans.
3. Click **Add** to choose Online Account (placeholder dialog explaining backend is required) or Manual Account (opens `NewBankAccountModal`).
4. Inside the modal, pick `Account Type` (Current / Savings / Time Deposits / Loan), bank, account no., currency, nickname, opening balance, and other type-specific fields.
5. Each row has an Active switch (only meaningful for Current/Savings — TD/Loan are always active). Inactive rows render at 50% opacity and are filtered out of Account Inquiry.
6. Up/Down arrows reorder within the same account group + currency; cross-group moves are blocked with a toast.
7. Delete asks for confirmation; if the account has any credit or debit confirmations, deletion is blocked with the WBE6032 error dialog.

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/account-management/page.tsx` — aggregated table, Active switch, reorder arrows, delete guard, footer totals.
- Component: `src/components/banking/NewBankAccountModal.tsx` — universal account-creation modal used by Loan, Time Deposit, and Manual Account Add flows.
- Data sources (all from `src/lib/mockData/`):
  - `bankAccounts.mock.ts` — `mockUSDAccounts`, `mockKHRAccounts`, type `BankAccount`.
  - `timeDeposits.mock.ts` — `mockTimeDeposits`.
  - `loans.mock.ts` — `mockLoans`.
- Delete guard checks `mockCreditConfirmations` for any row whose `accountNo` matches `"{bank} {accountNo}"`; if found, the WBE6032 error dialog opens.
- Two informational dialogs:
  - "Online Account" — placeholder explaining the API integration is not in V2 preview.
  - "Error WBE6032" — block deletion when confirmations exist.

## Key Screens
**Route:** `/banking/account-management`
- Header: PageHeader "Account Management", subtitle "Activate, deactivate, reorder and add bank accounts", Add dropdown (Online Account / Manual Account).
- Table columns: Bank | Account No. (mono, emerald) | Account Type (emerald) | Account Category | Account Nickname (emerald) | Loan Limit (right) | Currency | Active (Switch, center) | Actions (Up / Down / Minus icons).
- Inactive rows render at opacity-50.
- Footer totals: `Total (KHR) · N account(s)` and `Total (USD) · N account(s)` — sums across all kinds.
- Delete dialog: confirmation via `useConfirmStore.show`.
- Online Account placeholder dialog and WBE6032 error dialog both render in-page.

**`NewBankAccountModal` form** (shared with Loan / Time Deposit Add):
- Account Type radio (or locked when invoked from Loan / Time Deposit).
- Bank Combobox, Account No., Nickname.
- Currency (USD / KHR).
- Type-specific fields: Loan adds Loan Title, Category (Lines of Credit / General), Commitment, Balance, Interest Rate; Time Deposit adds Deposit Title, Category (Fixed / Installment), Opening / Maturity, Subscription, Balance, Monthly Payment, Interest Rate.

## Data Model / Fields
The page aggregates into a local `AdminRow`:
- `id`, `bank`, `accountNo`, `accountType`, `accountCategory`
- `accountNickname`, `loanLimit` (only meaningful for Loan rows)
- `currency` (USD / KHR), `balance`
- `isActive` — only mutable for bank rows; TD/Loan are always true
- `source` — `"manual"` | `"api"` (from the underlying `BankAccount.inputType`; TD and Loan always `"manual"`)
- `kind` — `"bank"` | `"td"` | `"loan"`

Underlying `BankAccount`: `id`, `bank`, `accountNo`, `accountType` (e.g. `Current (USD)`, `Savings (KHR)`), `accountNickname`, `balance`, `availableBalance`, `currency`, `inputType`, `lastUpdate`, `syncResult`, `isActive`.

Currency formatting: USD `$` 2 decimals; KHR `R` integer (`fmt` helper inside the page).

## Integrations
- **Banking USD / KHR (Account Inquiry, Transaction History, Credit/Debit Confirmation):** these read from `mockUSDAccounts` / `mockKHRAccounts` filtered by `isActive`. Deactivating here removes the account from those views.
- **Account Permission:** the permission grid lists every row from Account Management (banks + TD + loans), so any addition propagates downstream.
- **Time Deposit page:** TD rows are editable both here (delete only) and from `/banking/time-deposit`. The shared seed array `mockTimeDeposits` is the single source.
- **Loan page:** same — both pages mutate `mockLoans`.
- **Cash Advances ledgers and Cheque:** the bank-account labels they display (e.g. `ABA 77777777`, `ACLEDA 002743826`) are expected to match an Account Management row.
- **Credit / Debit Confirmation:** the delete guard reads `mockCreditConfirmations`; an account that has been touched by a confirmation cannot be deleted until the confirmation is undone.

## Notes / Open Items
- V1 reference: the unified table mixing four account kinds, the WBE6032 error code wording, and the Online vs Manual Add split are direct V1 patterns.
- Active toggle is intentionally bank-only; TD/Loan are managed via their own delete flow on their dedicated pages.
- Reorder works only inside the same `(kind, currency)` group — cross-group moves toast a friendly error.
- Online Account requires a real backend connector; the V2 dialog explicitly says so.
- Delete only checks Credit Confirmations against the account label; Debit Confirmations and Bank Transactions are not yet part of the guard (gap to close).
- The footer totals are simple sums and include TD and Loan balances — for a true "cash on hand" totals you would need to filter.
- Skeletons: bank-API connection, online account onboarding, audit trail of activation/deactivation.
