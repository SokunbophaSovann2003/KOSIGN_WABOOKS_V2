# Contact Detail Page — Design Concept Spec

> **Purpose**: Paste this entire document into the other project's prompt. It tells the receiving project exactly how to build the Contact Detail screen — concept, visual style, behavior, and the inline edit pattern. Build to this spec; if anything conflicts with the receiving project's existing patterns, surface the conflict before deviating.
>
> **Pair with**: [`contacts-inquiry-table-concept.md`](contacts-inquiry-table-concept.md) — the list page that links here on row click. This page reuses the same color tokens, typography rules, and component library.

---

## 0. The big picture

The Contact Detail screen shows everything about a single contact and lets the user **edit inline on the same page** (NOT a separate route). Edit mode is toggled via a `?edit=1` query param on the same URL. The page has:

- A page title row
- A **tab strip** (General Info | Documents) with the action cluster (MoC + Edit) on the right
- A **shared contact-identity header** (big name, dot-separated meta, AR/AP balances) that stays the same across tabs and switches into a 2-row editable form when in edit mode
- A **collapsible "Company Information"** section (gray-bar header with info icon + chevron) that flips between read-only `InfoRow` display and inline editable `EditRow` form
- A nested **"Person in Charge Info"** row at the bottom of Company Information (view mode) or **"Employee Info"** editable subtable (edit mode)
- A collapsible **"Activities"** section, shared across both tabs (rendered below `TabsContent`)
- A **Documents** tab with its own collapsible gray-bar section
- **Cancel / Save** buttons centered below the form, only visible in edit mode
- A small **"Registered: <date>"** caption at the bottom

The route is `/contacts/[id]`. Edit mode is `/contacts/[id]?edit=1` (same component, same URL — just adds a query param).

---

## 1. Page composition (top to bottom)

### 1.1 Outer container
- White full-bleed background: `<div className="bg-white -m-6 p-6 min-h-[calc(100vh-48px)]">` (negative margin breaks out of the dashboard padding so the white extends edge to edge).

### 1.2 Title row
- `<div className="border-b border-gray-200 pb-3 mb-3">`
- `<h1 className="text-[20px] font-bold text-gray-800 leading-tight">Contact Details</h1>`
- No back button (the browser back button + sidebar nav handle this).

### 1.3 Trashed banner (conditional)
- Only when `contact.isDeleted === true`.
- Container: `flex items-start gap-3 bg-amber-50 border border-amber-200 rounded px-4 py-3 mb-4`
- `<AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />`
- Text: `text-sm text-amber-800` — "This contact is in Trash. It is excluded from all transactions until restored."

### 1.4 Tab strip + action cluster
- Wrapper: `<Tabs defaultValue="general">`
- Inside Tabs:
  - `<div className="flex items-end justify-between border-b border-gray-200 mb-4">`
  - Left: `<TabsList className="bg-transparent p-0 h-auto rounded-none gap-0">` with two `<TabsTrigger>` ("General Info", "Documents"):
    ```tsx
    className="px-4 py-2 text-sm rounded-none
      data-[state=active]:bg-transparent
      data-[state=active]:shadow-none
      data-[state=active]:border-b-2
      data-[state=active]:border-[#0069B9]
      data-[state=active]:text-[#0069B9]
      data-[state=active]:font-semibold
      text-gray-500"
    ```
  - Right action cluster (`flex items-center gap-2 pb-3`), conditional:
    - **MoC Business Info** button (when not trashed, disabled if no MoC info): `variant="outline" size="sm" h-[30px]` + `<Search className="h-3.5 w-3.5 mr-1" />` + label.
    - **If trashed** → **Restore** button: `size="sm" h-[30px] bg-[#0069B9] hover:bg-[#0057A0]` + `<RotateCcw className="h-4 w-4 mr-1" />` + "Restore".
    - **Else if not edit mode** → **Edit** button: `variant="outline" size="sm" h-[30px]` + `<Pencil className="h-4 w-4 mr-1" />` + "Edit". On click: `router.replace('/contacts/[id]?edit=1')`.
    - **Else (edit mode)** → no button on the right (the Cancel/Save row at the bottom takes over).

