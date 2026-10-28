# Top Header (TopNav) — Design Concept Spec

> **Purpose**: Paste this entire document into the other project's prompt. It tells the receiving project exactly how to build the dark-blue top navigation bar — the WABOOKS logo, primary tabs, and the right-side action cluster (Manual, Notifications, Language, User menu).
>
> **Pair with**: [`contacts-inquiry-table-concept.md`](contacts-inquiry-table-concept.md) and [`contact-detail-concept.md`](contact-detail-concept.md). The header is a global layout element that appears on every authenticated page (and is fixed to the top of the viewport).

---

## 0. The big picture

The header is a **fixed, full-width, 48px-tall dark-blue strip** at the top of every authenticated page. It contains:

1. **Logo block** on the far left (`WABOOKS` wordmark, 220px wide), clickable, navigates to `/`.
2. **Primary nav tabs** in the middle: Contacts → Sales/Expenses → Banking → Reports → Settings → Board. Each tab has an icon + label; the active tab is a full-height white pill, all other tabs are **solid white** text + icon on the blue background.
3. **Right action cluster** flush right: Manual link → Notifications bell with badge → Language globe → vertical divider → User menu (name + circular pink avatar with initials).

The header sits ABOVE the sidebar (the sidebar uses `top-12 h-[calc(100vh-48px)]` to live below the header without an 8px gap).

The strip is **48px tall** — not 56. The sidebar offset MUST match.

### ⚠️ Critical contrast rule

Inactive nav tabs and the Manual label sit directly on the **`#0069B9` blue background**. Their text and icons MUST be **solid `#FFFFFF`** — **never** `text-white/40`, `text-white/60`, `text-blue-100`, `text-blue-200`, or any opacity modifier. Faded white-on-blue collapses to a low-contrast wash that fails WCAG and reads as "disabled" — it is the #1 mistake when cloning this header. **Solid white only.** Hover is allowed to dim the *background* (`hover:bg-white/10`) but never the *text*.

---

## 1. Container

```tsx
<header className="fixed top-0 left-0 right-0 z-50 flex items-stretch h-12 bg-[#0069B9] text-white">
```

- Fixed positioning, full-width, `z-50` so it sits above the sidebar.
- `flex items-stretch` — children fill the full 48px height so the active-tab white pill bleeds top-to-bottom (no margin, no gap).
- Background: **`#0069B9`** (the primary brand blue). Solid color, no gradient, no shadow.
- Default text color: **solid white** (`text-white` = `#FFFFFF`). Inherits down to all children unless explicitly overridden.

---

## 2. Logo block (far left)

```tsx
<div
  className="flex items-center justify-center w-[220px] shrink-0 cursor-pointer select-none"
  onClick={() => router.push("/")}
>
  <span className="font-black text-[22px] tracking-tight leading-none text-white">
    <span style={{ fontStyle: "italic", letterSpacing: "-0.04em" }}>WA</span>
    <span style={{ fontWeight: 700, letterSpacing: "-0.01em" }}>BOOKS</span>
  </span>
</div>
```

- Fixed width **220px** (matches the sidebar width exactly — they line up).
- Wordmark is two spans: `WA` is italic with tighter letter-spacing (`-0.04em`), `BOOKS` is upright (`weight 700`, letter-spacing `-0.01em`). Both **solid white**. `font-black` outer wrapper at `22px`.
- Whole block is clickable, no underline, `cursor-pointer`, `select-none`.

If you rebrand, the principle is: tight wordmark, ~22px, solid white on `#0069B9`. The italic-then-upright split is the signature.

---

## 3. Primary nav tabs (middle)

```tsx
<nav className="flex items-stretch flex-1 min-w-0">
  {topNavItems.map((item) => {
    const isActive = activeMenu === item.menu
    const Icon = item.icon
    return (
      <button
        key={item.menu}
        onClick={() => router.push(item.defaultHref)}
        className={cn(
          "flex items-center gap-1.5 px-4 text-[15px] font-bold transition-colors whitespace-nowrap",
          isActive
            ? "bg-white text-[#0169B9]"
            : "text-white hover:bg-white/10"   // ← MUST be solid text-white
        )}
        style={{ fontFamily: "Inter, sans-serif" }}
      >
        {Icon && (
          <Icon
            className={cn(
              "h-[22px] w-[22px] shrink-0",
              isActive ? "text-[#0169B9]" : "text-white"  // ← MUST be solid text-white
            )}
          />
        )}
        {label}
      </button>
    )
  })}
</nav>
```

