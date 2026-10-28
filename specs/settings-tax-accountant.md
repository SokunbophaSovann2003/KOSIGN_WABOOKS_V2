# Tax Accountant Settings

## Purpose
Tax Accountant Settings is the directory of licensed external tax accountants (or in-house tax officers) authorised to file the company's tax returns with the General Department of Taxation (GDT). The Administrator maintains the accountant's name, license number, contact details, and active status here. Records selected here typically appear on Reports / e-Filing exports as the certifying preparer.

## Business Workflow
1. Open Settings → Tax Accountant.
2. If empty, see the empty-state card with a centred Add a Tax Accountant call-to-action; click it to add the first record.
3. With at least one record, the list switches to a table layout with an Add button in the top-right.
4. Click Add to open the dialog; enter Name (required), Tax Accountant License No. (required), Email, Phone (`+855`-style), and Status (Active / Inactive). Save.
5. Click the pencil icon on a row to edit; click the trash icon to delete (immediate; no confirm dialog in V2).

## What's Implemented (V2)
- `src/app/(dashboard)/settings/tax-accountant/page.tsx` — single page with empty-state and table-state variants.
- Empty state: full white card centred with title, description, and Add button.
- List state: table with `#`, Name, License No. (mono blue text), Email, Phone, Status (coloured Badge), Actions (Pencil, Trash).
- Add / Edit dialog: max-width md, four inputs plus Status radio (Active / Inactive).
- Persistence: in-memory `mockTaxAccountants` array with `saveTaxAccountants()` flush to localStorage.
- Localized strings via `t("settings.taxAccountant.*")`.

## Key Screens
- Route: `/settings/tax-accountant`
- Empty state: centred message card.
- List state: toolbar Add button, table.
- Add/Edit dialog: 4 single-column form fields + status radio.

## Data Model / Fields
- `TaxAccountant` (`src/lib/mockData/taxAccountants.mock.ts`):
  - `id`, `name`, `taxAccountantId` (the GDT license number, typically `TA-XXX`).
  - `email`, `phone` (free-text, `+855` recommended).
  - `status` (Active | Inactive).

## Integrations
- Active tax accountants populate a "Prepared By" selector on **Reports → e-Filing** exports and on the Tax module's monthly returns.
- License number appears in the footer of generated tax PDFs.
- This screen is the single source of truth for tax-preparer identity — invoices, payslips, and other documents do not reference it.

## Notes / Open Items
- Light directory screen — no filters, no search, no bulk operations, no upload/template.
- Delete is immediate (no confirm dialog yet); likely to be wrapped in `useConfirmStore` later for parity with other Settings screens.
- Email is optional; phone is optional. Only Name and License No. are validated.
- No association to specific report periods — switching accountants mid-year requires editing the active record (or adding a new one and marking the old one Inactive).
