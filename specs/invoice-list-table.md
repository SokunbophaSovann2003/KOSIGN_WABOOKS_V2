# Invoice — List Table (Concept Design)

> **Scope.** This is a **concept-only** doc covering the visual layout, columns, and states of the table at `/sales/invoice`. Business workflow, data model, integrations, payment flows, form/edit modal, and print template are covered in [`invoice.md`](./invoice.md). This doc is for early design alignment before any column/state changes ship.

---

## 1. What this table is for

The invoice list is the **operator workspace** for the AR (accounts receivable) team. Three jobs at a glance:

1. **Find** a specific invoice — by number, customer, date.
2. **Triage** what needs action — Open / Overdue / Partially Paid bubbles to the top, Paid recedes.
3. **Act in bulk** — copy, email, export selected invoices without leaving the page.

Anything that doesn't serve one of those three is decoration — keep the table clean.

---

## 2. Page-level layout (top → bottom)

```
┌──────────────────────────────────────────────────────────────────────┐
│  Invoice                                  [Dashboard] [⚙][↓Excel][Print][↑Upload][+ New ▾]
│  All your customer invoices in one place                              │ ← PageHeader
├──────────────────────────────────────────────────────────────────────┤
│  ┌─ ALL ──┐  ┌─ OPEN / OVERDUE (merged) ─┐  ┌─ PAID ──┐               │
│  │   24    │  │   8  /  3                 │  │   13    │              │ ← KPI row (clickable
│  │ R… $…   │  │ R… $…       R… $…         │  │ R… $…   │              │   to filter)
│  └─────────┘  └───────────────────────────┘  └─────────┘               │
├──────────────────────────────────────────────────────────────────────┤
│  ( ) All  ( ) Tax  ( ) Commercial    [📅 date range]      [🔍 search] │ ← Filters bar
├──────────────────────────────────────────────────────────────────────┤
│  [  2 selected  ] [Copy] [Download] [Send]                            │ ← BulkActionBar (only when rows selected)
├──────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  ☐  Doc No. │ Date     │ Name      │ Cur │ Amount │ Status │ … │ ⋯   │ ← Sticky-left: ☐ + Doc No.
│  ☐  IV…001  │ 04-04-26 │ KOSIGN Co │ USD │ $1,200 │ Open   │ … │ ⋯   │   Sticky-right: ⋯ menu
│  ☐  IV…002  │ 03-04-26 │ ABC Ltd   │ KHR │ R820k  │ Overdue│ … │ ⋯   │
│  ☐  IV…003  │ 02-04-26 │ XYZ Inc   │ USD │ $450   │ Paid   │ … │ ⋯   │
│                                                                        │
├──────────────────────────────────────────────────────────────────────┤
│  Total (KHR)  3 transaction(s)            R8,971,290                  │ ← Currency footer
│  Total (USD)  7 transaction(s)             $1,323.22                  │   (see §10 — strict)
├──────────────────────────────────────────────────────────────────────┤
│       Rows per page: [15 ▾]    1–15 of 24    < 1 2 >                   │ ← Pagination
└──────────────────────────────────────────────────────────────────────┘
```

Everything below the PageHeader is contained in one card-like container with subtle border. KPI row, filters, and table are visually one block (no large gaps that break the eye).

---

## 3. Column inventory

### 3.1 Always-visible (cannot be hidden via View Setting)

| # | Column | Sticky | Width | Format |
|---|--------|--------|-------|--------|
| 1 | Selection (☐) | left | 40 px | Checkbox |
| 2 | Document No. | left | 150 px | Mono, blue (`text-[#0069B9]`), sortable |
| 3 | Action menu (⋯) | right | 48 px | Memo button + kebab (Edit / Copy / Delete) |

These three are the table's spine. They never scroll out of view horizontally.

### 3.2 Default-visible (toggleable via View Setting)

In display order, left to right:

