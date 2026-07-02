# Cash Book — List Table (Concept Design)

> **Scope.** This is a **concept-only** doc covering the visual layout, columns, and states of the ledger table at `/banking/cash-book`. Business workflow, data model, integrations, and the entry/detail dialogs are covered in [`cash-book.md`](./cash-book.md). Footer rules are inherited from [`shared/list-table-footer.md`](./shared/list-table-footer.md), **with one cash-book-specific override** — see §10.
>
> The Cash Book table behaves differently from Invoice / PO / Bill list tables in two important ways: (1) it shows **one currency at a time** via tabs, not mixed; (2) it has **pinned opening and closing balance rows**. The rest of this doc explains the implications.

---

## 1. What this table is for

The Cash Book is the daily ledger for the petty-cash drawer. Three jobs at a glance:

1. **Record** what came in or went out today, against which contact, for what purpose.
2. **Reconcile** the running balance against physical cash on hand.
3. **Trace** entries back to the source document (Bill, Receipt, Cash Advance) when they came from another module.

Anything that doesn't serve one of those three is decoration — keep it out.

---

## 2. Page-level layout (top → bottom)

```
┌──────────────────────────────────────────────────────────────────────┐
│  Cash Book                                          [Dashboard ▾]     │
│  Daily petty-cash ledger by currency                                  │ ← PageHeader
├──────────────────────────────────────────────────────────────────────┤
│  ┌─ TOTAL TRANSACTIONS ┐  ┌─ TOTAL DEBIT (out) ┐  ┌─ TOTAL CREDIT (in) ┐
│  │ 24                   │  │ R… $…  ▼          │  │ R… $…  ▲           │ ← KPI row
│  │ R… $…                │  │ 12 entries        │  │ 12 entries          │   (clickable
│  └──────────────────────┘  └───────────────────┘  └────────────────────┘   to filter)
├──────────────────────────────────────────────────────────────────────┤
│  ( USD ) ( KHR )    [Author ▾] [📅 date range]  [⚙][↓Excel][🖨][+ Add ▾]│ ← Currency tabs + filters bar
├──────────────────────────────────────────────────────────────────────┤
│  [ 2 selected ]  [Delete]                                              │ ← BulkActionBar (only when rows selected)
├──────────────────────────────────────────────────────────────────────┤
│  ☐  Date │ Ref │ Description │ Purpose │ Debit │ Credit │ Balance │…│⋯│
│  ╔══════════════════════════════════════════════════════════════════╗ │ ← Opening balance row (pinned top)
│  ║ Opening Balance — 01-04-2026                              $1,200 ║ │   gray-50 bg, italic
│  ╚══════════════════════════════════════════════════════════════════╝ │
│  ☐ │ 02-04 │ R-001 │ Office water │ Misc    │ $20   │       │ $1,180 │ │
│  ☐ │ 03-04 │ R-002 │ Daily sales  │ Revenue │       │ $350  │ $1,530 │ │
│  🔗│ 04-04 │ R-003 │ Bill #B-0042 │ Vendor  │ $200  │       │ $1,330 │ │ ← linked row (chain icon, read-only)
│  …                                                                     │
│  ╔══════════════════════════════════════════════════════════════════╗ │ ← Closing balance row (pinned bottom)
│  ║ Closing Balance — 30-04-2026                              $1,330 ║ │   gray-50 bg, italic
│  ╚══════════════════════════════════════════════════════════════════╝ │
├──────────────────────────────────────────────────────────────────────┤
│  Total: 24 transactions   ·   Debit $420  ·  Credit $550  ·  Net +$130 │ ← Footer (see §10 — cash-book specific)
├──────────────────────────────────────────────────────────────────────┤
│       Rows per page: [15 ▾]    1–15 of 24    < 1 2 >                   │ ← Pagination
└──────────────────────────────────────────────────────────────────────┘
```

The Dashboard KPI row is collapsible via the `[Dashboard ▾]` toggle in the PageHeader (V1 parity — bookkeepers who work in the table frequently like to hide the KPIs to gain vertical space).

---

## 3. Column inventory

### 3.1 Always-visible (cannot be hidden via View Setting)

| # | Column | Sticky | Width | Format |
|---|--------|--------|-------|--------|
| 1 | Selection (☐) | left | 40 px | Checkbox. Hidden on opening/closing balance rows and on source-linked rows. |
| 2 | Date | left | 100 px | `dd-MM-yyyy`, sortable, blue underline-on-hover. Clicking opens the detail dialog. |
| 3 | Balance | right | 120 px | Mono, right-aligned, **running balance after this row**. Always visible because it's the answer the reader is looking for. |
| 4 | Action menu (⋯) | right | 48 px | Edit / Delete / Attach / Detach — items hidden per row state (§4). |

