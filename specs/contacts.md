# Contacts

## Purpose
The Contacts module is the central directory of every customer, supplier, and other party a business transacts with in WABOOKS V2.

It is used by the bookkeeper to register company details (Khmer + English name, Tax ID, address, bank account, person-in-charge), to drive AR/AP balances per party, and to feed every downstream document — invoices, bills, quotations, purchase orders, receipts, expense and banking transactions all pick a contact from this list.

Primary users are the small-business bookkeeper / accountant and (occasionally) the business owner. Contacts in this module are scoped to the active company and are filtered by category (e.g. Sales, Expenses, Others) so users can keep customers and suppliers visually separated even though they share a single record type.

## Business Workflow
1. User opens **Contacts Inquiry** (`/contacts`) and sees the existing directory in a V1-style table with search, category filter (left-sidebar `?category=<id>`), and column view settings.
2. To add a new party, user clicks **Add** (`/contacts/add`). They can either type the form manually or click **MoC Business Info** to look up the company in the Ministry of Commerce registry. The lookup is two-step (`SearchEntityModal` → `ViewLocalCompanyModal`); applying pre-fills Khmer/English name, Tax ID, address line 1, supplier type (forced to `taxable_person`), and representative, highlights the changed fields for ~1.5s, and shows a confirmation banner.
3. User completes Company Name (KH/EN), Display Name, Type of Supplier (Taxable Person / Non-Taxable Person / Overseas Company), TEL, Address, optional Category checkboxes, Account Info (Cambodia bank via `BankCombobox` + account number), Currency (KHR/USD), Memo, and Employee Info (one or more PIC rows with name/phone/email/remarks and an "in charge of billing" flag), then clicks **Save**. Tax ID is required for Taxable Person when `requireTaxId` is on in invoice settings.
4. To bulk-onboard, user clicks **Upload** (`/contacts/upload`), downloads the Excel template (`WABOOKS_Contacts_Upload_Form.xlsx`), fills it (max 500 rows), imports, fixes any error rows inline (red-highlighted required cells become editable inputs with re-validation on every keystroke), then clicks **Save** which calls `createContact` for every Complete row. Save is blocked while any row is in error.
5. From the list, selecting one row enables **Copy** (clones to a new contact with "(Copy)" suffix via `?copyFrom=<id>` on the Add page); selecting one or many enables **Set Category** (bulk assigns categories) and **Delete** (moves to Trash with a confirmation). The selection counter and bulk-action bar match V1.
6. Clicking a row opens **Contact Details** (`/contacts/[id]`). The header shows display name with dot-separated meta (Tax ID, ENG name, representative, tel) and AR/AP totals on the right. **General Info** and **Documents** are split as tabs; **Activities** appears below both tabs as a shared collapsible section that persists across tab switches.
7. **Edit**: user clicks Edit and the same screen switches to inline edit mode (`?edit=1`) — every field becomes an input with the V1 clear-button pattern (`ClearInput`). Cancel returns to view; Save calls `updateContact` and invalidates the React Query cache. Alternatively a separate edit route exists at `/contacts/[id]/edit` and the Add page also handles `editFrom=<id>` to render a full-form edit (used by the inline edit fall-through).
8. **AR / AP drill-down**: clicking the AR or AP balance opens `ArApHistoryModal`, listing every related invoice/receipt/bill that contributes to the balance for the selected currency.
9. **Trash flow**: deleted contacts move to `/contacts/trash`. They show an amber banner on detail view ("excluded from all transactions until restored") and a small "In Trash" badge in the header. User can multi-select and **Restore**; restored contacts return to Contacts Inquiry. There is no permanent-delete button in the Trash UI yet.
10. The Documents tab attaches MoC certificates, contracts, or any supporting files (jpg/png/pdf/doc/docx) with captions in `add`, `edit`, or read-only `view` modes.
11. The Activities tab shows a unified timeline of every quotation, PO, sales invoice, expense, and payment tied to the contact, with inline preview modals and a "+ New" dropdown that opens the matching create modal pre-bound to this contact.
12. Export / Print: from both Contacts Inquiry and Trash, the user can export the current filtered list to Excel (`exportContactsToExcel`) or print it (`printContactsTable`), respecting the active category filter and the visible columns chosen in View Setting.

