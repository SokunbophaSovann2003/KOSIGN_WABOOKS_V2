# Quotation

## Purpose
Quotations let a Cambodian business prepare and send a priced offer to a contact before any commitment is made. They establish the line items, currency, validity window, and totals that — once accepted — can be re-keyed into a Tax or Commercial Invoice in the Sales module.

## Business Workflow
1. User opens **Sales → Quotation** and clicks **Add** (or **Copy** to clone an existing row).
2. The **New Quotation** modal opens with an auto-generated document number (`Q-YYYYMMDD###`), today as the Issue Date, and Payment Terms = `NET30` (Due Date is recomputed by the `usePaymentTermsDates` hook).
3. User picks a contact via `ContactCombobox`; Tax ID, Representative, Currency, and Billing Information auto-fill from the selected contact.
4. User adds line items (Item, Specification, Quantity, UOM, Unit Price, Discount, Amount, Tax, Remarks). Amount is computed live as `qty * unitPrice` minus the discount (rate or amount mode).
5. User saves via the **Save** split button — `Save & Close` or `Save & New`. Toast confirms success.
6. Status flows manually through `Pending → In Progress → On Hold → Complete` from a Select in either the New modal or inline on the Detail modal.
7. Selecting a row and clicking **Send** opens `SendEmailDialog` with pre-filled subject and body; multi-row send is allowed only when every selected row shares the same `contactId`.
8. Selecting a single row and clicking **Copy** opens the New modal in `copy` mode with a fresh document number and `Pending` status.
9. Delete from the row action menu or the Detail modal footer triggers `ConfirmDeleteModal`.
10. There is no automated Quotation → Invoice conversion wired in V2 today (see Notes).

**Status transitions** are entirely manual — no automatic progression based on time or downstream invoice creation. Authors are stamped on create; `lastModifiedBy` / `lastModifiedDate` are stamped on every save.

**Revisions** — V2 does not support versioning. Editing a quotation overwrites the same record (same `id`, same `documentNo`). For a revised offer, the operator clones via **Copy**, which produces a new `documentNo` with `Pending` status.

## What's Implemented (V2)
- **List page** `src/app/(dashboard)/sales/quotation/page.tsx` — full V1 clone: title row, View Setting / Excel / Print / Add cluster, bulk-action row (Send, Copy, date range), search, ContactsDataTable, KHR/USD footer totals, V1Pagination.
- **New Quotation modal** `src/components/sales/NewQuotationModal.tsx` — maximizable dialog, contact auto-fill, payment terms hook, items table with `ItemCombobox`, discount mode toggle (rate/amount), attachments via `AttachmentField`, SplitButton save.
- **Quotation Detail modal** `src/components/sales/QuotationDetailModal.tsx` — read-only-with-inline-status grid, Print / PDF / Email actions, items table, totals panel, Delete and Edit footer buttons.
- **Quotation Preview** `src/components/sales/QuotationPreview.tsx` — bilingual Khmer/English A4 layout used for in-modal preview, PDF, and the print iframe.
- **Send Email** via shared `SendEmailDialog` with `QuotationPreview` as the embedded preview.
- **Excel export** via `exportQuotationsToExcel`; **Print** via `printTable("Quotation")`.
- **Memos per quotation** via `MemoPanel` keyed `q-${id}`.
- **View Setting** persists column visibility under `wabooks_quotation_view_setting_v2`.
- All filter state (search, page, pageSize, date range, sorting) persisted under `wabooks_quotation_filter_*` keys.

## Key Screens