### 3.1 Tab list (order matters — V1 fixed order)

| Order | Menu key | Label | Icon (lucide) | Default href |
|---|---|---|---|---|
| 1 | `contacts` | Contacts | `Users` | `/contacts` |
| 2 | `sales-expenses` | Sales/Expenses | `Receipt` | `/sales-expenses/invoice` |
| 3 | `banking` | Banking | `CreditCard` | `/banking/cash-book` |
| 4 | `reports` | Reports | `BarChart3` | `/reports/overall` |
| 5 | `settings` | Settings | `Settings` | `/settings/company` |
| 6 | `board` | Board | `LayoutGrid` | `/board/approval` |

**Important**: `Settings` is the **5th** tab and `Board` is the **6th** (last). Do not flip them.

### 3.2 Active state

- Background: solid **`white`**.
- Text color: **`#0169B9`** (slightly different from the header's `#0069B9` — keep this distinct; this hex is intentional).
- Icon color: same `#0169B9`.
- Font: `text-[15px] font-bold`, Inter.
- Padding: `px-4`.
- The pill fills the **entire 48px height** with no margin and no rounded corners — it visually "cuts" the blue strip from top to bottom.

### 3.3 Inactive state — **MUST be solid white**

- Text color: **`text-white` = `#FFFFFF`**. No opacity. No `text-white/80`. No `text-blue-100`.
- Icon color: **`text-white` = `#FFFFFF`**. Same rule.
- Hover: **background** becomes `white/10` (`rgba(255,255,255,0.1)`). The **text and icon stay solid white** during hover — do not fade them.
- Focus: keep solid white text; use a subtle ring if needed (`focus-visible:ring-1 ring-white/40`).

❌ **Do not** use any of these for inactive tabs:
- `text-white/40`, `text-white/50`, `text-white/60`, `text-white/70`, `text-white/80`, `text-white/90`
- `text-blue-100`, `text-blue-200`, `text-sky-100`, `text-slate-200`
- `opacity-60`, `opacity-70`, `opacity-80` on the tab button
- Any `color` style that resolves to less than `#FFFFFF`

If the inactive label looks faint or "blue on blue" in the browser, the contrast rule has been violated — go fix the class.

### 3.4 Same rule applies to icons

The lucide icon inside each inactive tab is also `text-white` (solid). Lucide icons inherit `currentColor` by default, so as long as the parent button is `text-white` and you don't override the icon with an opacity class, it'll render correctly. If you're explicitly setting an icon class, set it to `text-white` — not a tinted variant.

### 3.5 Active detection

Map current `pathname` → which menu it belongs to:
```ts
function detectMenuFromPath(pathname: string): MainMenu {
  if (pathname.startsWith("/contacts")) return "contacts"
  if (
    pathname.startsWith("/sales-expenses") ||
    pathname.startsWith("/sales") ||
    pathname.startsWith("/expenses")
  ) return "sales-expenses"
  if (pathname.startsWith("/banking")) return "banking"
  if (pathname.startsWith("/reports")) return "reports"
  if (pathname.startsWith("/settings")) return "settings"
  if (pathname.startsWith("/board")) return "board"
  return "contacts"  // default
}
```

### 3.6 i18n

Each tab supports a translation key:
- `nav.contacts`, `nav.salesExpenses`, `nav.banking`, `nav.reports`, `nav.settings`, `nav.board`
- The component reads via `useTranslation()` → `t(item.labelKey)` and falls back to a hardcoded English label.

---

## 4. Right action cluster

```tsx
<div className="flex items-center shrink-0 px-2 gap-0.5">
  <ManualButton />
  <NotificationPanel />
  <LanguageButton />
  <div className="w-px h-6 bg-[#E0E0E0]/60 mx-2" />  {/* divider */}
  <UserMenu />
</div>
```

All buttons in this cluster:
- Height **`h-[30px]`** (not 32, not 36)
- Ghost variant — `hover:bg-white/10 hover:text-white`
- **Text color: solid white. Icon color: solid white.** Same rule as inactive tabs — never opacity-faded.
- Icon size **22px** (`h-[22px] w-[22px]` or `[&_svg]:size-[22px]`)
- Spacing between items: `gap-0.5`

### 4.1 Manual link

- Icon (`<FileDown />`) **plus** label "Manual" — not icon-only.
- Classes: `h-[30px] px-2 gap-1 text-white hover:bg-white/10 hover:text-white`
- Label: `text-[13px] font-medium text-white` — **solid white**, not `text-white/80`.
- Clicking opens the user manual (PDF download or new tab) — implementation detail outside the header.

### 4.2 Notifications

- Icon: `<Bell />`, 22px, **solid white**.
- Right-side badge when unread > 0 — small absolute-positioned circle on the top-right of the icon. Background `#CB0D0D` (danger red), text white, `text-[10px] font-semibold`, `min-w-4 h-4 rounded-full px-1`.
- Click opens a panel/dropdown (`NotificationPanel` component) listing recent notifications.
- Implement as a standalone component; the header just mounts it.

### 4.3 Language toggle

- Icon: `<Globe />`, 22px, **solid white**.
- Button: `h-[30px] w-9` (slightly wider than other icon buttons to balance the cluster).
- Click toggles between English and Khmer (`locale: "en" | "kh"`) via a global language store.
- Tooltip switches between "Switch to Khmer" and "Switch to English" based on current locale.
- The toggle affects everything in the app that uses `useTranslation()`.

### 4.4 Vertical divider

- `<div className="w-px h-6 bg-[#E0E0E0]/60 mx-2" />`
- Sits between the Globe and the User menu.
- Subtle (60% opacity light-gray). This is the **one** place opacity is allowed — it's a divider line, not content.

### 4.5 User menu (dropdown)

**Trigger**:
```tsx
<Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white gap-2 px-2 h-[30px]">
  <span
    className="text-white font-bold hidden md:inline-block"
    style={{ fontSize: 13, lineHeight: "16px", fontFamily: "Inter, sans-serif" }}
  >
    {displayName}
  </span>
  <Avatar className="h-7 w-7">
    <AvatarFallback
      className="text-xs font-bold"
      style={{ background: "#FFC9C9", color: "#B8336A", fontFamily: "Inter, sans-serif" }}
    >
      {initials}
    </AvatarFallback>
  </Avatar>
</Button>
```

- User's full display name in **solid white**, bold, **13px**, only on `md+` screens (hidden on small).
- Avatar: 28px circle (`h-7 w-7`), pink background `#FFC9C9`, pink-magenta text `#B8336A`, initials in bold.
- Initials algorithm: first letter of first word + first letter of second word, uppercased; fall back to `"?"` if both missing, `"AD"` if no user at all.

**Dropdown content** (`align="end" w-64`):
1. Profile (lucide `User` icon)
2. Settings (lucide `Settings` icon) → `router.push("/settings/company")`
3. `<DropdownMenuSeparator />` + label "Switch user" (only when ≥1 subscribed user)
   - One `DropdownMenuItem` per subscribed+active employee:
     - 24px circle avatar with their initials (`bg: #D9D9D9`, `color: #E97777`, white border)
     - Their full name in `text-sm`, truncated
     - Blue check (`text-[#0069B9]`) on the right if this is the current user
   - Clicking switches the auth store to that user (`setUser({...})`)
4. `<DropdownMenuSeparator />`
5. Logout (lucide `LogOut` icon, `text-red-600`)

---

## 5. Visual tokens (consistent with table & detail specs)

| Token | Value | Where |
|---|---|---|
| Header bg | `#0069B9` | The strip |
| Header content (default) | **`#FFFFFF` solid** | All tab labels, icons, Manual, Bell, Globe, username |
| Active pill bg | `#FFFFFF` solid | Active tab fill |
| Active pill text/icon | `#0169B9` | Slightly different from header bg — keep distinct |
| Hover bg (inactive items) | `white/10` (`rgba(255,255,255,0.1)`) | All ghost buttons + inactive tabs — affects **background only**, never text |
| Notification badge bg | `#CB0D0D` | Red circle on bell |
| Header height | `48px` (`h-12`) | Strip height |
| Logo block width | `220px` | Matches sidebar width |
| Tab label | `text-[15px] font-bold` | Inter |
| Tab icon | `22px` | Lucide |
| Right-cluster buttons | `h-[30px]` | All of them |
| Right-cluster icons | `22px` | Bell, Globe, FileDown |
| Manual label | `13px / weight 500 / solid white` | Inter |
| Username text | `13px / weight bold / lh 16px / solid white` | Inter, hidden < md |
| Avatar (main) | `28px (h-7 w-7)`, bg `#FFC9C9`, fg `#B8336A` | Pink theme |
| Avatar (switch-user) | `24px (h-6 w-6)`, bg `#D9D9D9`, fg `#E97777` | Gray theme |
| Divider | `w-px h-6 bg-[#E0E0E0]/60 mx-2` | Between globe and user menu |

**Typography**: Inter throughout the header. No Khmer font needed here (labels go through translation).

**Contrast principle**: Anything that sits on the `#0069B9` background and is meant to be read (label, icon, badge text, username) is **solid `#FFFFFF`** at full opacity. The only exception is the vertical divider, which is a decorative line — not content.

---

## 6. Auth & user state

- A global `useAuthStore` (zustand or similar) holds `{ user: { id, name, email, role, companyId, companyName } | null }` and exposes `setUser`, `logout`.
- A `useEmployeesStore` holds the list of company employees, each with `subscribed: boolean` and `status: "Active" | ...` — used to populate the "Switch user" submenu.
- A `useLanguageStore` holds `locale: "en" | "kh"` and a `toggleLocale()` action.
- A `useTranslation()` hook returns `{ t, locale }`.

### 6.1 First-run seed

On first mount, if no auth data is persisted (`localStorage.getItem("wabooks_auth_store")` is null), seed the auth store with the first subscribed+active employee so the avatar and dropdown are populated. Run inside a `useEffect`; use the store's hydration callback if available:
```ts
if (authStore.persist.hasHydrated()) seed()
else return authStore.persist.onFinishHydration(seed)
```

---

## 7. Layout coupling (other components must adapt)

- **Sidebar** must use `top-12 h-[calc(100vh-48px)]` (NOT `top-14`) so there's no 8px gap below the header.
- The page-content area must include `pt-12` (or wrap below a `<TopNav />` that's `fixed`) so content isn't hidden under the header.
- The header is `z-50`; modals/popovers should use higher z-indices when they need to overlap it.

---

## 8. Required dependencies

- `next/navigation` — `useRouter`, `usePathname`
- `lucide-react` icons: `Users`, `Receipt`, `CreditCard`, `BarChart3`, `Settings`, `LayoutGrid` (tab icons); `FileDown`, `Bell`, `Globe`, `User`, `Settings`, `LogOut`, `Check`, `ChevronDown` (right cluster)
- shadcn/ui — `Button`, `DropdownMenu` + subcomponents, `Avatar` + `AvatarFallback`
- A global state library (zustand) — for auth, employees, language stores
- A `NotificationPanel` component — out of scope here, but the header mounts it

---

## 9. Out of scope (do NOT build as part of the header)

- The Notification Panel popover body — its own component
- Sidebar — its own component, but must respect the 48px header offset
- Manual PDF / help center — header just provides the trigger
- Translations themselves — header just calls `t()`; the dictionary lives elsewhere

---

## 10. Acceptance checklist

- [ ] Header is `fixed top-0 left-0 right-0`, `h-12`, `bg-[#0069B9]`, `z-50`.
- [ ] Logo block is 220px wide, click navigates to `/`.
- [ ] Wordmark renders `WA` italic-tight + `BOOKS` upright, 22px, **solid white**.
- [ ] Six primary tabs render in order: Contacts → Sales/Expenses → Banking → Reports → Settings → Board.
- [ ] Each tab has its lucide icon + label, 15px bold, Inter.
- [ ] Active tab is a full-height white pill with text/icon in `#0169B9`.
- [ ] **Inactive tab text is solid `#FFFFFF` — not `text-white/40`, not `text-blue-100`, not any tinted variant.** Verify the label is fully legible on the blue background.
- [ ] **Inactive tab icons are solid `#FFFFFF` — same rule.**
- [ ] Inactive tab hover dims the *background* to `white/10` but the text/icon stay solid white.
- [ ] Right cluster: Manual (icon + solid-white text), Notifications (bell + red `#CB0D0D` badge), Globe (toggle), 1px divider, User menu (name + pink avatar).
- [ ] All right-cluster buttons are `h-[30px]`, icons 22px, **solid white**.
- [ ] Manual label is solid white at 13px medium — not faded.
- [ ] User dropdown shows Profile + Settings + (optional) Switch user list + Logout (red).
- [ ] Switch-user items show a 24px gray avatar, name, blue check on current user.
- [ ] Username next to avatar is solid white; hides on screens below `md`.
- [ ] Language globe toggles `en` ↔ `kh`.
- [ ] No 8px gap appears between header and sidebar (sidebar uses `top-12`).
- [ ] Locale and user state persist across reloads (localStorage-backed stores).
- [ ] Contrast spot-check: take a screenshot, zoom out 50%. Every inactive tab label and right-cluster label must still be cleanly readable. If anything reads as "blue on blue", you have an opacity bug.

---

## 11. Diagnostic appendix — common bugs and how to spot them

Use this section the first time the header renders, **before** declaring it done. Most clone attempts fail in one of three places; each has a specific check.

### 11.1 The "faded inactive tabs" bug

**Symptom**: Inactive tab labels and icons read as muted blue-on-blue, almost invisible against the `#0069B9` header. The active pill looks fine. Manual / Bell / Globe may or may not be faded too.

**Verify**:
1. Open DevTools, right-click an inactive tab label (e.g., "Reports"), choose **Inspect**.
2. In the **Computed** styles panel, find `color`.
3. The computed value MUST be `rgb(255, 255, 255)`. If it's anything else (`rgba(255, 255, 255, 0.6)`, `rgb(191, 219, 254)`, etc.), this bug is present.

**Search the codebase for these patterns** — any match is a likely culprit:
- `text-white/` (any opacity modifier on white)
- `text-blue-100`, `text-blue-200`, `text-sky-100`, `text-sky-200`, `text-slate-200`, `text-gray-200`
- `opacity-50`, `opacity-60`, `opacity-70`, `opacity-80`, `opacity-90` applied to a button, nav, or header element
- A global stylesheet rule like `header button { opacity: ... }` or `nav a { color: ... }`

**Fix**: Replace with literal `text-white` on the inactive tab's `className`, on the icon's `className`, and on any wrapping element. No opacity. No tinted variant.

### 11.2 The "wrong active color" bug

**Symptom**: The active tab pill is correctly white, but the label inside it reads as **black** or dark gray instead of the brand blue `#0169B9`.

**Verify**:
1. Inspect the active tab label.
2. Computed `color` must be `rgb(1, 105, 185)` (= `#0169B9`).
3. If you see `rgb(0, 0, 0)`, `rgb(17, 24, 39)` (gray-900), or any near-black value, this bug is present.

**Likely causes**:
- The active branch class was dropped — only the `bg-white` made it in, not `text-[#0169B9]`.
- The icon explicitly set `text-[#0169B9]` but the label didn't, so the label fell back to a parent's default.
- A `data-[state=active]:text-...` override from a Tabs primitive is winning over the inline class.
- `text-[#0169B9]` was misspelled — `#0069B9` (header bg) instead of `#0169B9` (active text). They're visually similar but `#0069B9` on white reads correctly while `#0069B9` text on `#0069B9` bg would be invisible inside the pill, so check the hex character by character.

**Fix**: Both the `<button>` className and the `<Icon>` className must include `text-[#0169B9]` in the active branch.

### 11.3 The "faded right-cluster text" bug

**Symptom**: The "Manual" label or the username "Hab Heng" reads as low-contrast.

**Verify**: Same DevTools check. Computed `color` must be `rgb(255, 255, 255)`.

**Likely causes**:
- The ghost button's hover variant in shadcn defaults to a muted text color — the override `hover:text-white` is missing.
- The label `<span>` is missing `text-white` and inherits from a `text-muted-foreground` parent.

**Fix**: Both the trigger button and any inner text `<span>` get `text-white`. Add `hover:text-white` to override shadcn's ghost-variant hover.

### 11.4 Quick visual gate (do this every time)

Before reporting the header as done:
1. Take a screenshot.
2. Zoom out to 50% in your browser, or shrink the screenshot.
3. Can you read **every** label (all 6 tabs, Manual, username)? If any blurs into the background, fix it.
4. The active pill text and an inactive tab text should have **clearly different colors** — one brand blue, one pure white. If they look the same shade of dim, the active branch is wrong.

### 11.5 What "solid" means in this spec

When this spec says **solid `#FFFFFF`** or **solid white**, it means:
- Tailwind class: `text-white` — nothing else, no slash, no `/80`
- Computed CSS: `color: rgb(255, 255, 255)` — full opacity
- No parent applies `opacity: <1>` to the element or any ancestor between it and the header
- No global stylesheet adds opacity to `header *`, `nav *`, `button`, etc.

The same standard applies to **solid `#0169B9`** for active-tab content.
