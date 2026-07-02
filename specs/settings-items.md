# Items Settings

## Purpose
Items Settings is the product/service catalogue used by Sales Invoice, Quotation, Purchase Order, and Bill line items. The Administrator maintains an item code, name, specification, unit of measure, taxation, default purchase cost, default sales price (in USD or KHR), and target stock level here so transaction screens can quickly pull pre-priced line items rather than re-keying them per invoice.

## Business Workflow
1. Administrator opens Settings → Items.
2. Search by code or name to locate existing items.
3. Click Add to open the New Item dialog, or click Template to download the Excel template, or Upload to bulk import an `.xlsx`/`.csv` of items.
4. Fill in Item Code (or check Auto for a generated `AUTO-<timestamp>` code), Item Name, Specifications, Unit, Taxation (required, dropdown from preset VAT options), Currency (USD or KHR), Purchase Cost, Sales Price, Proper Stock.
5. Save the dialog; the row is added to the table and persisted.
6. Use the row checkboxes to multi-select for bulk Delete, or single-select to enable the Edit button which reopens the dialog pre-filled.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/items/page.tsx` — table + Add/Edit dialog + Upload modal.
- Toolbar: Total count, conditional Edit and Delete buttons (visible only when items are selected), Search input, Template button, Upload, Add.
- Item table columns: checkbox, Item Code (mono, blue), Item Name, Specifications, Unit, Taxation, Currency, Purchase Cost (right-aligned), Sales Price (right-aligned, medium weight), Proper Stock (right-aligned).
- Currency-aware formatter — USD shows `$` prefix and 2 decimals; KHR shows `"R"` prefix with zero decimals.
- New Item / Edit Item dialog with `FieldRow` 140px label grid.
- `UploadModal` accepting `.xlsx` and `.csv`, parsed via `parseItemsFile`; `downloadItemsTemplate` exports a sample.
- Confirm-on-delete via `useConfirmStore`.
- Persistence: mutates the in-memory `mockItems` array and calls `saveItems()` to write through to localStorage.
- Filter search state persisted via `usePersistedState` (`wabooks_items_filter_search`).

## Key Screens
- Route: `/settings/items`
- Layout: full-width table inside a white card; toolbar above.
- Dialog: max-width 2xl with scroll, FieldRow grid for each editable property; Cancel / Save footer.

## Data Model / Fields
- `Item` (`src/lib/mockData/items.mock.ts`):
  - `id`, `code` (manual or auto), `name`, `specification`, `uom` (unit of measure).
  - `unitPrice` (legacy single price, kept in sync with `salesPrice`), `currency` (USD | KHR).
  - `type` (Service | Product), `description`.
  - `taxation` (required — picked from `VAT 10%`, `VAT 0%(VAT0)`, `Exclusive of VAT`, `VAT State Charge 10%`, `VAT 15%`, `VAT 25%`, `VAT 6%`).
  - `purchaseCost`, `salesPrice`, `properStock`.

## Integrations
- Items feed the line-item picker on **Sales Invoice**, **Quotation**, **Purchase Order**, **Bill**, and **Receipts**.
- Taxation per item is the default VAT applied when added as a line — actual VAT rates available come from Environment Settings VAT/WHT tables.
- Currency choice controls which sub-total bucket (USD or KHR) the invoice rolls up into.
- Proper Stock is a target/threshold field that Reports module surfaces for low-stock alerts (consumer side only, no engine yet).
- Whether the Items module is even visible on transaction forms is controlled by `useItem` in Environment Settings.

## Notes / Open Items
- KHR amounts use the `"R"` prefix per project rule (never `៛`).
- Auto-code generates `AUTO-<Date.now()>`; manual codes are free-form strings (no uniqueness check enforced beyond user discipline).
- `salesPrice` is the canonical "sell at" price; the legacy `unitPrice` field is kept in sync on save for back-compat with V1 fixtures.
- The bulk Upload uses `parseItemsFile`, which silently skips invalid rows and reports the skipped count in the toast.
- Search is case-insensitive against both `name` and `code`.
- No image/thumbnail support yet — items are text-only.
- `type` (Service | Product) is in the data model but is not exposed in the V2 UI dialog (kept for V1 compatibility / future use).