| Column | Format | Notes |
|--------|--------|-------|
| Date | `dd-mm-yyyy` | Issue date |
| Name | Plain | Customer name from contact |
| Currency | `USD` / `KHR` | Plain text, not a chip |
| Amount | `$1,200.00` or `R820,000` | Right-aligned, currency-aware, green when > 0 |
| Amount (KHR) | `R820,000` | The total converted to KHR at invoice's exchange rate |
| VAT | `$120.00` / `R0` | Tax sum |
| Sub Amount | Currency-aware | Subtotal before tax |
| Purpose / Account | Plain | One per invoice (head-level, not per line item) |
| Status | **Status badge** — see §4 | The single most important column for triage |
| Description | Truncate to ~40 chars + `…` | Optional — hover shows full |
| Payment method | `Cash` / `Cheque` / `Transfer` / `Mixed` | Latest method + payment date; `Mixed` when multiple methods on one invoice |
| Author | Plain | Who created the invoice |
| Last modified date | `dd-mm-yyyy` | |
| Last modified by | Plain | |
| Balance | Currency-aware | Outstanding (= total − paidAmount) |
| Type | `Tax` / `Commercial` chip | Small badge, gray pill |

### 3.3 Column format conventions

- **All amount columns** are right-aligned, mono digits, fixed to 2 decimal places for USD and 0 decimals for KHR. `R` prefix for KHR everywhere (never `₭`).
- **Zero amounts** render in gray (`text-gray-400`), non-zero in `text-gray-900` (green when emphasized).
- **Dates** are display-only `dd-mm-yyyy`; sort by underlying ISO.
- **Document No.** is the only column that opens the row on click (the rest of the row also opens the detail modal, but Doc No. is the obvious clickable signal — blue + underline on hover).
- **Truncation** with `…` happens on Description and Name only. Other columns shrink with overflow-hidden ellipsis if the user narrows the table.

### 3.4 Sorting

Sortable columns: **Document No.**, **Name**, **Date**, **Amount**, **Status**, **Last modified date**. Sortable header shows the `↕` icon next to the label; active sort shows `↑` or `↓` and the column header text turns slightly bolder.

Everything else is not sortable — the icon is omitted (not greyed). Multi-column sort is **not** in scope.

---

## 4. Row & status states

The status column is where the table earns its keep. Five states, each with its own pill color:

| Status | Pill | When |
|--------|------|------|
| `Open` | Amber pill, clock icon | Issued, not yet paid, not yet past due |
| `Partially Paid` | Blue pill, half-circle icon | Some payments recorded, balance > 0 |
| `Paid` | Green pill, check icon | Fully settled (`paidAmount ≥ total`) |
| `Overdue` | Red pill, alert icon | Past `dueDate`, balance > 0. Auto-transitioned on page mount. |
| `On Hold` | Gray pill, pause icon | Manually placed on hold (no UI to toggle today — seed only) |

**Row-level emphasis** (subtle, not loud):

- `Overdue` rows get a thin **red left border** (3 px, `border-l-red-500`) so the row stands out without overwhelming the table.
- `Paid` rows get a faint green `CheckCircle` icon in the rightmost spacer column (matches the approvals pattern).
- Selected rows highlight with `bg-blue-50`; checked checkbox stays visible on scroll because the column is sticky.
- Hover state: `bg-gray-50` on the whole row.

No row striping. Striping fights with the status pills and makes the table feel busier than it needs to.

---

## 5. KPI cards (top row)

Three cards, all clickable to filter the table:

1. **All Invoices** — count + total KHR + total USD.
2. **Open / Overdue (merged)** — wider card split in two vertical halves: left = Open (count + KHR + USD), right = Overdue (same). Clicking either half filters to that subset.
3. **Paid** — count + total KHR + total USD.

Active card is highlighted with the `KpiCard` `active` variant (blue ring + slightly darker fill). Only one card is active at a time; clicking the active card clears the filter (back to All).

`Partially Paid` and `On Hold` are **not** surfaced as KPI cards — they roll up under All. They're still visible in the table's Status column and reachable via column-header filter (future enhancement).

---

## 6. Selection & bulk actions