### 1.5 Contact identity header (shared across tabs)
The block below the tab strip but inside `<Tabs>`. **Two completely different layouts depending on mode**.

#### View mode
- `<div className="mb-5">`
- Row 1: `<h2 className="text-[24px] font-bold text-gray-900 leading-tight mb-3">{companyNameKh || displayName}</h2>` — show Khmer name first if present.
- Row 2: `flex items-center justify-between gap-4 flex-wrap`
  - Left: dot-separated meta — `flex items-center flex-wrap gap-x-2 gap-y-1 text-sm text-gray-600`
    - `taxId` (if present) — `<span className="font-mono text-gray-700">`
    - `companyNameEn` (if present) — preceded by `<span className="text-gray-400 text-lg leading-none">•</span>`
    - `representative.nameEn` (if present) — same separator
    - tel display `"{code} {number}"` (if present) — same separator
  - Right (`flex items-center gap-3`):
    - **AR balance** button (when not trashed) — opens AR History modal
    - **AP balance** button (when not trashed) — opens AP History modal
    - **"In Trash" badge** (when trashed) — `<Badge variant="outline" className="text-xs bg-red-50 text-red-600 border-red-200">In Trash</Badge>`

AR/AP button shape:
```tsx
<button className="inline-flex items-center gap-1 text-sm text-[#0069B9] hover:underline">
  <span className="font-medium text-gray-600">AR</span>
  <span className="font-semibold">{currencySymbol}{balance.toFixed(2)}</span>
  <Search className="h-3 w-3 text-[#0069B9]" />
</button>
```
- `currencySymbol`: `"$"` for USD, `"R"` for KHR — **never use `₭`**.
- Use `toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })`.

#### Edit mode
- Replace the identity header with a 2-row form: `flex items-start gap-6 flex-wrap mb-5`
- Left form column: `flex-1 min-w-[600px] space-y-2`
  - **Row 1** — `grid grid-cols-[1fr_1fr_80px_180px] gap-2`:
    - Display Name `ClearInput` — placeholder "Please Enter a Contact"
    - Tax ID `ClearInput` — placeholder "Please Enter a Tax ID"
    - empty `<div />`
    - empty `<div />`
  - **Row 2** — same grid template, four cells:
    - Company Name (Khmer) `ClearInput className="font-khmer"` — placeholder "Please Enter Company Name in Khmer"
    - Company Name (English) `ClearInput` — placeholder "Please Enter Company Name in English"
    - Tel country code `Select` (uses `COUNTRY_CODES`, shows the dial code; dropdown shows `+855` style code + country name)
    - Tel number `Input` — placeholder `"12 888 9999"`
- Right column (when not trashed): same AR / AP balance buttons as view mode but stacked vertically — `flex flex-col gap-1 pt-2`.

### 1.6 ClearInput pattern (V1 "X to clear")
A reusable input wrapper used throughout the edit header. Shows a small circular gray "×" button on the right when the value is non-empty:
```tsx
function ClearInput({ value, onChange, placeholder, className }) {
  return (
    <div className="relative">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${value ? "pr-7" : ""} ${className ?? ""}`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-gray-300 text-white inline-flex items-center justify-center hover:bg-gray-400"
        >
          <span className="text-[10px] leading-none">×</span>
        </button>
      )}
    </div>
  )
}
```

---

## 2. Gray-bar collapsible section pattern (used 3 times: Company Info, Activities, Documents)

This is the signature V1 section header — reuse it everywhere on this page (and on the rest of the V1 clone). Built with shadcn `<Collapsible>`.

```tsx
<Collapsible open={open} onOpenChange={setOpen}>
  <CollapsibleTrigger asChild>
    <button className="w-full flex items-center justify-between bg-gray-100 hover:bg-gray-200 px-4 py-2 transition-colors">
      <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
        <Info className="h-4 w-4 text-[#0069B9]" />
        {sectionTitle}
      </div>
      {open
        ? <ChevronUp className="h-4 w-4 text-gray-500" strokeWidth={1.5} />
        : <ChevronDown className="h-4 w-4 text-gray-500" strokeWidth={1.5} />
      }
    </button>
  </CollapsibleTrigger>
  <CollapsibleContent className="pt-3 px-2">
    {/* section body */}
  </CollapsibleContent>