### 3.2 Default-visible (toggleable via View Setting)

In display order, left to right:

| Column | Format | Notes |
|--------|--------|-------|
| Reference No. | Mono | Manual input. May be blank for auto-numbered entries. |
| Description | Plain, truncate to ~40 chars + `…` | Hover shows full. |
| Contact | Plain | Counterparty name. Blank for non-contact entries. |
| Purpose / Account | Plain | From Settings → Preferences chart. |
| Debit | Currency-aware, **red** when > 0 | `$20.00` or `R80,000`. Exactly one of Debit/Credit is non-zero per row. |
| Credit | Currency-aware, **green** when > 0 | Same format. |
| Author | Plain | Who created this entry. |
| Last modified | `dd-MM-yyyy HH:mm` | Sortable. |
| Source | Icon chip — see §4 | Shows when this row was auto-created by Bill / Receipt / Cash Advance. |
| Attachments | 📎 count | Number of attached files; click opens detail dialog with the Attachments tab. |

### 3.3 Column format conventions

- Currency formatting always follows the **active tab** (the USD tab shows `$`, the KHR tab shows `R` prefix, no decimals).
- Debit and Credit are **mutually exclusive per row** — one is filled, the other is blank. Never render `$0.00` in the inactive side; render the cell as empty.
- Debit cells use `text-red-600`, Credit cells use `text-green-600` when their value > 0. Both columns are right-aligned, mono digits.
- Balance follows the running total formula — opening balance + Σ credits − Σ debits **as of that row**. Never negative in display: if the math goes negative, the cell renders the negative amount with a leading `-` (e.g. `-$50.00`) and a subtle red underline.
- Sortable columns: **Date** (default desc), **Last modified**, **Debit**, **Credit**. Balance is **not sortable** — it's a position-dependent computed value and reordering breaks its meaning.

---

## 4. Row states

The Cash Book has more row types than Invoice / PO. Each has its own visual treatment:

| State | Visual treatment | Actions available |
|-------|-----------------|-------------------|
| **Normal manual entry** | Plain row | Edit, Delete, Attach to Bill/Receipt |
| **Opening balance** (pinned top) | Solid `bg-gray-50`, italic text, no checkbox, no actions, no Debit/Credit values shown (only Balance) | None |
| **Closing balance** (pinned bottom) | Same as opening balance, italic, gray-50 | None |
| **Source-linked (read-only)** — e.g. created from a Sales Receipt or Bill | Subtle 🔗 chain icon in the **Source** column; row text in `text-gray-700` instead of `text-gray-900`; no checkbox | Open Source (jumps to the originating document). No Edit, no Delete here. |
| **Cash-advance linked** | Wallet icon in **Source** column. Otherwise like normal entry. | Edit, Delete (also removes the matching cash-advance transaction). Attach disabled. |
| **Attached to Bill/Receipt** | Tiny 📎 indicator at the right of Description showing the attached document number | Detach available in the ⋯ menu. |

**Row emphasis rules:**

