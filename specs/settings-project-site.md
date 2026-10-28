# Project / Site Settings

## Purpose
Project / Site Settings is the master list of cost centres (projects, construction sites, customer engagements) that transactions can be tagged to. The Administrator maintains a code, name, person-in-charge, currency, contract amount, dates, contact details, and address per project so Sales, Expenses, and Cash Book entries can roll up by project for P&L analysis.

## Business Workflow
1. Open Settings → Project / Site (visible only when `useProjectSite` is enabled in Environment Settings).
2. Filter by status tab (All / Active / Inactive) and search by Code, Name, Nickname, or PIC.
3. Click Add to open the Project/Site dialog, fill Code (or Auto), Name, Person in Charge (picker over subscribed Employees + Users), Currency (KHR or USD), Contract Amount, Start/End Date, TEL, FAX, Address (line 1/2/city/country), Status, Remarks. Save.
4. Click any row to open the same dialog in Edit mode; use the row's ⋯ menu for View (read-only modal), Edit, or Delete; use the memo icon to open `MemoPanel` for free-text notes against the project; use the map-pin icon to peek at any saved location string.
5. Multi-select rows for bulk Delete.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/project-site/page.tsx` — single page with table, Add/Edit dialog, View modal, Upload modal (UI only), and `MemoPanel` integration.
- Toolbar: conditional Edit and bulk Delete (visible only with selection), All/Active/Inactive tabs with counts, search input, Add, Upload.
- Sortable columns (`SortHeader`): Code, Project/Site, Person in Charge, Currency, Contract Amount, Start Date, End Date, Status.
- Currency-aware amount formatter (`"R"` prefix for KHR, `$` with 2dp for USD).
- Bottom totals row per currency: `Total ({ccy})` count and summed contract amount.
- Per-row action cluster: memo (FileText icon), location (MapPin icon → toast), DropdownMenu with View / Edit / Delete.
- Person in Charge combobox built from `useEmployeesStore` (subscribed only) merged with `useUsersStore`, deduplicated by name.
- Confirm dialog gating for single and bulk delete.
- Persistence: in-memory `mockProjects` array with `saveProjects()` flush to localStorage.

## Key Screens
- Route: `/settings/project-site`
- Layout: toolbar bar, full-width table card, currency totals at table footer.
- Add/Edit dialog: max-width 2xl scrollable, 160 px label / value grid using `FieldRow`.
- View modal: max-width lg, definition-list of all fields.

## Data Model / Fields
- `Project` (`src/lib/mockData/projects.mock.ts`):
  - `id`, `code` (manual or auto-generated `AUTO-<ts>`), `name`, `personInCharge`.
  - `currency` (USD | KHR), `contractAmount` (number).
  - `startDate`, `endDate` (ISO strings).
  - `tel.{code, number}`, `fax.{code, number}` — `+855`-style dial code + number.
  - `address.{line1, line2, city, country}`.
  - `status` (Active | Inactive), `remarks`, optional `location`.

## Integrations
- Visibility gated by Environment Settings → Item Management → "Use Project/Site" toggle.
- Project picker appears as a line-item column on **Sales Invoice**, **Bill**, **Cash Book**, **Cash Advances**, and **Expenses** so each transaction can be tagged.
- Person in Charge picker draws from Employees (subscribed) and User Management for combined coverage of internal and non-employee actors.
- Reports module rolls up amounts per project (P&L by project / site) using `contractAmount` as the contract baseline vs actual transactions.
- `MemoPanel` (shared with Contacts) attaches threaded notes keyed by `project:<id>`.

## Notes / Open Items
- Upload modal is UI only — file is accepted but no parsing engine wired yet; toast says "Upload started".
- The map-pin icon shows a toast with the `location` string but no actual map view in V2.
- Add dialog inputs use `bg-gray-50` (V1 pattern) for an embedded-form feel.
- KHR amounts use `"R"` prefix consistently (per project rule).
- Sort defaults: name asc; sort toggles asc/desc on repeat click.
- Multi-currency totals are intentional — projects can be either KHR or USD denominated and totals separate them.
- Combined Person-in-Charge dropdown (Employees + Users) deduplicates by lowercased name; first match wins.
