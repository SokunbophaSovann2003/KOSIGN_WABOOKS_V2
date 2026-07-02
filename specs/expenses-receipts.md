# Expenses - Receipts

## Purpose
The Receipts screen is the day-to-day capture point for paid expenses that already happened - cash receipts, supplier invoices paid on the spot, employee reimbursements, fee charges. Each receipt records who was paid, how much (USD or KHR), what it was for, and (optionally) a scan/photo of the proof. Receipts start as "Not Yet Approved" (yellow row) and flip to "Approved" once a linked Approval is Completed; only Approved receipts are considered final for reporting.

## Business Workflow
1. User captures the receipt: clicks New, or Upload (bulk via .xlsx/.csv/.pdf), or Copy from an existing receipt.
2. Categorize during entry: pick Contact (from contacts list or Manual name), Type of Supplier (Taxable / Non-Taxable / Overseas), Tax ID, Currency, Amount, Withholding Tax, and under the "+ Details" reveal: Purpose/Account, Description, Project/Site, Payment Method, Proof attachment.
3. Save - receipt is created with `status = "Not Yet Approved"`, row renders amber, no `approvalRef`.
4. Match to expense / submit for approval: user selects one or more "Not Yet Approved" receipts and clicks Request Approval. This opens `ApprovalDrawer` with source-locked line items (amount/currency/contact fixed, user picks Purpose/Account + description). On save, an Approval is created and each receipt is stamped with `approvalRef = approval.documentNo`.
5. Approver Completes the Approval (see Approvals spec). Receipts referenced by that approval roll up to `status = "Approved"` (green badge) and the amber row tint is dropped.
6. Archive: receipts persist in the list; can be filtered by date range, exported to Excel, or printed. Delete is available from the detail modal. If the parent Approval is deleted, the receipt's `approvalRef` is rolled back to empty and it returns to "Not Yet Approved".