### `/sales/quotation` — Quotation List
- Title row: `Quotation` (left); View Setting, Excel export, Print, **Add** button (right) — separated by vertical dividers, V1 styling.
- Toolbar row: **Send** and **Copy** bulk buttons (disabled by selection rules), date range picker, search input (`placeholder="Name,Memo"`).
- Table (via `ContactsDataTable` in borderless mode): default columns are Date, Name (with `[CCY]` prefix), Currency, Amount, Status, Description, Document No., Author, Last modified date, Last modified by. Issue Date and Due Date are hidden by default but available in View Setting. Memo button in the right sticky action column.
- Footer rows inside the table render `Total(KHR)` and `Total(USD)` totals + transaction counts, scoped to the current filtered set (no FX conversion across currencies).
- `V1Pagination` below the table; default page size `15`.

### New / Edit / Copy modal
- Single component (`NewQuotationModal`) parameterised by `mode: "create" | "edit" | "copy"` — the title swaps between **New Quotation**, **Edit Quotation**, **Copy Quotation**.
- Maximize/restore toggle, X close.
- Footer: **Close** + **Save** split (`Save & Close` / `Save & New`).

### Detail modal
- Header band shows `Quotation No. <documentNo>` with Print / PDF / Email pills.
- Body mirrors the New form but disabled, except for inline **Status** Select which calls `onUpdate` immediately (edit-inline pattern from Contacts).
- Body also surfaces an exchange-rate banner (`1 USD = 4,026 KHR` with flag chips) and the Amount printed large + green in the upper-right.
- Footer: **Delete** (red) and **Edit** (blue). Clicking Edit closes the Detail modal and re-opens `NewQuotationModal` in `edit` mode.

### Bulk Send confirmation
- Powered by `SendEmailDialog`. Pre-fills:
  - `To` from the contact's email list
  - `Subject`: `Issued Quotation <documentNo> to <name>.`
  - Body: Dear / arrived-from / Document Type / Document No. / Issue Date / Amount / footer lines.
  - `previewContent`: `<QuotationPreview quotation={first} />` rendered inline.

## Data Model / Fields
Defined in `src/lib/mockData/quotations.mock.ts`.

**Header**
- `id`, `documentNo` (`Q-YYYYMMDD###` via `generateQuotationNo`)
- `date` (`DD-MM-YYYY`, creation date)
- `contactId`, `name`, `taxId`, `representative`, `billingInfo` (multi-line)
- `currency`: `"USD" | "KHR"`
- `paymentTerms` (optional, default `net_30`), `issueDate`, `dueDate`
- `status`: `"Pending" | "In Progress" | "On Hold" | "Complete"`
- `description`, `notes` (default seeded with `Payment Method: Bank Transfer\nBank: ACLEDA Bank`)
- `author`, `lastModifiedDate`, `lastModifiedBy`
- `attachments?: string[]` (file names only)

**Line items (`QuotationItem`)**
- `id`, `item`, `specification`, `quantity`, `uom`, `unitPrice`, `discount`, `amount`, `tax`, `remarks`
- `discountMode: "rate" | "amount"` is per-quotation (table-wide toggle), not per row.

**Totals**
- `subtotal = Σ items.amount`
- `totalTax = Σ items.tax`
- `total = subtotal + totalTax`
- `amount` stored = `total`; `amountKHR` stored = USD totals converted at a hard-coded `4026` exchange rate (KHR totals stored as-is).

**Payment / credit**
- No payment tracking on Quotation. Payment confirmation lives only on Invoice.
- `paymentTerms` is informational on a Quotation (drives the default Due Date in the form) and is intended to carry into the resulting Invoice when conversion is wired.
- Notes block defaults to two lines describing payment method and bank; operators can overwrite freely.

**Persistence keys** (localStorage)
- `wabooks_quotation_filter_search`, `wabooks_quotation_filter_page`, `wabooks_quotation_filter_page_size`, `wabooks_quotation_filter_date_from`, `wabooks_quotation_filter_date_to`, `wabooks_quotation_filter_sorting`, `wabooks_quotation_filter_kpi` (KPI not used on Quotation, key reserved by hook pattern), `wabooks_quotation_view_setting_v2`.

