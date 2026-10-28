# Contacts Inquiry Table — Design Concept Spec

> **Purpose**: Paste this entire document into the other project's prompt. It tells the receiving project exactly how to build the Contacts Inquiry table screen — concept, visual style, behavior, and ready-to-use column definitions. Build to this spec; if anything conflicts with the receiving project's existing patterns, surface the conflict before deviating.

---

## 0. The big picture

The Contacts Inquiry screen is a list page modeled 1:1 on WABOOKS V1. The screen has three stacked sections inside a single page: a **title row**, a **toolbar row**, and a **bordered container that holds both the table and its pagination**. The table is built on TanStack Table, has a sticky header, sticky left/right columns, internal horizontal+vertical scrolling, configurable column visibility/order (persisted to `localStorage`), bulk selection, and row click navigation.

The same table component must be generic enough to reuse on every list screen (Sales, Expenses, Banking, Reports, etc.) — do not hard-code anything contacts-specific into the table primitive.

---

## 1. Page composition (top to bottom)

### 1.1 Title row
- Container: `flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200`
- Left: page title — `<h1 className="text-[20px] font-bold text-gray-800 leading-tight">Contacts</h1>`
- Right action cluster (`flex items-center gap-1.5`), in this exact order:
  1. **ViewSetting** icon button (column visibility + reorder popover)
  2. **Excel/Export** icon button — `<FileSpreadsheet className="h-4 w-4 text-[#107C41]" />`
  3. **Print** icon button — `<Printer className="h-4 w-4" />`
  4. **Add** primary button — `bg-[#0069B9] hover:bg-[#0057A0] h-[30px] px-6 text-sm font-bold`, **text only, no icon**
  5. **Upload** primary button — same style as Add
- Icon buttons are `variant="outline" size="icon" className="h-[30px] w-8"`.

### 1.2 Toolbar row
- Container: `flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1` (no border)
- Left — bulk action buttons (`flex items-center gap-1`), always visible, disabled until rows are selected:
  - **Copy** — `<Copy className="h-3.5 w-3.5 mr-1" />` + label. Enabled only when exactly 1 row is selected.
  - **Set Category** — `<Tag className="h-3.5 w-3.5 mr-1" />` + label. Enabled when ≥1 row selected.
  - **Delete** — `<Trash2 className="h-3.5 w-3.5 mr-1" />` + label. Text color `text-[#CB0D0D]`, hover bg `hover:bg-red-50`. Enabled when ≥1 row selected.
  - Each button: `variant="ghost" size="sm" className="h-[30px] px-2 text-xs text-gray-700 hover:text-gray-900 disabled:text-gray-400"`
  - When selection exists, append: `<span className="ml-2 text-xs text-gray-500">{count} selected</span>`
- Right — search input, `placeholder="Name, Memo"`, `className="w-64"`.