- Header checkbox toggles selection of **all rows on the current page** only (not all filtered rows). Visual is indeterminate when some rows are selected.
- `Paid` rows can be selected for Copy / Download / Send but **cannot** be deleted in bulk (delete is per-row only via the ⋯ menu).
- `BulkActionBar` appears above the table when at least one row is checked. Buttons:
  - **Copy** — only available when exactly 1 row is selected (opens the form in copy mode).
  - **Download** — exports the selection to Excel.
  - **Send** — opens the email dialog with the selection as attachments.

The bar disappears when selection is cleared (no animation; instant).

---

## 7. Empty / loading / no-results states

| State | What the user sees |
|-------|--------------------|
| **First-load** | Skeleton rows (8 placeholder rows with shimmer) instead of the table. KPI cards show `—` for counts. |
| **No invoices at all** | Empty illustration + headline `No invoices yet` + subhead `Create your first invoice to get started.` + a `+ New Invoice` button right below. KPI cards still render with `0`. |
| **No results from filter** | Inside the table area: `No invoices match these filters.` + a `Clear filters` link. KPI cards remain visible (they show unfiltered totals if KPI is `All`). |
| **Error loading** | Toast on top + the table stays on whatever data it had before (graceful degradation). |

---

## 8. Responsive behavior

This table assumes a desktop-first audience. Specific rules:

- **< 1200 px viewport** → the rightmost columns (Author, Last modified date/by, Balance, Type) start dropping out automatically via the responsive column-hide setting. The user can re-add them through View Setting.
- **< 900 px** → only the always-visible columns + Date, Name, Amount, Status remain. KPI cards stack vertically.
- **< 640 px (mobile)** → out of scope for v1. Show a banner: "Best viewed on desktop." (Pragmatic — finance teams overwhelmingly use desktop here.)

---

## 9. What this concept deliberately does NOT cover

- Form / Create / Edit modal layout — that's `invoice.md`.
- Detail modal (`InvoiceDetailModal`) — that's `invoice.md`.
- Print template — that's `invoice.md`.
- Bulk Upload Excel flow — that's `invoice.md`.
- Quotation → Invoice conversion — that's `invoice.md`.
- Per-row payment recording — that lives in the detail modal, not the table.

If a future change touches any of those, write it up there, not here.

---

## 10. Currency footer

The footer rules are shared across every list-table page in this project (Invoice, Purchase Order, Bill, Receipt, Quotation, etc.) and live in [`shared/list-table-footer.md`](./shared/list-table-footer.md). That file is the single source of truth — implementers must follow it exactly, including the forbidden-patterns and acceptance checklist sections.

**Invoice-specific notes** that extend the shared spec (none of these contradict it):

- The two currency rows here are `Total (KHR)` and `Total (USD)`. KHR rows count invoices with `currency = KHR`; USD rows count invoices with `currency = USD`. Each invoice contributes to exactly one row (single-currency per invoice in v1).
- The total in the Amount column for the KHR row is the sum of `total` for KHR invoices; for the USD row, the sum of `total` for USD invoices.
- The Amount (KHR) column on the KHR row shows the same value (KHR-native). On the USD row, that cell is **blank** — do not echo a converted amount.
- Footer hides entirely when the current filter returns 0 invoices.

---

## 11. Open questions for design alignment

1. **Should `Partially Paid` and `On Hold` get their own KPI cards?** Today they roll under All — fine for small businesses, but mid-sized teams might want them surfaced.
2. **Should the Status column be a header-level filter dropdown?** Adding "click the column header to filter by status" is cheap and removes the need for a status KPI for every state.
3. **Default sort?** Currently the table sorts by `lastModifiedDate desc`. Worth confirming this matches operator expectation — Date (issue date) desc may be more natural for AR triage.
4. **Overdue row treatment.** Is the thin red left border enough, or do we want a stronger signal (light red background on the whole row)? Stronger = more obvious but more visual noise.
5. **Sticky right column on small screens.** When the table scrolls horizontally, should the `⋯` menu stay visible (sticky-right) or scroll out with the rest? Current code keeps it sticky.
