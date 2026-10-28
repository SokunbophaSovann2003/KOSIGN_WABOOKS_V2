# Approval — Detail View & Print Document

> **Scope.** This guideline covers the Approval **detail view** (modal + maximize-to-page) and the **printable approval voucher**, plus the Settings panel that customizes the print template. It applies to the new project, which does **not** have the Board module — approval is fully manual: create → print → physically sign → return to system → mark approved.
>
> **Companion specs.** List view, KPI cards, table, filters, and bulk actions are covered in [`expenses-approvals.md`](./expenses-approvals.md). The current V2 Board-flavored detail page is documented in [`board-approval.md`](./board-approval.md) for historical reference — that flow is **not** carried over.

---

## 1. Purpose

In the new project there is no Board feed, no comments thread, and no in-app approver routing. The Approval detail view is purely an **operator workspace**:

- The requestor opens a pending approval to **review** the request and **print** the voucher.
- A physical signature is collected from the approver(s) on the printed sheet.
- The requestor returns to the system and clicks **Mark Approved** to flip the record to `Approved`. Posting to downstream books (Bills/Receipts/Payroll) proceeds from there exactly as today.

The detail view therefore has two jobs that must both work well:
1. **On-screen review** — show every field the user needs to verify before printing or marking approved.
2. **Print output** — produce a clean, branded, legally-recognisable voucher that the company can file.

---

## 2. Business Workflow (manual approval)

```
[Create]  →  [Pending]  →  [Print]  →  [Physical sign]  →  [Mark Approved]  →  [Approved]
                  │
                  └── (if rejected by manager) → [Delete]
```

**Status set is intentionally minimal: `Pending` and `Approved`.** There is no Draft, no In Progress, no Rejected status. Rejection is handled by deletion — see step 5.

1. **Create.** User opens Approval module (or `Request Approval` from Bills / Receipts / Payroll Book), fills the drawer (Title, Dates, Approver, Line Items, Attachments), and saves. The record is created directly with status `Pending`.
2. **Pending.** Row appears in the list. The detail modal opens on row click.
3. **Print.** From the detail modal/page the user clicks `Print`. A print dialog renders the approval voucher (A4 portrait by default). The user prints physical copies for each signer.
4. **Physical signature.** Signers (1st Manager, Accountant Manager, BM HQ, Reviewer, etc. — configurable) sign the printed sheet. This step is fully offline.
5. **Mark Approved — or Delete.**
   - **If the manager signed:** the **owner of the record** (the requestor who created it) returns to the system, reopens the approval, and clicks **Mark Approved**. Status flips to `Approved`. The system **automatically captures** `approvedBy = currentUser` and `approvedAt = now()` — this is the only audit trail and is required.
   - **If the manager refused to sign:** there is no Rejected status. The owner simply clicks **Delete** and re-creates a corrected request if needed.
6. **Approved — locked.** Once `Approved`, **Edit** and **Delete** are hidden. Only **Print** remains (and downstream posting actions). A faint screen-only **APPROVED** watermark is shown on the detail view; print is unchanged unless the watermark is enabled in Settings.

**Notes**
- **Only the owner (requestor) can click Mark Approved.** For any other logged-in user the button is hidden. The kebab/footer Edit/Delete are likewise owner-only while `Pending`.
- There is no notification to the approver — assignment is informational only.
- No multi-step routing; a single record holds the full chain via the signature columns on the print.
- Editing a `Pending` approval is allowed (including after print); once `Approved` the record is immutable. To correct a mistake after approval, the user must Delete-and-recreate **before** clicking Mark Approved — or accept the record as-is and log a new offsetting approval.

---

## 3. Detail View — Design

> **Reference layout.** The on-screen detail follows the **V1 Board approval detail** structure (requestor card on top, big title, status pill, icon-prefixed metadata rows, source-card row at bottom). It is **not** the form-style key/value modal currently in V2 — that design is wrong and is being replaced. The V1 structure is rendered **inside a modal/popup**, not as a page.

### 3.1 Container

- **Default mode: Modal popup.** Centered dialog, max-width `720 px`, max-height `min(90vh, 880 px)`, scrollable body. Backdrop dim, click-outside closes (with unsaved-changes guard if Edit drawer is open over it).
- **Maximize button** (top-right of modal header, next to Close) opens the **same V1-style layout** as a full-page route at `/expenses/approvals/[documentNo]`. No Board sidebar, no Comments rail — just the same content given more breathing room (max-content-width `960 px`, centered).
- Both modes share one component (`ApprovalDetail`). The wrapper decides modal vs page.

### 3.2 Modal chrome (header strip)

The modal has a slim top strip — **not** a duplicated title row. Just the controls:

| Slot | Content |
|------|---------|
| Left | (empty — the V1-style requestor card is the first thing in the body) |
| Right | ⤢ Maximize icon · ✕ Close icon |

No status pill, no "Approval" label, no icon in this strip. The strip is just affordances. All identifying content lives in the body below.

### 3.3 Body — V1 layout, top to bottom

Render in this exact order. All spacing values are approximate Tailwind/V1 tokens.

1. **Requestor card** (full width, no border, padding `py-4`):
   - Left: circular avatar (orange `bg-orange-100 text-orange-700`, initials, 40 px).
   - Middle (stacked):
     - **Line 1:** `<Requestor name>` (gray-900, medium) · `<requested date dd-mm-yyyy>` (gray-500, small) — separated by a thin gap, on one line.
     - **Line 2:** `<Request Type>` (gray-500, small, e.g. `Expense approval`).
   - Right: kebab `⋯` button — opens action menu (`Print`, `Edit`, `Delete`). **Edit and Delete are owner-only and hidden once status is `Approved`.** Non-owners only see `Print`.