### 1.3 Table container (table + pagination share the same border)
- Outer: `<div className="rounded-md border bg-white overflow-hidden">`
- Inside, render the DataTable with `borderless` prop (so it doesn't double up borders), then the V1 pagination strip below it.

---

## 2. Visual tokens (must match exactly)

### 2.1 Colors
| Token | Hex | Where used |
|---|---|---|
| Primary blue | `#0069B9` | Top nav, primary buttons, current page in pagination, links, "Add" text in empty state |
| Primary blue hover | `#0057A0` | Primary button hover |
| Danger red | `#CB0D0D` | Delete button text, error counters |
| Excel green | `#107C41` | Excel/Export icon, Complete counters |
| Body text | `#374151` (gray-700) | Default body color (set globally in `globals.css`) |
| Heading / sidebar | `#1f2937` (gray-800) | Page titles, table data |
| Tertiary metadata | `#6b7280` (gray-500) | Counts, timestamps, captions |
| Row hover bg | `#f2f9ff` | Body row hover |
| Selected row bg | `#EBF7FF` | Body row `data-state="selected"` |
| Header bg | `#f0f1f3` | Sticky table header cells |
| Sticky header bg | `#ecedef` | Sticky-column header cells (slightly darker so they read as pinned) |
| Pink accent | `pink-500` | Memo icon when count > 0, avatar bg |

### 2.2 Typography
- Font stack: **Inter + Noto Sans Khmer** (load both, Khmer is non-negotiable).
- Global letter-spacing: `-0.03em`. **Reset to normal inside tables** (`table { letter-spacing: normal; }`).
- Minimum **14px (`text-sm`)** for any user-facing content.
- `text-xs` (12px) **only** for tertiary content: table data, counts, timestamps, captions next to icons.
- Form labels: 14px / weight 500.
- Sidebar nav, table headers, section titles: 14px / weight 600–700.
- Table data cells: 12px (`text-xs`) / weight 400 / color `#1f2937` (gray-800) for primary text, `#6b7280` (gray-600) for secondary.

### 2.3 Spacing & sizing
- Icon buttons: `h-[30px]`, `w-8` (for icon-only) or `px-6` (for text)
- Primary buttons: `h-[30px] px-6 text-sm font-bold`
- Table header cells: `h-11 px-2`
- Table body cells: `px-2 py-3 align-middle`
- Row dividers: `border-b border-gray-100`
- Pagination strip: `px-2 py-2 border-t border-gray-100`

---

## 3. Table component contract

Build a generic `<DataTable>` component on **TanStack Table** (`@tanstack/react-table`).

### 3.1 Props
```ts
interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  onRowClick?: (row: TData) => void
  pageSize?: number
  searchKey?: string
  searchValue?: string
  rowSelection?: Record<string, boolean>
  onRowSelectionChange?: (selection: Record<string, boolean>) => void
  columnVisibility?: VisibilityState
  onColumnVisibilityChange?: (visibility: VisibilityState) => void
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  /** Skip the outer rounded border (parent already has one) */
  borderless?: boolean
  emptyState?: React.ReactNode
  /** Optional <tfoot> rendered inside the same <table> so cells align */
  tableFooter?: React.ReactNode
}
```

### 3.2 Column meta (attach to `ColumnDef.meta`)
```ts
interface ColumnMeta {
  minWidth?: string       // e.g. "220px" — applied as both minWidth and width
  sticky?: "left" | "right"
  stickyOffset?: string   // e.g. "0px", "40px"
  noWrap?: boolean        // default true; cells get whitespace-nowrap
}
```

### 3.3 Behavior requirements
- **Features enabled**: sorting, column visibility, column filters, row selection, pagination.
- **Controlled+uncontrolled**: every state (sorting, visibility, selection) accepts an external value + change handler; falls back to internal `useState` when omitted.
- **Sticky header** — header row stays visible while body scrolls.
- **Internal scroll** — the *table wrapper* scrolls (both axes), the page does not. Use `overflow-auto` on the wrapper and `min-h-0 flex-1` so it fills available height. Wrapper class: `overflow-auto flex-1 min-h-0`. Inner table: `<table style={{ minWidth: "max-content" }}>`.
- **Sticky columns** — when `meta.sticky` is set, apply `position: sticky` + `left/right: stickyOffset` + `z-index: 20` (cells) or `40` (header intersections). Sticky cells need a solid background (`bg-white`) so other cells scroll behind them. On hover/selected the sticky background must swap to match: `group-hover:bg-[#f2f9ff] group-data-[state=selected]:bg-[#EBF7FF]`.
- **Right-edge scroll shadow** — when horizontal overflow exists AND not scrolled to end, render an absolute-positioned gradient strip on the right edge (`linear-gradient(to right, transparent, rgba(0,0,0,0.06))`, `w-8 z-50 pointer-events-none`). Detect with `scroll` listener + `ResizeObserver`.

### 3.4 Header markup
```tsx
<th
  className={cn(
    "h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#f0f1f3]",
    "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
    // whitespace-nowrap unless meta.noWrap === false
    // sticky columns get bg-[#ecedef] instead of bg-[#f0f1f3]
  )}
  style={{ position: "sticky", top: 0, zIndex: meta.sticky ? 40 : 30, /* + sticky left/right */ }}
>
```

### 3.5 Row markup
```tsx
<tr
  className={cn(
    "group border-b border-gray-100 transition-colors",
    "hover:bg-[#f2f9ff] data-[state=selected]:bg-[#EBF7FF]",
    onRowClick && "cursor-pointer"
  )}
  data-state={row.getIsSelected() && "selected"}
  onClick={() => onRowClick?.(row.original)}
>
  <td className={cn(
    "px-2 py-3 align-middle text-xs text-gray-700",
    "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
    // whitespace-nowrap by default
    // sticky cells: bg-white group-hover:bg-[#f2f9ff] group-data-[state=selected]:bg-[#EBF7FF]
  )}>
```

### 3.6 Empty state
Two-line centered text inside a tall cell (`h-48 text-center text-sm text-gray-500`):
> No contacts found.
> Click **Add** button in the upper right and register your contacts.

The word "Add" is colored `#0069B9`. Allow override via `emptyState` prop.

### 3.7 Loading state
Render the same table shell with a fixed border + a 5-row skeleton:
- Header cells: `<Skeleton className="h-4 w-24" />`
- Body cells: `<Skeleton className="h-4 w-full" />`
- 5 rows total.

### 3.8 Sort header pattern
Sortable columns show a small bidirectional arrow next to the label:
```tsx
function SortHeader({ column, label }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 text-xs font-bold text-gray-700 hover:text-gray-900"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      {label}
      <ArrowUpDown className="h-3 w-3 text-gray-400" />
    </button>
  )
}
```

---

## 4. Pagination (V1 style, lives inside the table border)

A single row split into three regions: `flex items-center justify-between px-2 py-2 border-t border-gray-100`.

### 4.1 Left — page size dropdown
- `<Select>` (shadcn), `h-7 w-[60px] text-xs`
- Options: `10`, `15`, `20`, `50`, `100`
- Default `15`

### 4.2 Center — numbered pagination
- `<<` (first) — `ChevronsLeft`, disabled at page 1
- `<` (prev) — `ChevronLeft`, disabled at page 1
- Up to **9** numbered page buttons around current page
- `>` (next) — `ChevronRight`, disabled at last page
- `>>` (last) — `ChevronsRight`, disabled at last page

Page button styles:
- Default: `h-[30px] min-w-[28px] px-2 rounded text-xs text-gray-700 hover:bg-gray-100`
- Current: `bg-[#0069B9] text-white font-bold`
- Arrow buttons: `h-[30px] w-7 rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed`

### 4.3 Right — spacer
A `w-[60px]` empty div to balance the layout (mirrors the left dropdown width).

---

## 5. ViewSetting (column visibility + reorder)

- Triggered by the first icon button in the title row's action cluster.
- Popover containing:
  - A checklist of all configurable columns (toggle visibility)
  - Drag handles to reorder
  - Apply / Reset buttons
- Persist visibility **and** order to `localStorage` under a key scoped to the screen (e.g., `contacts:viewSettings`).
- Wire externally: the table receives `columnVisibility` + `onColumnVisibilityChange` props; the parent holds the state and writes to localStorage.
- The column build function takes the saved view-setting array and outputs columns in the saved order, filtering out invisible ones.

---

## 6. Column definitions for Contacts Inquiry

Render order: **`select` → configurable (in ViewSetting order, only visible) → `actions`**.

### 6.1 Fixed: select column (always first, sticky left)
```ts
{
  id: "select",
  header: <Checkbox (select all on page)>,
  cell:   <Checkbox (toggle row, e.stopPropagation())>,
  enableSorting: false,
  enableHiding: false,
  size: 40,
  meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
}
```

### 6.2 Configurable columns

| id | Header label | Field / accessor | Sortable | Sticky | minWidth | Cell render notes |
|---|---|---|---|---|---|---|
| `companyName` | Company Name | `companyNameEn` | yes | **left @ 40px** | 160px | `text-xs text-gray-800 truncate max-w-[200px]` + `title=` for full value |
| `displayName` | Name | `displayName` | yes | no | 110px | `text-xs text-gray-800` |
| `taxId` | Tax ID | `taxId` | yes | no | 115px | `text-xs text-gray-600 font-mono`, fallback `-` |
| `representative` | Representative | `representative.nameEn \|\| representative.nameKh` | yes | no | 105px | `text-xs text-gray-600`, fallback `-` |
| `tel` | TEL | `tel.code + " " + tel.number` | yes | no | 110px | `text-xs text-gray-600` |
| `picInfo` | PIC Info | `picName` | yes | no | 120px | `text-xs text-gray-700`, fallback `-` |
| `lastUpdate` | Last Update | `lastUpdate` | yes | no | 90px | `text-xs text-gray-600`, format `dd-MM-yyyy` |
| `registerDate` | Register Date | `registeredDate` | yes | no | 90px | `text-xs text-gray-600`, format `dd-MM-yyyy` |
| `typeOfSupplier` | Type of Supplier | `typeOfSupplier` | yes | no | 130px | Map: `taxable_person → "Taxable Person"`, `non_taxable → "Non-Taxable Person"`, `overseas_company → "Overseas Company"` |
| `email` | Email | `email` | yes | no | 140px | `text-xs text-gray-600 truncate max-w-[180px]` + `title=`, fallback `-` |

**Default ViewSetting state** (all visible, this order):
`companyName, displayName, taxId, representative, tel, picInfo, lastUpdate, registerDate, typeOfSupplier, email`

### 6.3 Fixed: actions column (always last, sticky right)
```ts
{
  id: "actions",
  header: "",  // no label
  cell: <div className="flex items-center justify-end gap-0.5">
    <MemoIconButton />          // sticky note icon + count badge
    <LocationPopoverButton />   // map pin icon + popover with address
    <NewTransactionMenu />      // round blue [+] dropdown
  </div>,
  enableSorting: false,
  enableHiding: false,
  meta: { minWidth: "100px", sticky: "right", stickyOffset: "0px" },
}
```

#### 6.3.1 Memo icon button
- `<StickyNote />` icon
- When memo count is 0: `text-gray-400`
- When count > 0: `text-pink-500` + a small badge (`absolute -top-0.5 -right-0.5 h-3.5 min-w-[14px] rounded-full bg-pink-500 px-1 text-[9px] font-medium text-white`)
- Click stops propagation, opens MemoPanel side sheet for the contact.

#### 6.3.2 Location popover button
- `<MapPin />` icon, `text-gray-500`
- Click stops propagation, opens a popover (`side="bottom" align="end" w-80 p-4`) showing:
  - Full address (line1, line2, city, country joined with `, `)
  - Footer with `Update: dd-MM-yyyy HH:mm:ss` on the left
  - "View Map" link on the right (opens `https://www.google.com/maps/search/?api=1&query=<urlencoded address>` in new tab)

#### 6.3.3 New transaction dropdown
- Trigger: `<button>` with `<Plus className="h-3 w-3" strokeWidth={3} />`, styled as `h-5 w-5 rounded-full bg-[#0069B9] text-white hover:bg-[#0057A0]`
- Click stops propagation. Dropdown items (each with a `text-gray-500` lucide icon):
  - Commercial Invoice — `Receipt`
  - Tax Invoice — `ReceiptText`
  - New Bill — `Briefcase`
  - New Quotation — `FileText`
  - New Purchase Order — `ClipboardList`

---

## 7. Data shape

```ts
interface Contact {
  id: string
  displayName: string
  companyNameEn: string
  companyNameKh?: string
  taxId?: string
  representative: { nameEn?: string; nameKh?: string }
  tel: { code: string; number: string }
  picName?: string
  email?: string
  typeOfSupplier: "taxable_person" | "non_taxable" | "overseas_company"
  lastUpdate?: string         // ISO datetime
  registeredDate?: string     // ISO datetime
  address: { line1?: string; line2?: string; city?: string; country?: string }
}
```

Server contract:
```ts
getContacts({ page, pageSize, search, categoryId? })
  : Promise<{ data: Contact[]; total: number }>
```

---

## 8. Interactions

- **Row click** → navigate to `/contacts/[id]` (detail page). Sticky checkbox column stops propagation so toggling selection doesn't navigate. All action-column buttons stop propagation too.
- **Copy** (bulk action, requires exactly 1 selected) → navigate to `/contacts/add?copyFrom=<id>`.
- **Set Category** (bulk action, ≥1 selected) → open modal that lets the user assign one or more categories to all selected contacts. On apply: `setContactCategories(ids, categoryIds)` → invalidate `["contacts"]` query → clear selection.
- **Delete** (bulk action, ≥1 selected) → show confirm dialog ("Do you want to move the N selected contact(s) to Trash?") → soft-delete each in parallel → invalidate query → clear selection → toast `"N contact(s) moved to Trash"`.
- **Export (Excel)** → fetch all matching contacts (`pageSize: 100000`) under current search+category filter → write `Contacts Inquiry_<ddMMyyyy>.xlsx` (use `xlsx` / `exceljs`).
- **Print** → fetch all matching → render an A4-portrait HTML page with the same visible columns (respect ViewSetting) and `window.print()`.

---

## 9. State management & data fetching

- **React Query** (`@tanstack/react-query`) for the list:
  ```ts
  useQuery({
    queryKey: ["contacts", { page, pageSize, search, categoryId }],
    queryFn: () => getContacts({ page, pageSize, search, categoryId }),
  })
  ```
- **URL state** — `categoryId` lives in the URL (`?category=<id>`) via `useSearchParams`. Page, pageSize, search, selection live in component state.
- **Selection** — `rowSelection: Record<string, boolean>` keyed by row index. Cleared after bulk operations succeed.
- **ViewSetting persistence** — `loadViewSetting()` reads from `localStorage` on mount; updates write back on every change.

---

## 10. Required dependencies

- `@tanstack/react-table` — table primitive
- `@tanstack/react-query` — data fetching
- `lucide-react` — icons (`FileSpreadsheet`, `Printer`, `Copy`, `Tag`, `Trash2`, `ChevronLeft`, `ChevronRight`, `ChevronsLeft`, `ChevronsRight`, `ArrowUpDown`, `StickyNote`, `MapPin`, `Plus`, `Receipt`, `ReceiptText`, `Briefcase`, `FileText`, `ClipboardList`)
- shadcn/ui — `Button`, `Checkbox`, `Select`, `Popover`, `DropdownMenu`, `Skeleton`, `Badge`
- `date-fns` — date formatting
- `sonner` — toast notifications
- Tailwind CSS — utility classes

---

## 11. Out of scope (do NOT build as part of the table)

- Category sidebar tree — separate component
- Add / Edit Contact form — separate route
- Bulk Upload — separate route, has its own pattern
- Trash view — separate route
- Detail page — separate route
- Print/Export implementations — entry points only live in the title row

---

## 12. Acceptance checklist

When done, the table must satisfy all of these:

- [ ] Title row, toolbar row, and bordered table+pagination container match section 1 exactly.
- [ ] Header row sticks to top while body scrolls.
- [ ] Checkbox column sticks left at offset 0px.
- [ ] Company Name column sticks left at offset 40px.
- [ ] Actions column sticks right at offset 0px.
- [ ] Sticky columns keep solid bg behind them on scroll; bg swaps to `#f2f9ff` on hover and `#EBF7FF` when selected.
- [ ] Right-edge scroll shadow appears only when more content is hidden to the right.
- [ ] Row click navigates; checkbox + action buttons do not trigger navigation.
- [ ] Bulk action buttons are visible at all times but disabled until selection exists; Copy is enabled only with exactly 1 selection.
- [ ] Selection count appears next to bulk actions when ≥1 row is selected.
- [ ] Pagination strip is inside the table border (no double border between table and pagination).
- [ ] Page-size dropdown left, numbered pages center, spacer right.
- [ ] Current page button is solid `#0069B9` with white bold text.
- [ ] ViewSetting popover toggles visibility, reorders columns, and persists to `localStorage`.
- [ ] Empty state renders the V1 copy with "Add" in `#0069B9`.
- [ ] Loading state renders 5 skeleton rows.
- [ ] Table data is 12px (`text-xs`); everything else honors the 14px minimum.
- [ ] Letter-spacing is `-0.03em` globally but `normal` inside tables.
- [ ] Inter + Noto Sans Khmer are loaded.
- [ ] All colors from section 2.1 match exactly.
