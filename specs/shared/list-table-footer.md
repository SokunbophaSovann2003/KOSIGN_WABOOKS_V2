# List Table — Currency Footer (Shared Spec)

> **Status: strict.** This spec is the single source of truth for the currency footer that sits below every list table in the new project. Any list-table page (Invoice, Purchase Order, Bill, Receipt, Quotation, Cash Book, Cheque, Approvals, etc.) **must** follow this spec exactly. Page-specific list specs should link here, not re-define the footer.
>
> **Why this is strict.** Three different list pages have shipped with different footer treatments — `flex justify-between` (Invoice), a bare unlabeled total (Purchase Order), no footer at all in some cases. This drift makes the product feel inconsistent and breaks the rules every time. Lock it down once.

---

## 1. Where this applies

Every list table that aggregates monetary amounts. Currently:

- `/sales/invoice` — Invoice list
- `/sales/quotation` — Quotation list
- `/purchases/purchase-order` — Purchase Order list
- `/purchases/bill` — Bill list
- `/expenses/receipts` — Receipt list
- `/expenses/approvals` — Approvals list
- `/banking/cash-book` — Cash Book
- `/banking/cheque` — Cheque list
- Any future list-table page that has at least one Amount column.

Tables that do not aggregate amounts (e.g. Contacts list, Items master list, Employees list) **do not** render this footer.

---

## 2. Structure — the footer is part of the table grid

The footer is **not** a separate flex row sitting under the table. It is the **last block of the same table**, sharing the same column grid as the header and data rows. Each footer cell sits directly under its corresponding column.

```
┌─────┬─────────┬──────────┬────────────┬─────┬──────────┬──────────────┬─────┐
│ ☐   │ Doc No. │ Date     │ Name       │ Cur │  Amount  │ Amount (KHR) │ ... │ ← header
├─────┼─────────┼──────────┼────────────┼─────┼──────────┼──────────────┼─────┤
│ ☐   │ IV…001  │ 12-04-26 │ KOSIGN …   │ KHR │ R5,907k  │ R5,907k      │ ... │
│ ☐   │ IV…002  │ 18-04-26 │ Sok Chea   │ KHR │ R1,324k  │ R1,324k      │ ... │
│ ☐   │ IV…003  │ 04-04-26 │ ABC Ltd    │ USD │ $1,200   │              │ ... │
│ ...                                                                          │
├─────┴─────────┴──────────┴────────────┼─────┼──────────┼──────────────┼─────┤
│  Total (KHR)     3 transaction(s)     │     │R8,971,290│ R8,971,290   │     │ ← footer row 1
│  Total (USD)     7 transaction(s)     │     │ $1,323.22│              │     │ ← footer row 2
└───────────────────────────────────────┴─────┴──────────┴──────────────┴─────┘
```

Implementations should use the table's column-template directly (a `<tfoot>` row, or a Tailwind grid with the same template, or `colSpan` to merge cells). Do **not** use `flex justify-between` — that's the bug that produced the misalignments in the first place.

---

## 3. Column-by-column rules

Every footer row is structured the same way. For each cell:

| Band of the table | Footer content | Alignment | Format |
|---|---|---|---|
| Sticky-left columns (selection ☐ + Doc No., and Name if it's also sticky) merged into one band | `Total (KHR)` or `Total (USD)` label, then a tab gap, then `N transaction(s)` count | left | Label: `text-gray-500 font-medium`. Count: `text-gray-500`. |
| Date, Currency, and other text columns between the label band and the first Amount column | **Empty** | — | No filler text, no dashes, no zeros. |
| **Amount** column (the primary amount of the table) | The total of that currency | **Right-aligned within the Amount column**, `font-semibold text-gray-900`, mono digits | KHR: `R8,971,290` (no decimals, comma thousands). USD: `$1,323.22` (always 2 decimals). |
| **Amount (KHR)** column (if present) | KHR total on the KHR row; **empty** on the USD row | right-aligned, same typography | Do **not** echo a converted USD-to-KHR amount on the USD row — that column is reserved for native KHR. |
| VAT / Sub Amount / Tax / Balance columns | **Empty** in v1 | — | Per-currency VAT/Sub/Balance subtotals are out of scope for v1. Can be added later under the same rules. |
| Description, Author, Last modified, Type, Status, Memo | **Empty** | — | These columns never have a footer value. |
| Action column (⋯ kebab, sticky-right) | **Empty** | — | No action affordance in the footer. |

The label band has a "soft merge" — visually the cell containing `Total (KHR)` plus the count spans from the leftmost data column up to (but not including) the Amount column. Implement with `colSpan` on the `<td>` or with a grid `col-start`/`col-end`.

---

## 4. Count semantics — "N transaction(s)"

The number is the count of **rows that contribute a non-zero amount to that currency** within the **current filter**.

- KHR row count = number of filtered rows whose primary currency is KHR (or that have a non-zero KHR component if a single row can span both currencies).
- USD row count = analogous for USD.
- The two counts are **independent** and may not sum to the filtered row count.
- Use the word **transaction** — always. Not "document", not "invoice", not "row", not "record". `N transaction(s)` with `(s)` always written that way (no logic to switch between singular and plural).

If a currency has zero matching rows in the current filter, **hide that row** of the footer — do not render `Total (USD)  0 transaction(s)  $0.00`.

---

## 5. Visibility rules

| Filter state | KHR row | USD row | Footer block |
|---|---|---|---|
| Mixed currencies in view | shown | shown | shown |
| Only KHR rows in view | shown | **hidden** | shown |
| Only USD rows in view | **hidden** | shown | shown |
| Filter returns 0 rows | hidden | hidden | **entire footer hidden** |

When the entire footer is hidden, the pagination bar moves up to sit flush against the table body. No reserved empty space.

---

## 6. Typography & spacing

| Property | Value |
|---|---|
| Background | `bg-gray-50` |
| Top border (separator from data rows) | `border-t border-gray-200` (1 px) |
| Vertical padding per row | `py-3` |
| Horizontal padding | match the data cells exactly (use the same `px-*` token the table cells use) |
| Row gap between KHR and USD rows | `space-y-1` (or none — pick one and apply consistently across all pages) |
| Label color | `text-gray-500` |
| Count color | `text-gray-500` |
| Total amount color | `text-gray-900` |
| Total amount weight | `font-semibold` |
| KHR amount format | `R8,971,290` — `R` prefix, no decimals, comma thousands. Never `₭`. |
| USD amount format | `$1,323.22` — `$` prefix, always exactly 2 decimals, comma thousands. |

---

## 7. Sticky / horizontal-scroll behavior

- The footer **scrolls horizontally with the table body** — it lives in the same horizontal scroll container.
- The leftmost band of the footer (label + count) inherits the same `sticky left-0` rule as the data rows' sticky-left columns. So when the user scrolls horizontally, `Total (KHR)` / `Total (USD)` labels stay pinned against the table's left edge.
- The footer is **not** sticky-bottom. It sits flush below the last data row of the current page. If the data rows scroll vertically, the footer scrolls with them.
- The right side of the footer can scroll off-screen when the table is wider than the viewport — that's expected.

---

## 8. Forbidden patterns

Reject any of these in code review. Each one has been seen in the current implementation across multiple pages:

- ❌ `flex justify-between` on the footer row — pushes totals to the table's far edges, misaligning with the Amount column.
- ❌ A bare total like `$23,105.00` floating in the footer with **no label and no count** (the current Purchase Order failure).
- ❌ Rendering both currency rows even when one is zero. (Hide zero rows per §5.)
- ❌ Using "documents", "invoices", "POs", "bills", "records", or any word other than **"transaction(s)"**.
- ❌ Echoing the same KHR total in **both** the Amount column AND the Amount (KHR) column on the **USD** row. The Amount (KHR) cell on the USD row must be **blank**.
- ❌ Right-aligning the label, or putting the count in a column other than the leftmost band.
- ❌ Adding a kebab `⋯` or any action affordance to the footer.
- ❌ Sticky-bottom footer that pins above the pagination bar when the table is short.
- ❌ A "Grand Total" row that mixes currencies into a single FX-converted number. Each currency stands alone.

---

## 9. Acceptance checklist

For every list-table page that shows amounts, all of these must be true before the page ships:

- [ ] Footer is part of the table's column grid (not `flex justify-between`).
- [ ] `Total (KHR)` / `Total (USD)` labels are present and live in the sticky-left band.
- [ ] Each row shows `N transaction(s)` with the word "transaction".
- [ ] Currency totals are **right-aligned under the Amount column**, never floating.
- [ ] On the KHR row, the Amount (KHR) column also shows the KHR total. On the USD row, the Amount (KHR) cell is **blank**.
- [ ] Zero-count currency rows are **hidden**.
- [ ] When all rows in view are a single currency, only that currency's footer row renders.
- [ ] Filter returning 0 rows → entire footer block is hidden.
- [ ] Label + count band stays visible when the table is scrolled horizontally (sticky-left).
- [ ] Typography matches §6 exactly — no other colors, weights, or paddings.
- [ ] No kebab, no action button, no checkbox in the footer.

---

## 10. Out of scope (v1)

- Per-currency subtotals for VAT / Sub Amount / Balance / Tax. Future enhancement; same rules apply when added.
- Sticky-bottom footer that pins above pagination on long tables. Not needed for the use case.
- Mixed-currency single total ("Grand Total" with FX conversion). Each currency stays separate.
- Excel-style "subtotal by status" / "subtotal by month" rows. Out of scope.
- Footer customisation per user (e.g. "hide footer for me"). Not in v1.
