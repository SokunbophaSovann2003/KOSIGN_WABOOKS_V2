# Cash Book

## Purpose
The Cash Book is the central petty-cash ledger for a Cambodian SMB. It records every physical-cash inflow (credit) and outflow (debit) the business handles outside of bank accounts, keeps a running balance per currency, and serves as the bridge between cash-only operations (small expenses, market purchases, daily collections) and the formal Sales, Expense, and Reports modules. It is the most heavily-used Banking sub-feature in V1 and is rebuilt as a 1:1 clone in V2.

## Business Workflow
1. Bookkeeper opens the Cash Book and picks the active currency tab (USD or KHR).
2. Optional opening-balance row pins to the top of the period.
3. New entries are added as Credit (Cash In) or Debit (Cash Out) from the dropdown; each line carries a date, reference number, description, contact (counterparty), purpose/account, debit or credit amount, and author.
4. The running balance recalculates after every save; the closing-balance row pins to the bottom.
5. Entries can be attached to an Expense/Bill or Simplified Receipt (links via `attachedExpense`), or to a Cash Advance ledger transaction (links via `linkedAdvanceLedgerId`/`linkedAdvanceTxId`).
6. Bookkeeper filters by date range, author, or KPI bucket (Total / Debit / Credit) and reconciles totals at month end.
7. Period totals export to Excel or print; selected rows can be bulk-deleted (system rows and source-linked rows are protected).

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/cash-book/page.tsx` — full ledger with KPI dashboard, currency tabs, filters, table, footer, dialogs.
- Redirect: `src/app/(dashboard)/banking/cash-book/purpose-setting/page.tsx` redirects to `/settings/purpose-account` (V1 moved Purpose/Account Setting to Settings → Preferences).
- Components in `src/components/cash-book/`:
  - `CashBookTable.tsx` — TanStack column definitions (date, reference, description, purpose/account, debit, credit, balance, author, lastModified, actions).
  - `CashBookEntryDialog.tsx` — create/edit form for one entry (credit or debit, with contact picker and purpose/account).
  - `CashBookDetailDialog.tsx` — read-only detail view with Edit/Delete actions.
  - `AttachExpenseDialog.tsx` — link an entry to an existing receipt or bill.
- Store: `src/stores/cashBookStore.ts` (Zustand) holds entries; persists to localStorage.
- Helpers: `src/lib/utils/cashFlowLink.ts` (`applyCashBookContactBalance`, `applyExpenseAttachmentStatus`) keep contact balances and expense-attachment status in sync when entries are added/removed/edited.
- Export: `exportCashBookToExcel` in `src/lib/export-excel.ts`; print via `printTable("Cash Book", ...)`.
- View Settings: column visibility persisted under `wabooks_cashbook_view_setting`.
- Author filter popover, date-range filter (persisted to `wabooks_cashbook_filter_date_*`), and a Dashboard hide/show toggle.

## Key Screens
**Route:** `/banking/cash-book`
- **PageHeader** with i18n title/subtitle (`cashBook.title`, `cashBook.subtitle`).
- **Dashboard row (toggle-able):** three KpiCards — Total Transactions, Total Debit (danger), Total Credits (success). Each shows KHR (R prefix) and USD ($) totals plus a count. Clicking a card filters the table (`all` / `debit` / `credit`).
- **Filter row:** currency tab (USD / KHR), author multi-select popover, AdvancedDateRangePicker, ViewSetting, Excel/Print buttons, and an Add Entry split-button (Credit / Debit).
- **Table columns:** select | Date | Reference | Description | Purpose/Account | Debit | Credit | Balance | Author | Last modified | Actions. Opening- and closing-balance rows are pinned at the top/bottom.
- **BulkActionBar** appears when rows are selected — delete is blocked for source-linked or system rows.
- **SummaryFooter** at the bottom shows total transactions and net (credit minus debit) for the active currency.

## Data Model / Fields
`CashBookEntry` (see `src/types/cashBook.types.ts`):
- `id`, `date` (ISO string), `referenceNo`, `description`
- `contactName`, `contactId` — counterparty link to Contacts
- `purposeAccount` — Purpose/Account chart (configured in Settings → Preferences)
- `entryType` — `credit` | `debit` | `opening_balance` | `closing_balance`
- `debit`, `credit`, `balance` — numeric; balance is the running balance for the active currency
- `currency` — `"USD"` (formatted with `$`) or `"KHR"` (formatted with `R` prefix via `formatKHR`)
- `author`, `createdAt`, `lastModifiedAt`, `lastModifiedBy`
- `attachments` — file references (mock)
- `attachedExpense` — `{ kind: "receipt" | "bill"; id; documentNo }` for Sales/Purchases link
- `linkedAdvanceLedgerId` + `linkedAdvanceTxId` — link to a Cash Advance transaction
- `sourceRef`, `sourceLabel` — when the entry was created by another module (e.g. a sales receipt) the entry is read-only here

## Integrations
- **Contacts:** entries with a `contactId` adjust the contact's running balance through `applyCashBookContactBalance`; reversing on edit/delete.
- **Expenses (Bills) and Simplified Receipts:** `AttachExpenseDialog` links a cash entry to an existing document; `applyExpenseAttachmentStatus` updates the document's settled/attached status.
- **Cash Advances:** when a settlement or transaction on a cash-advance ledger creates a cash movement, it writes a linked Cash Book entry; deleting the cash-book row also removes the linked advance transaction via `useCashAdvancesStore.deleteTransaction`.
- **Sales Invoices / Bills:** cash entries created from a Sales Receipt or Bill carry a `sourceRef` and are read-only here — the master document drives them.
- **Reports:** all entries feed the Cash Book report and Profit/Loss views (when implemented).
- **Settings → Purpose/Account:** the `purposeAccount` dropdown is driven by the master list at Settings → Preferences.

## Notes / Open Items
- V1 reference: `specs/v1-reference/` contains the original Cash Book screens that this page mirrors 1:1 (column order, KPI layout, dashboard toggle, footer net-balance, author dropdown).
- KHR numbers display with the `R` prefix (`formatKHR`); USD uses `$` (`formatUSD`). The `₭` glyph is never used.
- Author filter persists across reloads via `usePersistedState` keys.
- Bulk delete blocks rows where `sourceRef` is set or `entryType` is `opening_balance`/`closing_balance`.
- Purpose-setting sub-page is a redirect only — the actual editor lives at Settings → Preferences (V1 parity).
- Skeletons / placeholders: attachments are filename-only (no upload pipeline yet); print uses the generic `printTable` helper.