- Selected rows: `bg-blue-50`.
- Hover: `bg-gray-50` (no hover on opening/closing balance rows since they're already gray).
- No striping. The opening/closing pinning already gives the table its rhythm.

---

## 5. Currency tabs

Two segmented tabs — `USD` and `KHR` — sit at the top of the filter row, **before** the other filters. The active tab drives:

- Which entries appear (entries with `currency` matching the tab).
- The currency format used throughout the table.
- The currency of the Balance column.
- The currency of the KPI cards and the footer.

Tabs are **mutually exclusive** — you can't view USD and KHR together. The active tab persists across reloads (`wabooks_cashbook_active_currency`).

When switching tabs, the opening/closing balance rows update to that currency's opening/closing for the period. The detail dialog also locks to the active tab's currency on save.

---

## 6. KPI cards

Three cards, all clickable to filter the table within the active currency tab:

1. **Total Transactions** — count + total credit + total debit for the active currency in the date range. Clicking clears the type filter (back to all entries).
2. **Total Debit** (danger / red accent) — count of debit entries + total debit amount. Clicking filters the table to debits only.
3. **Total Credit** (success / green accent) — count of credit entries + total credit amount. Clicking filters to credits only.

The active card uses the `KpiCard` `active` variant. Only one card is active at a time; clicking the active card clears the filter.

The whole KPI row is **collapsible** via the `[Dashboard ▾]` toggle in the PageHeader. Collapsed state persists per user (`wabooks_cashbook_dashboard_open`).

---

## 7. Selection & bulk actions

- Header checkbox toggles selection for **non-system, non-linked rows on the current page only**. Opening/closing balance and source-linked rows are never selectable.
- BulkActionBar appears above the table when at least one row is checked. The only action in v1 is **Delete**, which:
  - **Blocks** when any selected row has `sourceRef` set (source-linked / read-only).
  - **Blocks** opening/closing balance rows (never selectable anyway, but defense-in-depth).
  - **Cascades** for cash-advance-linked rows — also removes the matching cash-advance transaction.
- No copy / send / download in bulk for v1 (cash entries don't have a printable per-row document).

---

## 8. Empty / loading / no-results states

| State | What the user sees |
|-------|--------------------|
| **First-load** | Skeleton rows (8 placeholders) instead of the table. KPI counts show `—`. |
| **No entries at all (this currency)** | Table area shows: `No entries in this Cash Book yet.` + `Add your first entry above` ↑. KPIs render with `0`. Opening balance row still shows if seeded. |
| **No entries match the filter** | Inside the table area: `No entries match these filters.` + `Clear filters` link. KPIs show the unfiltered totals if the filter is the KPI itself (so the user still sees what the click would have filtered to). |
| **Currency has no entries but other currency does** | Switching tabs while the new tab is empty shows the empty state above; KPIs reset to 0 for the active currency. |
| **Error loading** | Toast on top, table keeps prior data (graceful degradation). |

---

## 9. Responsive behavior

Desktop-first. Specific rules:

- **< 1300 px viewport** → rightmost columns (Author, Last modified, Attachments) start dropping out automatically; user can re-add via View Setting.
- **< 1000 px** → only Date, Description, Debit, Credit, Balance remain. KPI cards stack 1 per row.
- **< 640 px (mobile)** → out of scope for v1. Banner: "Best viewed on desktop."

---

## 10. Footer — cash-book-specific override

The shared rules at [`shared/list-table-footer.md`](./shared/list-table-footer.md) define a **two-row** footer (one per currency). The Cash Book is the **exception** — because of currency tabs, only one currency is in view at a time, so:

> **The Cash Book footer is a SINGLE row** showing the active tab's totals only.

Footer content (single row, left to right):

```
Total: 24 transactions   ·   Debit $420.00   ·   Credit $550.00   ·   Net +$130.00
```

| Slot | Content | Format | Notes |
|------|---------|--------|-------|
| Total transactions | `Total: N transactions` | gray-500 label | Uses the project-wide word `transactions` (plural always, no `(s)` toggle). |
| Debit subtotal | `Debit $420.00` | label gray-500, amount **red-600 font-semibold** | Sum of `debit` column for filtered rows in the active currency. |
| Credit subtotal | `Credit $550.00` | label gray-500, amount **green-600 font-semibold** | Sum of `credit` column for filtered rows in the active currency. |
| Net | `Net +$130.00` or `Net -$80.00` | label gray-500, amount **green-700 when ≥ 0, red-700 when < 0**, font-semibold | `Net = Credit − Debit` for the visible filter. Always shows a leading `+` or `-` sign. |

**Format rules:**
- Currency follows the active tab — `$` for USD, `R` prefix no-decimals for KHR.
- Background: `bg-gray-50`. Top border: `border-t border-gray-200`. Padding: `py-3 px-4`.
- All four slots sit on **one line**, separated by `·` (middle dot, gray-400).
- On narrow viewports (< 900 px) the four slots wrap to two lines: `Total + Debit` on line 1, `Credit + Net` on line 2.

**What the shared spec's forbidden patterns still apply** (cross-referenced from `shared/list-table-footer.md` §8):
- No `flex justify-between` that lets pieces drift to the table's far edges.
- No bare amount with no label.
- The footer is hidden entirely if the filter returns 0 rows.
- No kebab, no checkbox, no action affordance in the footer.

---

## 11. Open questions for design alignment

1. **Should opening/closing balance rows stay pinned during sort?** Today they pin to top/bottom always. If the user sorts by Debit desc, should opening still be on top? Current answer: yes — they're not data rows, they're boundary markers.
2. **Negative running balance.** When the math goes negative (overdrawn cash), do we show it with red text + warning toast, or just the leading `-` sign? V1 just shows the minus. Worth confirming.
3. **Multi-currency single view.** Some users want to see USD and KHR side by side. Currently tabs force one at a time — is there demand for an "All currencies" tab that shows both with two Balance columns?
4. **Source-linked row click behavior.** Should clicking a 🔗 row open the originating document (jump to /sales/receipt or /purchases/bill) or open the cash entry's read-only detail dialog? Currently the row click goes to the detail; the chain icon is the jump. Worth verifying with bookkeepers.
5. **Sticky pinned rows.** When the table is tall and the user scrolls, should the opening row stay stuck at the top of the table viewport, and the closing row at the bottom? Today they scroll with content. Sticky would be nicer but adds complexity.