## Integrations
- **Contacts**: contact auto-fill on selection (Tax ID, Representative, Currency, Billing); `initialContactId` prop allows opening pre-bound from a contact context.
- **Items catalog**: `ItemCombobox` reads from `items.mock`; selecting an item fills name, spec, UOM, unit price, remarks.
- **Memos**: per-quotation memo storage via `useMemoStore` keyed `q-${id}`.
- **Email**: `SendEmailDialog` builds a default subject/body and embeds the `QuotationPreview` for inline preview; recipient picker uses the contact's emails.
- **Quotation → Invoice**: `QuotationDetailModal` declares `onConvertToInvoice?: (q: Quotation) => void`, and `/sales/invoice` already reads a `sessionStorage` payload at key `wabooks_convert_to_invoice` to hydrate the InvoiceForm in `copy` mode — but no UI in V2 currently writes that key, so the path is unwired. See Open Items.
- **Reports**: Quotation data is read-only locally; there is no aggregation into Reports module yet.
- **Banking**: No direct link.

## Behaviors & Edge Cases
- **Auto Due Date** — driven by the shared `usePaymentTermsDates` hook. Changing Payment Terms recomputes Due Date from Issue Date (e.g. `NET30` adds 30 days); changing Due Date manually still works and the hook remembers the override.
- **Selection rules**:
  - **Send** is enabled only when ≥1 row is selected AND every selected row shares the same `contactId` (otherwise tooltip explains).
  - **Copy** is enabled only when exactly one row is selected.
- **Date range filter** scopes both the table and the footer totals; default window is the last 30 days on first open (V1 default), persisted thereafter via `usePersistedState`.
- **Status badge** — V2 renders status as plain text in the list (matching V1, no badge fill). Status colour comes through only in the row-level Detail modal.
- **KHR formatting** — Amount column shows `R{n}` (no decimals) for KHR rows and `${n.nn}` for USD rows; same convention is repeated in totals footer.
- **Memo indicator** — pink dot + counter shows when ≥1 memo exists for the quotation (`MemoStore` keyed `q-${id}`).

## Notes / Open Items
- **V1 patterns reused**: ContactsDataTable, V1Pagination, AdvancedDateRangePicker, gray-bar / sticky-action columns, View Setting, edit-inline status on detail modal, SendEmailDialog with preview, ConfirmDeleteModal, SplitButton save.
- **Currency**: KHR symbol is `R` (never `₭`); decimals = 0 for KHR, 2 for USD. Amount column inherits the `[CCY]` prefix in the Name cell as well.
- **Exchange rate**: Hard-coded `4026` constant in both `NewQuotationModal` and `QuotationDetailModal`. Pending — should consume the rate from `invoiceSettingsStore` like `InvoiceForm` does.
- **Quotation → Invoice conversion**: Wiring is partially scaffolded (`onConvertToInvoice` prop on `QuotationDetailModal` + invoice page session-storage hydration at `wabooks_convert_to_invoice`) but no button calls the prop. **Skeleton / placeholder — needs a footer action + storage write.**
- **Status options**: V1 reference shows only `Pending` in evidence; V2 implements the four statuses already used elsewhere (`Pending`, `In Progress`, `On Hold`, `Complete`).
- **Attachments**: stored only as file-name strings (no binary persistence). V1 chip-style display is reproduced in the Edit modal.
- **Print**: list-level print uses the shared `printTable` util; single-quotation print/PDF uses the `QuotationPreview` body cloned into a hidden iframe (same approach as Invoice).
- **Persistence**: list mutations call `saveQuotations()` which writes to localStorage; `mockQuotations` array is the in-memory store (no backend yet).
- **PDF format**: bilingual Khmer/English per `specs/v1-reference/sales-expenses/Quotations/Quotation format.pdf` — letterhead, customer block, Issue/Valid dates, items table, totals, signature blocks, company seal.
- **No GitHub workflow** — feature is local; don't recommend commits/PRs unless asked.