</Collapsible>
```

Notes:
- Bar background: `bg-gray-100` → hover `bg-gray-200`.
- Padding: `px-4 py-2`.
- Left icon: `<Info>` colored `text-[#0069B9]`.
- Section title: `text-sm font-medium text-gray-700`.
- Right chevron: `text-gray-500`, `h-4 w-4`, `strokeWidth={1.5}`.
- Default state: **open** for Company Info and Activities, **open** for Documents.

---

## 3. Company Information section (the main body)

This is the largest section. It lives inside `<TabsContent value="general">` and uses the gray-bar pattern above.

### 3.1 View-mode row pattern
```tsx
function InfoRow({ label, children }) {
  return (
    <div className="grid grid-cols-[180px_1fr] gap-4 py-2">
      <div className="text-sm text-gray-500 pt-0.5">{label}</div>
      <div className="text-sm text-gray-800">
        {children || <span className="text-gray-400">—</span>}
      </div>
    </div>
  )
}
```

### 3.2 Edit-mode row pattern
```tsx
function EditRow({ label, children }) {
  return (
    <div className="grid grid-cols-[180px_1fr] gap-4 py-2 items-center">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-sm">{children}</div>
    </div>
  )
}
```

### 3.3 Fields (order — same in both modes)

| Label | View shows | Edit shows |
|---|---|---|
| Company Name (ENG) | `companyNameEn` | `<Input>` `max-w-md` |
| Display Name | `displayName` | `<Input>` `max-w-md` |
| Type of Supplier | `typeLabels[typeOfSupplier]` (mapping in §6) | `<Select>` from `SUPPLIER_TYPES` |
| Address | `[line1, line2, city, country].filter(Boolean).join(", ")` | 4 inputs stacked: Address 1, Address 2 (Optional), then a `grid-cols-2 gap-2` row with City/State + Country |
| Category | comma-joined category names | `grid grid-cols-3 gap-y-2 gap-x-4 max-w-md` of checkbox + label (one per global category) — only rendered when `useContactCategories` flag is true |
| Account Info | `<bankCode> \| <bankName>` (look up `CAMBODIA_BANKS` by code) + small mono account no on the right | `grid-cols-[1fr_1fr] gap-2 max-w-2xl` of `<BankCombobox>` + `<Input>` placeholder "Account No" |
| Currency | `"KHR"` or `"USD"` | 2 radio buttons inline (`flex items-center gap-6`) — KHR / USD |
| Memo | `memo` text | `<Input>` `max-w-2xl` placeholder "Memo" |

### 3.4 Nested "Person in Charge Info" (view) / "Employee Info" (edit) row

This sits **inside** the Company Information section, as the **last row**, separated by a top border:
```tsx
<div className="grid grid-cols-[180px_1fr] gap-4 pt-3 mt-2 border-t border-gray-100">
  <div className="text-sm text-gray-500 pt-0.5">
    {isEditMode ? "Employee Info" : "Person in Charge Info"}
  </div>
  <div>{/* content */}</div>
</div>
```

#### View mode — flat inline rows
For each employee, one row of inline meta (`flex flex-wrap items-center gap-x-6 gap-y-1 text-sm`):
- Name — `text-gray-800 min-w-[100px]`
- Phone — `<Phone className="h-3 w-3 text-gray-400" />` + `{code} {number}` (gray-700)
- Email — `<Mail className="h-3 w-3 text-gray-400" />` + email (gray-700)
- Remarks — gray-600
- If `inChargeOfBilling` → `<User className="h-3 w-3 text-gray-400" />` + `<span className="font-semibold">TAX</span>` (text-xs)

#### Edit mode — editable subtable
Use a small dedicated `<EmployeeInfoTable>` component:
- Props: `{ employees: EmployeeRow[]; onChange: (rows: EmployeeRow[]) => void }`
- Row shape:
  ```ts
  interface EmployeeRow {
    name: string
    phone: { code: string; number: string }
    email: string
    remarks: string
    inChargeOfBilling: boolean
  }
  ```
- Columns: Name | Phone (code Select + number Input) | Email | Remarks | In Charge of Billing (checkbox) | Delete button (Trash2, disabled when only 1 row)
- Default phone code: `"+855"`
- Bottom button: "Add" with `<Plus />` adds an empty row
- Empty default when entering edit mode: one empty row.

---

## 4. Documents tab

`<TabsContent value="documents">` contains a gray-bar collapsible (default open) labeled "Documents" with a `<DocumentsTab mode="view">` body. The Documents component is its own concern — list, upload card, delete, etc. — but the **gray-bar wrapper around it must match** the pattern in §2.

---

## 5. Activities section (shared across tabs)

Rendered **after** `<TabsContent>` blocks but still inside `<Tabs>`, so it shows on both tabs:
```tsx
<Collapsible open={activitiesOpen} onOpenChange={setActivitiesOpen} className="mt-5">
  {/* gray bar — title "Activities" */}
  <CollapsibleContent className="pt-3 px-2">
    <ActivitiesTab contactId={id} readOnly={isTrashed} />
  </CollapsibleContent>
</Collapsible>
```

The Activities body is a timeline of events (created, updated, transactions, memos, etc.) — separate component, out of scope for this spec.

---

## 6. Bottom strip

- **Cancel / Save row** — only in edit mode, centered below all sections:
  ```tsx
  <div className="flex justify-center gap-3 mt-6 mb-4">
    <Button variant="outline" size="sm" className="h-[30px] px-10" onClick={handleCancel}>Cancel</Button>
    <Button size="sm" className="h-[30px] px-12 bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
  </div>
  ```
- **"Registered: <date>" caption** — always at the very bottom:
  ```tsx
  <div className="text-xs text-gray-400 pt-4 mt-4 border-t">
    Registered: {contact.registeredDate}
  </div>
  ```

---

## 7. Modals (overlays — not part of the layout)

The detail page mounts 3 modals; they live in component state, controlled by buttons elsewhere on the page:

| Modal | Triggered by | Purpose |
|---|---|---|
| `ArApHistoryModal` (type="AR") | AR balance button | Full table of AR transactions for this contact |
| `ArApHistoryModal` (type="AP") | AP balance button | Full table of AP transactions for this contact |
| `ViewLocalCompanyModal` | "MoC Business Info" button (only when `contact.mocBusinessInfo` exists) | Read-only display of cached Ministry of Commerce data |

Modal styling is the project's standard shadcn `<Dialog>` — no special treatment required here.

---

## 8. State & interaction logic

### 8.1 Mode detection
```ts
const searchParams = useSearchParams()
const isEditMode = searchParams.get("edit") === "1"
```

### 8.2 Edit form state
A flat list of `useState` hooks for every editable field. **Hydrate them in a `useEffect` keyed on `[contact, isEditMode]`** — when entering edit mode, copy current `contact.*` values into the form state. Do NOT lift them out of edit mode (state is allowed to go stale because the next entry re-hydrates).

### 8.3 Enter edit mode
- Click "Edit" → `router.replace('/contacts/[id]?edit=1')`. Same component, no remount, no navigation flash.

### 8.4 Cancel
- `router.replace('/contacts/[id]')` — drops the query param.

### 8.5 Save
- Call `updateContact(id, payload)` with the form state shape.
- On success:
  - `queryClient.invalidateQueries({ queryKey: ["contact", id] })`
  - `queryClient.invalidateQueries({ queryKey: ["contacts"] })`
  - `toast.success("Contact updated successfully")`
  - `router.replace('/contacts/[id]')` (exit edit mode)
- On failure: `toast.error("Failed to update contact")`.
- Filter `employeeInfo` to drop completely empty rows: `e.name?.trim() || e.phone?.number?.trim() || e.email?.trim()`.

### 8.6 Restore (trashed contacts)
- Show confirm dialog "Would you like to restore this contact?"
- On confirm → call API → toast `"{displayName} restored to Contacts Inquiry"` → `router.push('/contacts')`.

### 8.7 Supplier type mapping
```ts
const typeLabels = {
  taxable_person: "Taxable Person",
  non_taxable: "Non-Taxable Person",
  overseas_company: "Overseas Company",
}
```

### 8.8 Bank lookup
- `CAMBODIA_BANKS` is a static list of `{ code, name }`.
- Display: `{known.code} | {known.name}` when found; otherwise fall back to raw `accountId`.

---

## 9. Visual tokens (must match the table spec)

This page uses the same tokens as `contacts-inquiry-table-concept.md`. Restated for completeness:

| Token | Hex | Use |
|---|---|---|
| Primary blue | `#0069B9` | Active tab underline, Edit button focus, Save button bg, AR/AP links, Info icon, Add buttons |
| Primary blue hover | `#0057A0` | Primary button hover |
| Heading | `#1f2937` (gray-800) | Page titles, large display name |
| Body | `#374151` (gray-700) | Default text |
| Label | `#6b7280` (gray-500) | InfoRow / EditRow left labels |
| Placeholder dash | `#9ca3af` (gray-400) | InfoRow empty value fallback (`—`) |
| Gray bar bg | `gray-100` (`#f3f4f6`) | Section header bg |
| Gray bar hover | `gray-200` | Section header hover |
| Border line | `gray-100` | Nested-row top divider, footer divider |
| Trashed amber | `bg-amber-50 border-amber-200 text-amber-800`, icon `text-amber-500` | Trashed banner |
| In-Trash badge | `bg-red-50 text-red-600 border-red-200` | Right-side badge when trashed |

**Typography**:
- Page title: `text-[20px] font-bold text-gray-800`
- Display name (view): `text-[24px] font-bold text-gray-900`
- Section title (gray bar): `text-sm font-medium text-gray-700`
- InfoRow / EditRow label: `text-sm text-gray-500`
- InfoRow value: `text-sm text-gray-800`
- Meta dot separator: `text-gray-400 text-lg leading-none` for the `•`
- Captions / footer: `text-xs text-gray-400`
- Currency uses `R` for KHR, `$` for USD. Never `₭`.

---

## 10. Data shape

```ts
interface Contact {
  id: string
  displayName: string
  companyNameEn: string
  companyNameKh?: string
  taxId?: string
  typeOfSupplier: "taxable_person" | "non_taxable" | "overseas_company"
  representative: { nameEn?: string; nameKh?: string }
  tel: { code: string; number: string }
  address: { line1?: string; line2?: string; city?: string; country?: string }
  categories: string[]
  accountInfo: { accountId?: string; accountNo?: string }
  currency: "KHR" | "USD"
  memo?: string
  employeeInfo: EmployeeRow[]
  mocBusinessInfo?: { /* ministry of commerce snapshot — read-only */ }
  registeredDate: string
  lastUpdate?: string
  isDeleted?: boolean
}
```

API calls used:
```ts
getContact(id: string): Promise<Contact>
updateContact(id: string, payload: Partial<Contact>): Promise<Contact>
softDeleteContact(id: string): Promise<void>   // (only from the list page)
restoreContact(id: string): Promise<void>       // (Restore button)
```

Balance helpers:
```ts
computeArBalance(contactId: string, currency: "KHR" | "USD"): number
computeApBalance(contactId: string, currency: "KHR" | "USD"): number
```

---

## 11. State management & data fetching

- **React Query** for the contact:
  ```ts
  const { data: contact, isLoading } = useQuery({
    queryKey: ["contact", id],
    queryFn: () => getContact(id),
  })
  ```
- Categories from a global store (`useCategoryStore`) so the checkbox grid and view-mode labels share the same source of truth.
- Invoice settings from a store (`useInvoiceSettingsStore`) — `useContactCategories` flag gates the Category field's visibility.
- Confirm dialog from a global store (`useConfirmStore.show()`).
- All form fields are flat `useState` — hydrated on edit mode enter.

---

## 12. Required dependencies

- `@tanstack/react-query` — fetching
- `next/navigation` — `useParams`, `useRouter`, `useSearchParams`
- `lucide-react` — `Pencil`, `RotateCcw`, `AlertTriangle`, `Phone`, `Mail`, `Search`, `Info`, `ChevronUp`, `ChevronDown`, `User`, `Plus`, `Trash2`
- shadcn/ui — `Button`, `Badge`, `Input`, `Checkbox`, `Select`, `Tabs`, `Collapsible`, `Skeleton`, `Dialog` (modals)
- `sonner` — toasts
- Tailwind CSS

---

## 13. Loading state

```tsx
if (isLoading) {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-96 w-full" />
    </div>
  )
}
```

If contact is null after loading: centered `<div className="text-center py-12 text-gray-500">Contact not found</div>`.

---

## 14. Out of scope (do NOT build as part of this page)

- The Documents tab body (`<DocumentsTab>`) — separate component
- The Activities timeline (`<ActivitiesTab>`) — separate component
- AR / AP history modals — separate components
- MoC Business Info modal — separate component
- The Bank combobox — separate shared component
- Memo side panel — opens from the list page, not this one
- Print / Export — not present on this page

---

## 15. Acceptance checklist

When done, the detail page must satisfy all of these:

- [ ] Same URL switches between view and edit modes via `?edit=1` (no route change, no remount).
- [ ] Title row matches: `Contact Details` in `text-[20px] font-bold text-gray-800`.
- [ ] Trashed contacts show the amber banner and have "Restore" instead of "Edit".
- [ ] Tab strip has an active underline in `#0069B9` and shows MoC + Edit buttons on the right at `pb-3` baseline.
- [ ] View-mode header: large display name (Khmer preferred), then dot-separated meta with `•` separators in `gray-400 text-lg`.
- [ ] AR/AP balance buttons use `currencySymbol` ("$" or "R"), 2 decimal places, with a small Search icon.
- [ ] Edit-mode header: 2-row grid `[1fr_1fr_80px_180px]`, ClearInput components with the round gray "×" clear affordance.
- [ ] Gray-bar collapsible section header used identically for Company Info, Activities, and Documents. Blue `<Info>` icon left, chevron right.
- [ ] InfoRow / EditRow share the same `grid-cols-[180px_1fr]` layout — view and edit are visually aligned.
- [ ] Person in Charge Info appears as the LAST row inside Company Info, separated by a top border, label changes to "Employee Info" in edit mode.
- [ ] Activities is rendered BELOW the `TabsContent` blocks, so it shows on both tabs.
- [ ] Cancel/Save row is centered, only visible in edit mode.
- [ ] Save invalidates both `["contact", id]` and `["contacts"]` queries.
- [ ] "Registered: <date>" caption is the very last element, separated by a top border.
- [ ] All color tokens, font weights, and spacings from §9 match.