2. **Title** — large display text on its own line. `text-2xl font-bold text-gray-900`, no label, no "Title:" prefix.

3. **Status pill** — directly under the title, left-aligned. Only two values exist:
   - `Pending` — amber pill with clock icon
   - `Approved` — green pill with check icon

4. **Metadata rows** — each row is a single line with a leading **icon**, then a label, then the value. No two-column grid, no boxed inputs. Vertical rhythm `gap-2`, label width fixed (`w-36`, gray-500), value gray-900.

   | Icon | Label | Value example | Visibility |
   |------|-------|---------------|------------|
   | `#`  | Document No. | `VO_240506_002` (mono) | Always |
   | 🏷 (`Tag`) | Request Type | `Expense approval` | Always |
   | 📅 (`Calendar`) | Request Date | `06-05-2024` | Always |
   | 📅 (`Calendar`) | Scheduled Date | `06-05-2024` | Always |
   | 💵 (`Wallet`) | Total Amount | `USD 120.00` chip (and a second `KHR R…` chip beside it when non-zero) | Always |
   | 👤 (`User`) | Approver | See note below — chip style when assigned, italic gray `No approver assigned` when empty | Always |
   | ✓ (`CheckCircle`) | Approved By | `<approver name>` · `<approvedAt dd-mm-yyyy HH:mm>` | **Only when status = `Approved`** |

   Icons are lucide `text-gray-400`, size `16 px`. Each row aligns icon · label · value on one baseline. The Approved By row is automatically captured at the moment Mark Approved is clicked (see §2 step 5) — it's the manual workflow's only audit trail.

   **Approver row — chip styling (when an approver is assigned):**

   - Render as an inline chip: a small circular avatar (initials, soft-blue `bg-blue-100 text-blue-700`, 20 px) + the approver name (gray-900) + a status verb (gray-500, smaller).
   - Status verb follows the record status:
     - `Pending` → `is pending` (gray-500)
     - `Approved` → `is approved` (green-600 — the same green used in the status pill)
   - Empty state (no approver assigned) → italic gray `No approver assigned` (no chip, no avatar).
   - Example rendering:
     - Pending: ` (KB)  Kol Boran  is pending`
     - Approved: ` (KB)  Kol Boran  is approved`

5. **Description** — sits a bit below the metadata block, no label, no border. Multi-line gray-700. Empty state: italic gray-400 `No description`.

6. **Source / line-item cards** — **must be rendered as boxed cards, not as a `LINE ITEMS` table.** This is the V1 pattern (see reference picture). Rendering a flat table with `Purpose / Contact / Description / Amount` columns is **incorrect** — that's the picture-2 mistake repeating itself.

   Layout:
   - Cards are laid out in a **horizontal row** that wraps to a second row when there are more than fit. On small viewports, the row scrolls horizontally instead of wrapping.
   - Each card has a **fixed width of `280 px` exactly** (`w-[280px]`, **not** `flex-1`, **not** `w-full`). A single-card record sits at 280 px and leaves the rest of the row empty (left-aligned). The card does **not** stretch to fill the body width — that was the V2 mistake. Multiple cards then naturally sit side-by-side at the same width.
   - Each card has a **minimum height of `360 px`** (`min-h-[360px]`) so the card always feels like a substantial "voucher card", not a compact row. With the 280 px width this gives an aspect ratio close to `7:9` (portrait) — matches the V1 reference card. When content is short, the empty space stretches between the description and the currency footer.
   - The currency footer (dotted divider + `USD` / `KHR` rows) is **pinned to the bottom edge** of the card via flex column + `mt-auto` on the divider, regardless of how much content sits above it.
   - Card shell: `rounded-lg`, `border border-gray-200`, `p-4`, `bg-white`. No table headers, no shared borders between cards.

   Single-card anatomy (top → bottom). Note the **stretched empty space** — that's what gives the card its voucher-like presence:

   ```
   ┌────────────────────────────────┐   ← w-[280px], min-h-[360px] (≈ 7:9 portrait aspect)
   │ ≣  Employee Benefits           │   ← leading icon + Purpose/Account (gray-900, medium)
   │                                │
   │ KOSIGN Cambodia                │   ← Contact (gray-900, bold) — omit row if empty
   │                                │
   │ Team lunch                     │   ← Description (gray-600, small) — omit if empty
   │                                │
   │                                │   ← FLEX SPACER — pushes the footer to the bottom (mt-auto on the divider)
   │                                │     when the card is taller than its content
   │                                │
   │ · · · · · · · · · · · · · · ·  │   ← dotted divider (border-dashed border-gray-200)
   │ USD                     50.00  │   ← currency label (gray-500, small, left) · amount (gray-900, bold, right-aligned)
   │ KHR                    R0      │   ← second row only when both currencies non-zero; hidden in 'Auto' mode if 0
   └────────────────────────────────┘
   ```

   **Amount format inside the card:** no `$` symbol — the `USD` / `KHR` label on the left already conveys the currency. Render as `50.00`, not `$50.00`. (KHR amounts keep their `R` prefix per project convention: `R5,555`.)

   Icon mapping (leading icon, 16 px, gray-400):
   - Manual line item → `ListOrdered` (≣)
   - Source = Bill (id prefixed `bill-…`) → `FileText` (📄)
   - Source = Receipt (id prefixed `receipt-…`) → `Receipt` (🧾)

   Behavior:
   - Clicking a `bill-…` or `receipt-…` card opens the corresponding detail modal in preview mode.
   - Manual cards are not clickable.
   - Card height is uniform across the row (use `items-stretch`). If the description is empty, the card grows the empty space rather than collapsing — the dotted divider + currency row always sits at the bottom.

   **Do not render a `LINE ITEMS` section header, table headers (`Purpose / Contact / Description / Amount`), or a tabular grid.** The cards are the section.

