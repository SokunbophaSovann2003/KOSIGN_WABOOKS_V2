# Bill

## Purpose
The Bill module captures vendor invoices (accounts payable) so the business can track what it owes, when it is due, and how it was settled. It supports multi-currency (USD/KHR with exchange rate), VAT, line items linked to the Item catalog, and partial payment via cash, cheque, or bank transfer. Bills feed the approval workflow, banking reconciliation, and downstream KHR-converted accounting reports.

## Business Workflow
1. Enter a Bill (manually via "New Bill", by copying an existing one, by Bulk Upload via xlsx/csv/pdf, or by converting an approved Purchase Order).
2. Bill is created in status `Open` with optional payment terms (NET15/NET30/etc.) and a computed due date.
3. (Optional) Select one or many Bills and "Request Approval" — the Approval Drawer is launched in `Expense approval` mode with documentTypeOverride = `Bill Approval`. Each kept bill is stamped with `approvalRef` (rows without an approvalRef are highlighted amber on the list).
4. Record payment(s) via the "Debit Confirmation" dropdown in the detail modal — Cash, Cheque, or Transfer. Cheque payments auto-create an entry in `mockCheques` (Type=Debit); Transfer payments link to one or more bank withdrawal txns.
5. `paidAmount` accumulates per payment; status transitions to `Paid` when fully settled. Payments can be cancelled via the Cancel Payment dialog (paidAmount is rolled back).
6. A daily check on page mount auto-transitions any `Open` bill past its due date to `Overdue`.
7. KHR equivalent (`totalKHR`) is recorded at the bill's exchange rate for KHR-side reporting and totals.

## What's Implemented (V2)
- List page at `/purchases/bill` with four KPI cards (All / Open / Overdue / Paid), each showing count, USD subtotal and KHR subtotal.
- Date range filter (`AdvancedDateRangePicker`), full-text search across name + bill number, status filter via KPI click.
- DataTable with persisted sorting, persisted page/pageSize, persisted KPI filter, and 18 toggleable columns via `ViewSetting`.
- Row actions: open detail modal on click; per-row dropdown (Edit, Copy, Delete) and Memo button with badge count.
- Bulk action bar with Copy, Download (Excel), and Request Approval.
- `NewBillModal` — full bill form (header + line items + attachments + payment terms).
- `BillDetailModal` — full read view with line items, Debit Confirmation dropdown (Cash / Cheque / Transfer), payments list with cancel, print iframe template, preview-only mode, and Edit/Delete actions.
- `BillPreview` — print/email-ready bill rendering used inside print iframe and the Send Email dialog.
- Excel export (`exportBillsToExcel`) honouring the active date range as the report period, and print-to-PDF (`printTable`).
- Bulk upload modal accepting `.xlsx`, `.csv`, `.pdf` (currently a UI skeleton — file is acknowledged with a toast, not parsed).
- Dashboard panel (slide-over) with stats and a 6-month amount-by-month bar chart.
- Convert-from-PO entry point — when arriving with `wabooks_convert_to_bill` in sessionStorage, the New Bill modal auto-opens in copy mode pre-populated from the PO.
- Auto Open→Overdue transition on page mount, persisted via `saveBills()`.
- MemoPanel integration per bill (sticky-note icon with count badge).
- Auto-translated columns via `useTranslation` (English + Khmer).

## Key Screens
- `src/app/(dashboard)/purchases/bill/page.tsx` — `/purchases/bill`. List view: PageHeader + 4 KPI cards + toolbar (date range, search, Dashboard, View, Excel, Print, Upload, New) + bulk action bar + DataTable + currency totals strip + pagination.
- `NewBillModal` — Dialog (maximizable). Header fields, payment terms with auto due-date calc, line item editor, attachments. Save in `create` / `edit` / `copy` modes.
- `BillDetailModal` — Dialog (maximizable). Header summary with status badge + outstanding amount, Debit Confirmation dropdown, line item table, payments list, attachments, footer with Edit/Delete/Print/Send.
- `/purchases` redirects to `/purchases/bill`.