## What's Implemented (V2)
- Route `/expenses/receipts` (`src/app/(dashboard)/expenses/receipts/page.tsx`). Default landing tab for `/expenses` (via redirect).
- `NewReceiptModal` (`src/components/expenses/NewReceiptModal.tsx`) - create / edit / copy modes, contact picker vs. manual name toggle, collapsible "+ Details" section, attachment field, USD/KHR radio with auto KHR conversion at rate 4026.
- `ReceiptDetailModal` (`src/components/expenses/ReceiptDetailModal.tsx`) - read-only field list, Delete + Edit footer (hidden in `previewOnly` mode used by the Approval drawer's source link-through).
- KPI cards: All Receipts, Not Yet Approved (warning), Approved (success) with count + KHR + USD totals.
- Data table with view-settings, sticky select + Receipt No., sortable Receipt No. / Name, status badge, amber row tint for not-yet-approved (`getRowClassName`).
- Date range filter, search across receiptNo / name / purposeAccount / description.
- BulkActionBar with Request Approval (only enabled when all selected rows have no `approvalRef`), Copy, Download (Excel of selection).
- Excel export of filtered set, Print via `printTable`, Bulk Upload modal (`.xlsx`, `.csv`, `.pdf` accepted).
- Memo panel per row, dashboard quick-info toast (totals snapshot).
- Persisted filters (search, page, pageSize, kpi, date range, sorting) via `usePersistedState`.

## Key Screens
- `/expenses/receipts` - list view. Layout: PageHeader -> 3 KPI cards -> date range + actions row (search, Dashboard quick-info, view-setting, Excel, Print, Upload, New) -> BulkActionBar -> DataTable (amber row when `!approvalRef`) -> totals footer (KHR + USD) -> PaginationBar.
- `NewReceiptModal` - dialog. Sections: Receipt No. (auto via `generateReceiptNo`), Date, Contacts (combobox or manual), Type of Supplier, Tax ID, Currency (radio), Amount, Withholding Tax, "+ Details" reveal (Purpose/Account, Description, Project/Site, Payment method, Proof).
- `ReceiptDetailModal` - dialog showing all fields including ExchangeRateTag, Amount(KHR) conversion, Proof link; Delete (red) + Edit footer actions unless `previewOnly`.

## Data Model / Fields
`Receipt` (`src/types/receipt.types.ts`):
- `id`, `receiptNo` (e.g. `RC-YYMMDD-NNN` via `generateReceiptNo`), `date` (dd-mm-yyyy), `createdAt` (ISO).
- `name`, `contactId` (empty when entered manually).
- `typeOfSupplier`: `taxable_person | non_taxable | overseas_company`.
- `taxId` (e.g. `E/K/L000-000000000`).
- `currency`: `USD | KHR`, `exchangeRate` (fixed 4026 in V2), `amount`, `amountKHR` (auto = amount when KHR, else amount * 4026).
- `withholdingTax` (None / WHT 15% / WHT 6% / WHT 4%), `taxAmount` (carried from edit target; not computed on create).
- `purposeAccount` (from active debit purposes, store: `purposeAccountStore`), `description`, `projectSite` (from `mockProjects` Active), `paymentMethod` (None, Cash, Bank Transfer, Cash (Advances), Cheque, Wing, ABA Pay).
- `proof` (filename of the attached image/PDF).
- `status`: `"Approved" | "Not Yet Approved"`.
- `requestedBy` (current authed user), `approvedBy` (set on parent Approval completion).
- `approvalRef?` - documentNo of the linked Approval; empty -> row shows amber and qualifies for Request Approval.

## Integrations
- Receipts -> Approvals (Expenses): bulk Request Approval creates an Approval with `requestType = "Expense approval"`, `documentTypeOverride = "Expense Approval"`, source-locked line items prefixed `receipt-{id}`. Receipts get `approvalRef` set on save.
- Receipts -> Cash-Book / Banking: `paymentMethod` declares the cash-out channel - Cash, Bank Transfer, Cheque, Wing, ABA Pay all eventually post to Cash-Book / Banking once the receipt is Approved. The `Cash (Advances)` method links to the Cash Advances ledger instead of a bank/cash account.
- Receipts -> Bills: same `ApprovalDrawer.sourceLineItems` mechanism Bills use; both are surfaced as locked line items inside one Approval document when grouped.
- Receipts -> Reports: Approved receipts feed expense / VAT / withholding reports via `purposeAccount`, `taxAmount`, `withholdingTax`, `amountKHR` (KHR base is the canonical reporting currency).
- Contacts: `ContactCombobox` populates supplier info; `taxId`, `typeOfSupplier`, `currency` autofill from the contact record.
- Settings: `purposeAccountStore` (debit purposes), `mockProjects` (active project list), `authStore` (current user as requestedBy).
- Approval drawer source link-through: clicking the RC-XXXX label inside the drawer opens `ReceiptDetailModal` in `previewOnly` mode.

## Notes / Open Items
- V1 parity: collapsible "+ Details" section (collapsed on create, auto-expanded on edit when any detail field has a value), USD/KHR radio + automatic KHR conversion, Type of Supplier classification driving WHT rate selection, manual vs. Contacts name toggle.
- KHR uses the "R" prefix (never the kip glyph) per project convention - confirmed in column cell rendering and detail modal.
- Amber row tint (`bg-amber-50/60`) for receipts without `approvalRef` is the V1 "yellow / not yet requested" visual cue.
- Receipt No. is regenerated on create / copy but preserved on edit.
- Skeleton/mock: persistence is `localStorage` via `saveReceipts()`. Exchange rate is hard-coded to 4026 - no FX rate lookup. `taxAmount` is not auto-calculated from `amount + withholdingTax` on create; it only persists when present on an edited target.
- Bulk Upload modal accepts files but no parser is wired - currently a UI shell.
- Status column is hidden by default in the view-setting; users can opt in. The badge logic only knows two states (Approved / Not Yet Approved), even though the parent Approval can be Rejected; a rejected approval today leaves the receipt in "Not Yet Approved" (rollback path) - no "Rejected" badge for receipts.
- Open: no OCR / auto-fill from uploaded proof; no per-receipt audit trail; no partial-amount allocation across approvals.