## What's Implemented (V2)
- `src/app/(dashboard)/contacts/page.tsx` — Contacts Inquiry list (`/contacts`), V1-style title bar, view/export/print/Add/Upload, bulk action toolbar, table + V1Pagination, document-creation modals (commercial invoice, tax invoice, bill, quotation, purchase order) launched per-row, MemoPanel side sheet.
- `src/app/(dashboard)/contacts/add/page.tsx` — Add / Edit form (`/contacts/add`, supports `?copyFrom=<id>` and `?editFrom=<id>`), tabs for General Info and Documents, MoC search and apply flow, sticky footer.
- `src/app/(dashboard)/contacts/[id]/page.tsx` — Contact Details + inline edit (`/contacts/[id]` and `/contacts/[id]?edit=1`), Trashed banner, MoC Business Info button (read-only modal), AR/AP balance buttons.
- `src/app/(dashboard)/contacts/[id]/edit/page.tsx` — Dedicated edit route (page-level edit form).
- `src/app/(dashboard)/contacts/trash/page.tsx` — Trash list (`/contacts/trash`), bulk Restore, shares list columns/view setting with main list.
- `src/app/(dashboard)/contacts/upload/page.tsx` — Bulk Excel upload (`/contacts/upload`), template download, parse with `xlsx`, inline error-row editor with All/Complete/Error counters, batch `createContact` on Save.

Reusable components in `src/components/contacts/`:
- `ContactsDataTable.tsx` — V1 sticky-column data table wrapper around TanStack Table, with sticky-left checkbox + sticky-right action columns, row selection, loading skeletons.
- `ContactTable.tsx` — `getContactColumns()` factory: checkbox, name, tax ID, type, tel, address (popover), category badges, currency, AR/AP, last update, memo button, and the blue "+ New" per-row dropdown (commercial invoice / tax invoice / quotation / PO / bill).
- `ContactForm.tsx` — earlier form component (still imported by other modules) for embedded contact editing.
- `ContactSummaryCard.tsx` — compact summary card used elsewhere.
- `CategorySidebarSection.tsx` — left-rail category list with system defaults (sales / expenses / others) plus user-created folders, inline add/rename/delete.
- `AddCategoryInlineInput.tsx`, `RenameCategoryInlineInput.tsx`, `DeleteCategoryDialog.tsx` — category CRUD UI primitives.
- `CategoryBadge.tsx` — rendered category chips on rows and detail header.
- `SetCategoryModal.tsx` — bulk-assign category modal driven by `setContactCategories`.
- `ArApHistoryModal.tsx` — AR / AP drill-down list modal (invoice / bill / receipt history).
- `MemoPanel.tsx` — sliding side panel for per-contact memo, persisted in `memoStore`.
- `DocumentsTab.tsx` + `DocumentUploadCard.tsx` — document attachments with `add` / `edit` / `view` modes.
- `ActivitiesTab.tsx` — combined activities timeline pulling from `mockInvoices`, `mockBills`, `mockQuotations`, `mockPurchaseOrders`, `mockReceipts`; includes "+ New" dropdown that opens the relevant New* modal and an inline preview for each row type.
- `EmployeeInfoTable.tsx` — multi-row PIC table (name, phone code + number, email, remarks, in-charge-of-billing checkbox).
- `SearchEntityModal.tsx` — Ministry of Commerce lookup dialog.
- `ViewLocalCompanyModal.tsx` — MoC company detail modal, with `onApply` callback to push values into the Add form and a read-only mode used from Contact Details.
- `ViewSettingPanel.tsx` — column visibility panel, persists to `localStorage` via `loadViewSetting`.

Supporting (outside `components/contacts/`):
- `src/lib/api/contacts.ts` — mock-backed CRUD (`getContacts`, `getContact`, `createContact`, `updateContact`, `softDeleteContact`, `restoreContact`, `permanentDeleteContact`, `setContactCategories`, `adjustContactBalance`, `listContactsSync`) persisted in `localStorage` with `STORAGE_VERSION = 3`.
- `src/types/contact.types.ts` — `Contact`, `ContactEmployee`, `SupplierType`.
- `src/lib/validations/contact.schema.ts` — Zod schema used by the Add form (`ContactFormValues`).
- `src/stores/categoryStore.ts`, `src/stores/memoStore.ts`, `src/stores/confirmStore.ts` — Zustand stores used by the module.
- `src/lib/export-excel.ts` (`exportContactsToExcel`) and `src/lib/print-table.ts` (`printContactsTable`) — export / print actions wired into the list and Trash pages.

## Key Screens