## Data Model / Fields
Source: `src/types/bill.types.ts` and `src/lib/mockData/bills.mock.ts`.

Header
- `id`, `billNo` (e.g. `BL-20260401002`), `date` (dd-MM-yyyy)
- `name`, `contactId` (link to Contacts), `taxId`, `representative`
- `currency` (`USD` | `KHR`), `exchangeRate`
- `issuerInfo` (multi-line vendor block)
- `paymentTerms` (e.g. `NET15`, `NET30`, custom), `issueDate`, `dueDate`
- `purposeAccount` (debit purpose from `purposeAccountStore`), `projectSite`
- `description`, `notes`
- `status` (`Open` | `Paid` | `Overdue` | `Pending`)
- `user`, `approvalRef`
- `lastModifiedDate`, `lastModifiedBy`
- `paidAmount` (cumulative)

Line items (`BillItem`)
- `id`, `item`, `specification`, `quantity`, `uom`, `unitPrice`, `amount`
- `taxation` (e.g. `VAT 0%`, `VAT 10%`), `taxAmount`, `remarks`

Totals
- `subtotal`, `tax`, `total`, `totalKHR`, `vat`

Payments (`BillPayment[]`, optional)
- `id`, `method` (`Cash` | `Cheque` | `Transfer`), `date`, `amount`
- `reference`, `bank`
- `bankTxnIds[]` (Transfer — links to Banking withdrawals)
- `chequeId` (Cheque — links to `mockCheques` entry, Type=Debit)

Attachments — handled via `AttachmentField` in the modal (file list; not yet persisted on the Bill type).

## Integrations
- PO → Bill: `handleConvertToBill` in the PO list page writes the seeded draft to `sessionStorage["wabooks_convert_to_bill"]` and routes to `/purchases/bill`, which opens NewBillModal in copy mode.
- Bill → Banking: Transfer payments hold `bankTxnIds[]` linking to bank withdrawal transactions (selected via `SearchBankTxnByDateModal`).
- Bill → Cheques: Cheque payments auto-create a `Cheque` record (Type=Debit) in `mockCheques` and reference it via `chequeId`.
- Bill → Approvals: bulk Request Approval seeds the Approval Drawer with `documentTypeOverride: "Bill Approval"` and stamps surviving bills with the approval `documentNo`.
- Bill → Expenses: shares the `ApprovalDrawer` component and `Approval` model with the Expenses module (Expense approval request type).
- Vendor link: header uses `ContactCombobox` and stores `contactId` referencing Contacts.
- Item catalog: line items use `ItemCombobox` from the Items catalog.
- Purpose/Account: `purposeAccount` is populated from `useActivePurposesByDirection("debit")`.
- Project/Site: `projectSite` references `mockProjects`.
- Memos: keyed by `bill-{id}` via `useMemoStore`.

## Notes / Open Items
- V1 patterns applied: KPI cards row, AdvancedDateRangePicker, persisted filters/sorting/view columns, currency totals footer, BulkActionBar, sticky select/document-no/actions columns, amber row highlight when no approval reference, KHR symbol `R` (never ₭).
- Auto Open→Overdue is computed client-side on mount; in production this should be a server-side scheduled job.
- Bulk Upload modal is a skeleton — accepts files and toasts success but does not actually parse xlsx/csv/pdf into bills.
- Attachments are wired through `AttachmentField` in the modal but not yet persisted on the `Bill` type.
- `vat` is stored separately from `tax` on the Bill type; both currently mirror the line-item tax sum.
- `representative` is captured but not surfaced on the list view.
- Detail modal hosts the Debit Confirmation flow directly; there is no separate "Record Payment" page.
- Mock data is persisted to localStorage via `saveBills()` — no backend yet.