7. **Attachments** (only if any) — a `Files` section under the source cards: filename chips with download icon. Hidden entirely when empty.

8. **Signature Preview** (only if Settings → "Show signature preview in detail" is enabled, default **off**) — collapsible accordion at the bottom labeled `Print preview ▾`. Expands to show the same signer grid that will appear on the printed voucher (KOSIGN/company logo + N signer columns from Settings, requestor name pre-filled in their column). This lets users verify the print layout without opening the print dialog.

### 3.4 Footer — Actions

Sticky to the bottom of the modal body, separated by a top divider. Order left → right, with destructive actions visually grouped away from the primary CTA. **Edit, Delete, and Mark Approved are owner-only** (visible only when the logged-in user created the record). Other users see only `Print`.

| State | Owner sees (left side) | Owner sees (primary, right) | Non-owner sees |
|-------|------------------------|------------------------------|----------------|
| `Pending` | Print · Delete · Edit | `Mark Approved` (blue) | Print |
| `Approved` | Print | — | Print |

- `Mark Approved` opens a small confirmation via `useConfirmStore`. On confirm, the system auto-captures `approvedBy = currentUser` and `approvedAt = now()` and flips status to `Approved`. No additional input is collected.
- **There is no "Mark Rejected" action.** If the manager refused to sign, the owner uses `Delete` instead. There is no `Rejected` status.
- `Delete` cascades: clears `approvalRef` on any source Bill/Receipt. Available only while `Pending` and only to the owner.
- `Edit` opens `ApprovalDrawer` in edit mode (the existing drawer component, prefilled). Editing is allowed throughout `Pending` — even after the user has printed — and is locked the moment status becomes `Approved`.
- The kebab in the requestor card and the footer buttons are redundant on purpose — the kebab gives a single-handed option, the footer is the obvious target. Both respect the same owner-only and status-locked rules.

### 3.5 Maximize page — extras

When the modal is maximized to `/expenses/approvals/[documentNo]`:
- Add a breadcrumb `Home > Approvals > <documentNo>` at the top of the page.
- Add a `← Back` link under the breadcrumb that returns to the list.
- The body and footer are **identical** to the modal — same requestor card, title, status pill, metadata rows, source cards, attachments, signature preview, action footer. Just rendered at the wider content width.

### 3.6 What changes vs the current V2 modal (picture 2)

For implementers comparing against the existing screen:

| Current (picture 2 — wrong) | New (V1-style, in modal — correct) |
|-----------------------------|-------------------------------------|
| Form-style header `✓ Approval` + status pill + maximize/close | Slim strip with just maximize/close; identifying content moves into the body |
| `Title *` field label above the title text | No label — title alone, larger, no asterisk decoration |
| Two-column key/value grid (Document No. / Requestor / Request Type / Requested Date / Scheduled Date / Total Amount / Approver) | Single-column **icon-prefixed metadata rows** in V1 order: Document No. / Request Type / Request Date / Scheduled Date / Total Amount / Approver. Requestor moves up into the requestor card. |
| Total Amount shown as two boxed chips `KHR R0` `USD $0.00` always | Total Amount is a single row showing the actual amount(s) as inline chips, respecting Currency display setting (no zero box if "Auto") |
| Signature table (KOSIGN logo + Requester/1st Manager/Acc. Manager/BM HQ/Reviewer) rendered inline as part of the body | Replaced by source-card row + collapsible `Print preview` accordion. Signature grid is print-only by default. |
| `LINE ITEMS` table with columns `Purpose · Contact · Description · Amount` | **Boxed line-item cards** in a horizontal row (see §3.3 #6 anatomy). No `LINE ITEMS` section header, no table headers, no tabular grid. The card itself shows Purpose/Account at the top, Contact below, Description, then a dotted-divider currency footer with `USD <amount>` (and `KHR R<amount>` if both currencies used). |
| Cards stretch to fill the full body width (`flex-1` / `w-full`) and are sized to content height | Cards are **fixed `w-[280px]`** and have **`min-h-[360px]`** (≈ 7:9 portrait aspect, matches V1) — a single-card record sits at 280×360 px and leaves the rest of the row empty; short content stretches the empty space so the currency footer always sits at the bottom. |
| Amount inside the card shows `$120.00` (with dollar symbol) | Amount inside the card shows `120.00` (no `$` — the `USD` label on the left already conveys the currency). KHR keeps its `R` prefix. |
| Approver shows as plain text (e.g. `Kol Boran`) | Approver row is a **chip**: small avatar (initials, blue-100) + name + status verb (`is pending` gray / `is approved` green). Empty state stays italic gray `No approver assigned`. |
| Diagonal gray `PAID` / `APPROVED` watermark | **Red rubber-stamp `APPROVED` mark** in V1's style — rotated ~12°, bold serif, soft brick-red outline, top-right of the page. Print-only, off by default. |
| Action buttons `Print · Edit · Delete · Mark Approved` all left-aligned | Primary CTA (`Mark Approved`) right-aligned and blue; destructive/secondary actions left-aligned and visually separated. (There is no `Send for Approval` button — records are created directly as `Pending`, no Draft state.) |
| No requestor card, no avatar, no kebab | V1 requestor card with orange avatar + name + date + request type + kebab menu |

---

## 4. Print Document — Design

> **Goal.** Replace the current ad-hoc print output (picture 2) with a formal, A4 portrait voucher that the company can file. The print template must look the same every time, scale cleanly, and not rely on web layout (no overflow-scroll, no hover states, no off-screen content).

### 4.1 Page layout (A4 portrait, defaults)

```
┌────────────────────────────────────────────────────────────────┐
│  [Logo]   COMPANY NAME LIMITED                                 │ ← Header band (top 24 mm)
│           Address line 1 · Address line 2                      │
│           Phone · Tax ID                                       │
├────────────────────────────────────────────────────────────────┤
│                   PAYMENT / EXPENSE VOUCHER                    │ ← Document title (centered, 18 pt bold)
│                   Document No.: VO_240611_001                  │ ← mono, centered under title
├────────────────────────────────────────────────────────────────┤
│  Title:           <title>                                      │
│  Requestor:       <name>            Requested Date: dd-mm-yyyy │ ← Metadata grid (two columns)
│  Request Type:    <type>            Scheduled Date: dd-mm-yyyy │
│  Approver:        <name>            Approved By: <name>        │ ← Approved By only on Approved records
│                                     <approvedAt dd-mm-yyyy>    │
├────────────────────────────────────────────────────────────────┤
│  Description: <multi-line>                                     │
├────────────────────────────────────────────────────────────────┤
│  ┌──┬─────────────┬──────────┬─────────────┬───────┬───────┐   │
│  │No│ Purpose/Acc │ Contact  │ Description │ KHR   │ USD   │   │
│  ├──┼─────────────┼──────────┼─────────────┼───────┼───────┤   │
│  │ 1│ …           │ …        │ …           │ R…    │ $…    │   │
│  ├──┼─────────────┼──────────┼─────────────┼───────┼───────┤   │
│  │  │             │          │     TOTAL   │ R…    │ $…    │   │
│  └──┴─────────────┴──────────┴─────────────┴───────┴───────┘   │
├────────────────────────────────────────────────────────────────┤
│  ┌────────────┬────────────┬────────────┬────────────┬───────┐ │
│  │ Requester  │ 1st Manager│ Acc. Mgr   │ BM HQ      │ Reviewer
│  ├────────────┼────────────┼────────────┼────────────┼───────┤ │ ← Signature block (configurable columns)
│  │ <name>     │            │            │            │       │ │   (height ≥ 22 mm to leave room for ink signature)
│  │ Date: ___  │ Date: ___  │ Date: ___  │ Date: ___  │ …     │ │ ← Optional date row (toggle)
│  └────────────┴────────────┴────────────┴────────────┴───────┘ │
├────────────────────────────────────────────────────────────────┤
│  Drafted by: <name>                       Printed: dd-mm-yyyy  │ ← Footer (toggle drafter row)
│                                           Page 1 of 1          │
└────────────────────────────────────────────────────────────────┘
```

### 4.2 Sections, in print order

1. **Company header band** — logo (left, 14 mm tall max) + company name (bold, 14 pt) + address/phone/tax ID lines (10 pt). All fields driven by `useCompanyProfileStore`. Optional: hide any field via Settings.
2. **Document title** — centered, 18 pt, bold, all caps. Label depends on `documentType`:
   - `Expense Approval` → `PAYMENT / EXPENSE VOUCHER`
   - `Bill Approval` → `BILL APPROVAL VOUCHER`
   - `Payroll Approval` → `PAYROLL APPROVAL VOUCHER`
   - generic `Approval` → `APPROVAL VOUCHER`
   Document No. printed in mono directly under the title.
3. **Metadata grid** — two-column key/value. Same fields as the icon-prefixed rows in Detail View §3.3 #4 (Document No., Request Type, Request Date, Scheduled Date, Total Amount, Approver, plus Approved By when status = `Approved`). Total Amount printed as separate KHR / USD rows when both are non-zero; one row when only one currency is in use (governed by Settings → Currency display).
4. **Description** — single block, italic if empty (`— No description —`).
5. **Line items table** — borders on all cells, header row with light gray fill (`#F3F4F6`). Columns chosen in Settings (default: No., Purpose/Account, Contact, Description, Amount KHR, Amount USD). Final row is a bold `TOTAL` row showing column sums.
6. **Signature block** — table with 1–5 columns from Settings. Each column shows the signer label (bold, 10 pt) at top, ≥22 mm vertical space for the ink signature, then printed name placeholder, then optional `Date: __________` row.
7. **Footer** — `Drafted by` row (optional) + print timestamp + page X of Y. Footer is fixed to bottom of page.
8. **Watermark / stamp** (optional) — V1 used a decorative red rubber-stamp `PAID` mark; we adopt the same aesthetic with our terminology:

   - **Text:** `APPROVED` (matches our status name — not `PAID`, since the new project's vocabulary is `Pending` / `Approved`).
   - **Style:** rubber-stamp look — bold serif uppercase, ~36 pt, slight rotation (`rotate-[-12deg]`), `2 px` solid border around the text forming an oval/pill outline, color `#D86B6B` (soft brick red, matches V1 `PAID`), opacity `35%`. Not a flat diagonal watermark.
   - **Placement:** top-right quadrant of the page, overlapping the metadata grid (mirrors where the V1 `PAID` stamp sits). Print-only — does **not** appear on screen unless explicitly enabled.
   - **When it appears:** only on `Approved` records.
   - **Default:** off. Toggle in Settings.
   - There is no rejection watermark — rejected requests are deleted, not printed.

### 4.3 Typography & spacing

- Font: system serif for body (`Georgia, "Times New Roman", serif`), monospace for document number, sans-serif for table header.
- Sizes: body 10 pt, table 10 pt, header company name 14 pt, document title 18 pt.
- Margins: 18 mm top/bottom, 16 mm left/right.
- Color: pure black for text on print (`#000`), light gray (`#9CA3AF`) only for footer metadata. Avoid the bright accent blue used on screen.

### 4.4 What must **not** appear on print

- The colored status **pill** styling (amber/green badge with icon). The status itself is conveyed by the watermark (when enabled) and by the presence/absence of the Approved By row and ink signatures.
- Maximize / Close icons.
- Action buttons (Print / Edit / Delete / Mark Approved).
- Screen-only `APPROVED` watermark unless explicitly enabled in Settings.
- Hover affordances, scrollbars, comment rails.

### 4.5 Print technical requirements

- Use `@media print` to hide non-print chrome, force `body { background: #fff }`, and set `@page { size: A4 portrait; margin: 18mm 16mm; }` (or Letter/landscape based on Settings).
- Avoid CSS that breaks PDF export: no `position: fixed` except for the footer, no flexbox tricks that depend on viewport height.
- Page breaks: avoid breaking inside a table row (`break-inside: avoid`) and never split the signature block across pages.
- Render the template **server-side-safe** (it should also be exportable as a PDF later via the same component).

### 4.6 Implementation pattern — print must actually render the voucher

> **Failure mode to avoid:** clicking Print and seeing a **blank page** with only the browser's auto-injected header/footer (date, URL, page number). This happens when the screen modal/page is hidden in print but no print template has been mounted in its place — so there's nothing in the DOM for the browser to print. The print template **must be mounted in the DOM** the moment Print is clicked.

#### Required pattern (pick one)

**Option A — Two siblings, CSS visibility swap (simplest, recommended).**

```tsx
// In the page that hosts the modal/maximize route:
<>
  {/* Screen-only — the modal or maximize page */}
  <div className="print:hidden">
    <ApprovalDetailModal approval={approval} />
  </div>

  {/* Print-only — the voucher template, always in the DOM when an approval is open */}
  <div className="hidden print:block">
    <ApprovalPrintTemplate approval={approval} settings={printSettings} />
  </div>
</>
```

- `print:hidden` and `hidden print:block` are Tailwind helpers for `@media print { display: none / block }`.
- The print template is in the DOM at all times the detail view is open — `window.print()` then just toggles which sibling is visible.
- Verify by opening DevTools, switching the emulator to print media, and confirming `<ApprovalPrintTemplate>` HTML is present and the modal is hidden.

**Option B — Portal to a dedicated print root.** Same idea, but the print template renders via `createPortal` into a `<div id="print-root">` at the bottom of `<body>` so it sits outside the modal's stacking context. Use this if the modal's backdrop / fixed positioning interferes with print layout under Option A.

**Option C — `react-to-print` library.** Wraps the template in a hidden node and mounts it into a fresh iframe for printing. Use only if the in-page CSS proves impossible to isolate (it shouldn't be for this template).

**Do NOT** rely on opening a new window with `window.open()` and writing HTML into it — that breaks Settings reactivity and is the path that produced the blank page in the current implementation.

#### CSS scaffolding

```css
@media print {
  /* hide the application shell */
  body > * { visibility: hidden; }

  /* show only the print template and its descendants */
  #print-root, #print-root * { visibility: visible; }
  #print-root { position: absolute; left: 0; top: 0; width: 100%; }

  /* page setup */
  @page { size: A4 portrait; margin: 18mm 16mm; }
}
```

(Adapt the selectors to whichever option you chose. The key idea: **exactly one subtree is visible in print, and that subtree contains the rendered voucher.**)

#### Browser-injected headers / footers

The "6/10/26, 6:19 PM · WeBOOKS - Accounting & Bookkeeping · localhost:3000/expenses/approvals · 1/1" strings in the current preview are the **browser's** default headers/footers, not ours. They cannot be suppressed via CSS. Two mitigations:

1. **Tell users once** (in the Print button tooltip, or a one-time toast): "For a clean print, open the browser's print dialog → More settings → uncheck **Headers and footers**."
2. **Our footer fills the same role** (page X of Y + print timestamp + drafter) so users can safely uncheck the browser's version without losing information.

#### Acceptance check for the implementer

Before saying Print is done:
1. Open an approval, click Print.
2. In the browser print preview, confirm you see: company logo, document title, metadata grid, line items, signature block, our footer. **Not** a blank page.
3. Inspect the DOM in DevTools (with the print emulator on): the `<ApprovalPrintTemplate>` subtree must be present and visible, the modal/page chrome must be hidden.
4. Save as PDF and re-open — content survives the round trip without overflow or clipped sections.

### 4.7 Debugging "blank print preview" — required smoke test

> If the print preview shows **only the browser's auto-injected `<date> · WeBOOKS - Accounting & Bookkeeping`** at the top and **`localhost:3000/... · 1/1`** at the bottom with nothing in between, the voucher template is not in the DOM. Do **not** spend time tweaking CSS until the smoke test below passes.

#### Step 1 — Prove the pipeline with a "Hello print" stub (DO THIS FIRST)

Before building any styled template, drop this minimal component into the page that hosts the modal and confirm it appears in print preview:

```tsx
// Smoke test — replace with the real template once this works
function PrintSmokeTest({ approval }: { approval: Approval | null }) {
  if (!approval) return null
  return (
    <div id="print-root" className="hidden print:block">
      <h1 style={{ fontSize: 24 }}>HELLO PRINT</h1>
      <p>Document No: {approval.documentNo}</p>
      <p>Title: {approval.title}</p>
    </div>
  )
}

// In the page component (alongside the modal):
<>
  <div className="print:hidden">
    <ApprovalDetailModal approval={selectedApproval} ... />
  </div>
  <PrintSmokeTest approval={selectedApproval} />
</>
```

Click Print. You **must** see "HELLO PRINT" + the document number + title on the print preview page.

- ✅ If you see it → the pipeline works. Replace `PrintSmokeTest` with the real `<ApprovalPrintTemplate>`.
- ❌ If preview is still blank → see the diagnostic checklist below; the wiring is wrong, not the styling.

#### Step 2 — Diagnostic checklist (in order)

If the smoke test prints blank, walk these in order — the first failed check is the bug:

1. **Is `PrintSmokeTest` mounted at all?** Add `console.log('mounted', approval?.documentNo)` to its body. If the log doesn't fire when you open the modal, the component is not being rendered. Likely cause: it's inside the modal subtree (which is `display:none` in print) instead of as a sibling. Move it **outside** the modal's JSX tree, ideally at the page root.

2. **Is the modal's parent hiding everything in print?** Open DevTools → Rendering tab → set "Emulate CSS media type" to `print`. Inspect the DOM. If `<PrintSmokeTest>` is in the DOM but invisible:
   - Check every ancestor for `display: none`, `visibility: hidden`, or a `print:hidden` Tailwind class on a wrapper that ALSO contains the smoke test. The `print:hidden` modifier on the page-level wrapper (e.g. `<DashboardLayout className="print:hidden">`) will hide its children too.
   - Fix: move `PrintSmokeTest` to a portal that mounts at `<body>` (use `createPortal(jsx, document.body)`).

3. **Is the URL the list page (`/expenses/approvals`) not the detail page?** Per the current screenshot, the print URL is `localhost:3000/expenses/approvals` — the list route. The modal is a child of the list page. That's fine **only if** the smoke test sibling is also a child of the list page and outside any `print:hidden` wrapper. If you're firing `window.print()` from the modal's onClick and the modal closes before print fires, no template is mounted at print-time. Fix: keep the modal open during `window.print()`, or render the print template unconditionally as a sibling that reads `selectedApprovalId` from state (so it stays mounted regardless of modal open/close state).

4. **Are you using `window.open()` and writing HTML into the new window?** This is the V1-pattern that's now banned (see §4.6 Option C "do not"). Tear it out and use Option A (CSS sibling swap).

5. **Are global print styles wiping the template?** Some app-shells include `@media print { * { display: none } }` as a "kill switch". Search the codebase for `@media print` and confirm there isn't a rule hiding everything. If there is, scope it: hide app chrome only (`@media print { .app-chrome { display: none } }`), not the whole body.

#### Step 3 — Suppressing the browser's auto-header/footer

Even after the template renders, you'll still see `6/10/26, 7:06 PM · WeBOOKS - Accounting & Bookkeeping` at the top and the URL + page number at the bottom. **These are the browser's defaults, not ours.** Suppression options:

- **In the print dialog itself:** uncheck "Headers and footers" under "Options" (visible on the right side of the dialog in the current screenshot). Once unchecked, the browser remembers it per-origin.
- **Tell users where to find it:** add a tooltip on our Print button: "For the cleanest output, uncheck *Headers and footers* in the print dialog."
- **Our footer covers the same info:** our voucher footer prints `Drafted by · Printed: dd-mm-yyyy · Page X of Y` (§4.2 #7), so users lose nothing by hiding the browser version.

#### Step 4 — Do not declare Print done until

- [ ] Smoke test ("HELLO PRINT") proved the pipeline works **before** the styled template was written.
- [ ] The styled `<ApprovalPrintTemplate>` shows real voucher content in print preview (company header, title, metadata, line items, signature block, footer).
- [ ] Saving as PDF round-trips cleanly — no clipped content, no overflow, no missing sections.
- [ ] Tested with two records: a Pending one and an Approved one (the latter should also render the `APPROVED` stamp if the Settings toggle is on).

### 4.8 The two failure modes — and the only correct shape

Two failure modes have shown up repeatedly in this project. Both come from the **same root cause**: the implementer didn't fully understand which subtree must be visible in print and which must be hidden. This section pins down the only correct shape so it can't go wrong again.

#### Failure mode A — Blank print preview

Symptom: print preview shows only the browser's auto-injected header (date + page title) and footer (URL + page number). Nothing in between.

Cause: the print template is **not mounted** anywhere, OR is mounted inside the modal subtree (which is correctly hidden in print, but takes its children down with it).

#### Failure mode B — Print shows the whole dashboard

Symptom: print preview shows the WABOOKS sidebar, top nav, page chrome, and the modal/page content all crammed together. The intended print template may or may not be visible somewhere in the mess.

Cause: the print template **is** mounted, but the surrounding app shell (sidebar, top nav, page wrapper) was never given `print:hidden`. So in print, everything shows: app shell + page content + print template.

#### The only correct shape — copy this structure exactly

Wherever the `Print` button can be clicked from (this will be the approvals list page or the maximize-to-page route), the JSX tree at the page level must look like this:

```tsx
// app/(dashboard)/expenses/approvals/page.tsx
// or wherever the modal is rendered

export default function ApprovalsPage() {
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const printSettings = useApprovalPrintSettingsStore()

  return (
    <>
      {/* ─── EVERYTHING SCREEN-ONLY GOES INSIDE THIS WRAPPER ─── */}
      <div className="print:hidden">
        <PageHeader />
        <KpiCards />
        <DataTable onRowClick={setSelectedApproval} />
        <PaginationBar />

        {selectedApproval && (
          <ApprovalDetailModal
            approval={selectedApproval}
            onClose={() => setSelectedApproval(null)}
          />
        )}
      </div>

      {/* ─── PRINT-ONLY TEMPLATE — SIBLING OF THE SCREEN WRAPPER ─── */}
      {selectedApproval && (
        <div className="hidden print:block">
          <ApprovalPrintTemplate
            approval={selectedApproval}
            settings={printSettings}
          />
        </div>
      )}
    </>
  )
}
```

**Three rules that follow from this structure:**

1. **`print:hidden` goes on the OUTERMOST screen wrapper**, not on individual elements inside it. If you put `print:hidden` on the modal alone, the sidebar and top nav still print. The sidebar/top-nav/page-wrapper are likely living in `app/(dashboard)/layout.tsx` — either add `print:hidden` to that layout's root div, OR (better) move the print template to a portal that mounts at `<body>` so it lives outside the layout entirely.

2. **The print template is a SIBLING of the screen wrapper**, not a child. If it lives inside `<div className="print:hidden">`, it gets hidden in print along with everything else.

3. **The print template reads from the same state as the modal** (`selectedApproval`). Both mount together when a row is clicked, both unmount together when the modal closes. The implementer should not need to "open" or "trigger" the print template separately — it's always there in the DOM whenever an approval is selected, just hidden on screen.

#### If the (dashboard) layout is in the way — use a portal

The cleanest production-grade pattern, given Next.js's `(dashboard)/layout.tsx` wrapper:

```tsx
// components/expenses/ApprovalPrintPortal.tsx
'use client'
import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'

export function ApprovalPrintPortal({ approval, settings }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted || !approval) return null

  return createPortal(
    <div id="print-root" className="hidden print:block">
      <ApprovalPrintTemplate approval={approval} settings={settings} />
    </div>,
    document.body,  // ← mounts at body, outside any layout wrapper
  )
}
```

This isolates the print template from any ancestor's `print:hidden` rules. The screen wrapper inside `(dashboard)/layout.tsx` can keep `print:hidden` on its root; the portal escapes it.

#### Smoke test (REQUIRED before declaring Print done)

Three sequential checks. Stop at the first failure and fix it before moving on:

1. **Replace `<ApprovalPrintTemplate>` with `<div>HELLO PRINT — {approval.documentNo}</div>`.** Click Print.
   - ❌ Blank → Failure mode A. Template subtree not in DOM at print time. Re-read §4.6 Option A and the structure above.
   - ❌ Dashboard chrome visible alongside "HELLO PRINT" → Failure mode B. The screen wrapper doesn't have `print:hidden`. Add it to the outermost screen subtree (probably the dashboard layout).
   - ✅ Only "HELLO PRINT — VO_..." visible on the page → pipeline is correct. Restore the real template.

2. **Restore the real `<ApprovalPrintTemplate>` and click Print.** You should see the styled voucher (company header, document title, metadata grid, line items, signature block, footer). Nothing else.

3. **Save as PDF, reopen.** Voucher survives the round-trip cleanly.

If any of the three fails, **do not** "tweak CSS to hide the sidebar" — that's a symptom-chasing fix that will leak. Fix the JSX structure instead.

---

## 5. Settings — Customize the Print Format

A new Settings tab `Approval Voucher Format` (under `Settings → Invoice Settings`, alongside Invoice / Quotation templates). Persisted via a store called `useApprovalPrintSettingsStore`.

### 5.1 Customizable groups

#### A. Signer columns
- Count: 1 to 5.
- Per column: editable **label** (free text, default suggestions: Requester, 1st Manager, Acc. Manager, BM HQ, Reviewer, Director, CFO, CEO).
- Order: drag to reorder.
- Per column toggles:
  - Pre-fill requestor name under their own column? (default: only the column whose label is "Requester")
  - Show date row under signature? (default: on)

#### B. Logo + company header
- Toggle company logo (on/off).
- Choose which company profile fields appear in the header band, with reorder:
  - Company name (always on, can't disable)
  - Address line 1
  - Address line 2
  - Phone
  - Email
  - Tax ID / VATIN
  - Website

#### C. Line item columns + currency display
- Pick which line item columns to print (default all on): No., Purpose/Account, Contact, Description, Amount KHR, Amount USD.
- Currency mode:
  - `Both` (default) — KHR + USD columns, both Total rows printed.
  - `KHR only` — hide USD column; collapse Total to one row.
  - `USD only` — mirror image.
  - `Auto` — hide whichever currency is zero across all line items.
- KHR symbol uses `R` prefix (per project convention — never `₭`).

#### D. Optional rows / extras
- Drafter row in footer — toggle (default: on).
- Per-signer Date row — toggle (default: on).
- Status stamp on print — toggle (default: off). When on, a V1-style red rubber-stamp `APPROVED` mark appears in the top-right of `Approved` records (see §4.2 #8 for style spec). No rejection stamp — rejected requests are deleted.
- Paper size — A4 (default) or Letter.
- Orientation — Portrait (default) or Landscape.

### 5.2 Settings UI shape

Single page, left rail with the four groups above, right pane shows a **live preview** of the print template using a sample approval. Bottom action bar: `Reset to default` · `Save` (primary).

### 5.3 Defaults (factory reset values)

```ts
{
  signers: [
    { label: 'Requester',   prefillRequestor: true,  showDate: true },
    { label: '1st Manager', prefillRequestor: false, showDate: true },
    { label: 'Acc. Manager',prefillRequestor: false, showDate: true },
    { label: 'BM HQ',       prefillRequestor: false, showDate: true },
    { label: 'Reviewer',    prefillRequestor: false, showDate: true },
  ],
  header: { logo: true, fields: ['name','address1','phone','taxId'] },
  lineItems: { columns: ['no','purposeAccount','contact','description','khr','usd'], currency: 'both' },
  extras: { drafter: true, signerDate: true, watermark: false, paper: 'A4', orientation: 'portrait' },
}
```

---

## 6. Data Model touchpoints

### 6.1 Status field — simplified
`Approval.status` is reduced to two values in the new project:
```ts
type ApprovalStatus = 'Pending' | 'Approved'
```
Drop `Draft`, `In Progress`, `Completed`, `Rejected` from the type. Any existing rows on V1 with `Completed` must be migrated to `Approved`; rows with `Rejected` or `Draft` are out of scope for the new project.

### 6.2 New audit fields (required when `status = Approved`)
Two new fields are auto-populated when the owner clicks Mark Approved — they are the **only** audit trail for the manual workflow:
```ts
type Approval = {
  // …existing fields…
  status: 'Pending' | 'Approved'
  approvedBy?: string   // logged-in user's display name at time of click
  approvedAt?: string   // ISO timestamp at time of click
  ownerId: string       // the user who created the record — gates Edit / Delete / Mark Approved
}
```
- `ownerId` is set at create time and never changes. It drives owner-only visibility on Edit / Delete / Mark Approved.
- `approvedBy` / `approvedAt` are `undefined` while `Pending`, populated at the moment of approval, and immutable afterwards.

### 6.3 Print settings store
The Settings store is new:

```ts
// src/lib/stores/approval-print-settings.store.ts
type Signer = { label: string; prefillRequestor: boolean; showDate: boolean }
type ApprovalPrintSettings = {
  signers: Signer[]                       // 1..5
  header: { logo: boolean; fields: HeaderField[] }
  lineItems: { columns: LineItemColumn[]; currency: 'both' | 'khr' | 'usd' | 'auto' }
  extras: { drafter: boolean; signerDate: boolean; watermark: boolean; paper: 'A4'|'Letter'; orientation: 'portrait'|'landscape' }
}
```

Persisted via `createPersistedObject('wabooks-approval-print-settings', defaults)`.

---

## 7. Acceptance Criteria

The redesign is done when **all** of these are true:

- [ ] Clicking a `Pending` row opens a **modal popup** (not a page navigation) whose body follows the V1 layout in §3.3 in the exact order: requestor card → title → status pill → icon-prefixed metadata rows → description → source cards → attachments → optional print preview.
- [ ] The modal does **not** show a form-style key/value grid, a `Title *` label, an always-on signature table, or a `LINE ITEMS` table with `Purpose / Contact / Description / Amount` columns in the body (those were the picture-2 mistakes — see §3.6).
- [ ] Line items render as **boxed cards in a horizontal row** with the anatomy in §3.3 #6 — leading icon, Purpose/Account, Contact, Description, dotted divider, then `USD <amount>` (and `KHR R<amount>` if both used) at the bottom right. No tabular layout, no section header named "LINE ITEMS".
- [ ] Every card is **exactly `280 px` wide** and **at least `360 px` tall** (≈ 7:9 portrait aspect, matching V1). A record with one line item shows a single 280×360 card left-aligned in the row — the card does **not** stretch to fill the body width. The currency footer is pinned to the bottom of the card; short content leaves visible empty space above it.
- [ ] Amount inside the card renders as `120.00` (USD) or `R5,555` (KHR) — **no `$` symbol**.
- [ ] When an approver is assigned, the Approver row renders as a chip (small initials avatar + name + status verb `is pending` / `is approved`). When unassigned, italic gray `No approver assigned` with no chip.
- [ ] If the watermark Setting is on, `Approved` records print a V1-style red rubber-stamp `APPROVED` mark (rotated, outlined, top-right) — not a flat diagonal watermark.
- [ ] The maximize icon opens `/expenses/approvals/[documentNo]` rendering **the identical V1-style layout** at a wider content width, with breadcrumb and Back link added on top.
- [ ] The only statuses that exist are `Pending` and `Approved`. There is no Draft, no In Progress, no Rejected, no Completed.
- [ ] `Mark Approved` is visible **only to the record owner** while status = `Pending`. Non-owners see only `Print`.
- [ ] On confirm, `Mark Approved` auto-captures `approvedBy = currentUser` and `approvedAt = now()`, flips status to `Approved`, and renders the new "Approved By" metadata row.
- [ ] There is **no Mark Rejected button anywhere**. The only way to dispose of a refused approval is `Delete` (owner-only, Pending-only).
- [ ] `Edit` and `Delete` are owner-only; they remain available throughout `Pending` (including after Print) and disappear the moment status flips to `Approved`.
- [ ] `Print` opens the browser print dialog showing the voucher exactly as drawn in §4.1, with margins, fonts, and section order matching §4.2 and §4.3. The preview is **not blank** — the print template subtree is in the DOM and visible while the screen modal/page is hidden (see §4.6 implementation pattern).
- [ ] Settings → Approval Voucher Format changes are reflected in the print preview live, and surviving changes appear in subsequent prints.
- [ ] Changing signer count, labels, or order in Settings updates both the on-screen Signature Preview (§3.3 #8) and the printed voucher.
- [ ] No screen-only chrome (status pill, buttons, scrollbars, hover states) appears in the print output.
- [ ] `APPROVED` watermark prints only when the Settings toggle is on, and only on `Approved` records.
- [ ] KHR amounts render with `R` prefix everywhere (screen and print).

---

## 8. Open Questions / Future Work

- PDF export (server-side render of the same template) — same component, headless run. Not in this scope but the template must be authored so it can be reused.
- Multi-language: should the print template support Khmer captions alongside English? Out of scope for v1 of the new project.
- Bulk print (select N pending approvals → print all) — not in this scope.