| Route | Purpose | Layout |
|---|---|---|
| `/contacts` | Contacts Inquiry (master list) | V1 title bar with view/export/print + Add/Upload; bulk-action toolbar (Copy, Set Category, Delete); ContactsDataTable inside a bordered container with V1Pagination; sidebar category filter via `?category=<id>`. |
| `/contacts/add` | Create or full-form edit | Tabs (General Info / Documents) + MoC Business Info launcher; two-column form grid (`125px / 525px`); sticky footer with Cancel + Save. |
| `/contacts/[id]` | Contact Details (view) | Header (large company name + dot-separated meta + AR/AP buttons), tabs (General Info / Documents), collapsible Company Information section (gray bar with chevron), shared Activities section, MoC Business Info button. |
| `/contacts/[id]?edit=1` | Contact Details (inline edit) | Same skeleton; header becomes two rows of `ClearInput`s, sections become editable rows with `EditRow` label/input grid; centered Cancel/Save buttons. |
| `/contacts/[id]/edit` | Full edit page | Separate route, reuses the Add page form bound to an existing contact. |
| `/contacts/trash` | Trash (soft-deleted) | Same list shell, single bulk action (Restore), no Add/Upload buttons. |
| `/contacts/upload` | Bulk Excel upload | Empty state with Download Form / Browse / Import; preview state with All/Complete/Error counters and a wide sticky-header table where required error cells become editable inputs. |

## Data Model / Fields
From `src/types/contact.types.ts` (`Contact` interface):

Identity
- `id` — generated as `c001`, `c002`, … via `createContact`.
- `companyNameKh` — Khmer company name (rendered in `font-khmer`).
- `companyNameEn` — English company name.
- `displayName` — the searchable, list-rendered name used everywhere else (invoices, bills, etc.).
- `taxId?` — tax registration ID; required for Taxable Person when `requireTaxId` is on.

Classification
- `typeOfSupplier`: `taxable_person` | `non_taxable` | `overseas_company`. Labels are mapped in both `ContactTable` and the detail view.
- `categories`: `string[]` of category IDs from `categoryStore`. Defaults are `sales`, `expenses`, `others`; users can add / rename / delete additional categories from the sidebar.
- `status`: `'active' | 'inactive'` — not surfaced in the V1-clone UI but kept on the type.

Contact info
- `representative`: `{ nameKh, nameEn }`.
- `tel`: `{ code, number }` — country code defaults to `+855` (Cambodia); options come from `COUNTRY_CODES`.
- `address`: `{ line1, line2?, city, country }` — default city Phnom Penh, default country Cambodia.
- `email?` — used by `SendEmailDialog`.

Financial
- `accountInfo`: `{ accountId, accountNo }` — `accountId` is a Cambodia bank code (`CAMBODIA_BANKS`) chosen through `BankCombobox`.
- `currency`: `'KHR' | 'USD'` — KHR renders with the `R` symbol per project convention; default comes from `invoiceSettingsStore.contactDefaultCurrency`.
- `totalReceivable`, `totalPayable` — counters maintained by `adjustContactBalance`; live AR/AP also computed on the fly via `computeArBalance` / `computeApBalance` from `arApBalance.ts`.

People in charge
- `picName?`, `picPhone?` — legacy single-PIC fields still on the type.
- `employeeInfo`: array of `{ name, phone: { code, number }, email, remarks, inChargeOfBilling }`. Edited via `EmployeeInfoTable`. The `inChargeOfBilling` flag renders a "TAX" badge in the detail view.

Lifecycle
- `registeredDate`, `lastUpdate` — `YYYY-MM-DD` strings set by API mutations.
- `isDeleted?`, `deletedAt?` — soft-delete flag, drives the Trash filter and the amber detail-page banner.

Documents and history
- `memo?` — single-line memo on the contact; per-contact rich memo notes are stored separately in `memoStore` and surfaced via `MemoPanel`.
- `mocBusinessInfo?: MoCCompany` — stored copy of the MoC lookup result, viewable read-only from the detail page via the "MoC Business Info" button.
- Documents (in `DocumentsTab`) are an attached list of files with a caption; currently in-memory only, not persisted on `Contact`.
- The activities timeline aggregates live from `mockInvoices`, `mockBills`, `mockQuotations`, `mockPurchaseOrders`, `mockReceipts` filtered by `contactId`.

## Integrations
- **Sales / Invoices** — `InvoiceForm` (commercial + tax invoice), `NewQuotationModal`, `QuotationDetailModal`, `InvoiceDetailModal` all use `getContact` and `ContactCombobox` to pick a party. The Contacts list opens these modals directly via the per-row "+ New" dropdown (`onCommercialInvoice`, `onTaxInvoice`, `onNewQuotation` handlers in `page.tsx`) and the Activities tab.
- **Purchases** — `NewBillModal`, `NewPurchaseOrderModal`, `BillDetailModal`, `PODetailModal` consume contacts the same way; "+ New" includes Bill and Purchase Order.
- **Expenses** — `NewReceiptModal` and `ReceiptDetailModal` reference contacts when recording payments to suppliers.
- **Banking / Cash Flow** — `src/lib/utils/cashFlowLink.ts` uses `listContactsSync` (synchronous in-memory accessor) to resolve names on bank transactions.
- **Reports** — `account-receivables`, `account-payables`, `sales-ledger`, `expense-ledger` import contact data for grouping and totals.
- **Email** — `SendEmailDialog` reads contact emails for outbound document delivery.
- **Settings** — `settings/environment/page.tsx` references the contacts API to drive defaults like `contactDefaultCurrency`, `useContactCategories`, `requireTaxId` (from `invoiceSettingsStore`).
- **Shared selectors** — `ContactCombobox`, `NameInput`, `BankCombobox` are the cross-module entry points for picking a contact / bank.
- **AR/AP** — `adjustContactBalance` is called from transaction flows to keep the contact's running balance in sync; `ArApHistoryModal` then explodes that into a per-document list. Live balances on the detail header come from `computeArBalance` / `computeApBalance` in `src/lib/utils/arApBalance.ts`, which scan invoices / receipts / bills directly so they stay accurate even if the stored counters drift.
- **Categories** — `categoryStore` (Zustand) is shared with the left sidebar; deleting a category re-flows the list filter; the Sales / Expenses / Others defaults are reserved IDs and rendered with distinct icons in the sidebar.

## Notes / Open Items

V1 patterns reused
- `ContactsDataTable` — sticky-left checkbox column, sticky-right "+ New" action column, V1 row click that navigates to the detail page.
- `V1Pagination` — numbered pages with first / prev / next / last arrows, page-size dropdown on the left, same shell used on both the list and the Trash page.
- Gray-bar collapsible sections (Company Information / Documents / Activities) with chevron-up/down toggle.
- Inline edit via `?edit=1` toggle on the detail page; same skeleton renders both modes.
- `ClearInput` — input with X clear button on the right when value is non-empty.
- `EditRow` / `InfoRow` — `180px / 1fr` label-value grid for the edit and view modes.
- Bulk Upload pattern: Download Form → Browse → Import → All / Complete / Error counters → inline-edit required error cells → Save.

Storage and persistence
- Storage is `localStorage`-backed mock (`STORAGE_KEY = "wabooks-contacts"`, `STORAGE_VERSION = 3`); there is no real backend yet.
- `createContact`, `updateContact`, `setContactCategories`, `softDeleteContact`, `restoreContact`, `permanentDeleteContact`, `adjustContactBalance` all mutate the in-memory store and call `saveToStorage`.
- On version mismatch, the store is reseeded from `mockContacts`.

Known gaps / TODOs
- The detail page exposes a sometimes-orphaned `picName` / `picPhone` pair on the `Contact` type (legacy single-PIC field) alongside the newer `employeeInfo` multi-row table — the UI relies on `employeeInfo` only.
- The Add form defines `fax` and `website` fields in `react-hook-form` defaults but they are not in the `Contact` type and not persisted on submit; the values are dropped silently.
- Documents tab is in-memory only — attachments are not yet wired to `Contact` storage or backend.
- "MoC Business Info" button on the detail header is `disabled={!hasMocInfo}` — it only opens when MoC data was applied at create time; there is no flow to attach MoC data after the fact from the detail view.
- `permanentDeleteContact` exists in the API but is not surfaced anywhere in the Trash UI yet (only Restore is wired).
- `totalReceivable` / `totalPayable` are stored on the `Contact` but the AR/AP buttons use live computations from `computeArBalance` / `computeApBalance`, so the stored totals are effectively legacy / secondary.
- `setContactCategories` overwrites the full category list with the selected IDs (not an additive merge); the bulk Set Category dialog therefore replaces rather than appends.

Conventions
- AR/AP balances render the KHR `R` prefix (never `₭`), matching the project rule.
- `useContactCategories` / `requireTaxId` / `contactDefaultCurrency` come from `invoiceSettingsStore`; toggling them hides the Category column / changes the Tax ID validation / changes the default currency on Add.
- View Setting is persisted via `loadViewSetting()` in `ViewSettingPanel` (per-browser, `localStorage`).
- Column visibility is shared between Contacts Inquiry and Trash so the user sees the same shape in both lists.
