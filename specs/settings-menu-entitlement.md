# Menu Entitlement Settings

## Purpose
Menu Entitlement controls which top-level modules, sub-modules, and feature items each Subscribed Employee can access inside WABOOKS. **Permissions are assigned per Subscribed Employee directly — there are no roles, role templates, or role groups.** The Administrator picks one user from a dropdown, then toggles each menu row on/off for that specific user; this lets a small Cambodian SME tailor exactly what every staff member sees without maintaining a role taxonomy.

## Business Workflow
1. Administrator opens Settings → Menu Entitlement.
2. Open the user dropdown in the top-left — it lists every employee where `subscribed === true` and `status === "Active"`.
3. Pick a user; the table becomes interactive (switches enable).
4. Toggle individual menu rows on/off (Contacts Inquiry, Invoice, Bill, Cash Book, Banking sub-items, Reports, etc.). Each change auto-saves and emits a success toast — there is no batch Save button.
5. Or check Select All in the header to flip every row on (or off) for the selected user in one action.
6. Repeat for each Subscribed Employee. Permissions persist per user in `useMenuEntitlementStore`.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/menu-entitlement/page.tsx` — full single-page UI.
- User picker (`Select`) populated from `useEmployeesStore` filtered by `subscribed && status === "Active"`.
- Select All checkbox in the top-right header, disabled until a user is selected.
- Permission table with four columns: Section, Sub-section, Item, Description, Access switch.
- Hardcoded `MENU_ROWS` array (24 rows) covering: Contacts (Inquiry, Quotation, Purchase Order), Sales/Expenses (Invoice, Bill, Receipts, Cash Book, Advances, Payroll Book, Approvals), Banking (Current & Savings USD / KHR with Account Inquiry, Transaction History, Credit/Debit Confirmation each; Other Accounts: Time Deposit, Loan, Cheque; Bank Admin: Account Management, Account Permission), and Reports (Banking Reports: Daily Cash, Daily Financial).
- Row-spanned table layout (Section spans all of its subsection rows; Sub-section spans its item rows) for V1 visual parity.
- Per-row Switch wired to `setUserMenu(userId, key, value)`.
- Select All wired to `setUserAll(userId, allPermissionsObject)`.
- Toasts on every toggle (`saved`, `selectAllOn`, `selectAllOff`, `noUserSelected`).

## Key Screens
- Route: `/settings/menu-entitlement`
- Layout: single Card. Top bar = user dropdown (272 px wide) on the left, Select All on the right. Table below.
- Table columns and widths: Section (160 px), Sub-section (224 px), Item (192 px), Description (flex), Access (96 px right-aligned).

## Data Model / Fields
- `MenuRow`: `{ section, subsection, item?, key, description }` — `key` is the stable identifier persisted in the permission map.
- `UserPermissions`: `Record<menuKey, boolean>` — true means the user can access that menu item.
- Store shape (`useMenuEntitlementStore`): `permissionsByUser: Record<userId, UserPermissions>`.
- Menu keys defined in V2: `contactsInquiry`, `quotation`, `purchaseOrder`, `invoice`, `bill`, `receipts`, `cashBook`, `advances`, `payrollBook`, `approvals`, `usdAccountInquiry`, `usdTransactionHistory`, `usdCreditConfirmation`, `usdDebitConfirmation`, `khrAccountInquiry`, `khrTransactionHistory`, `khrCreditConfirmation`, `khrDebitConfirmation`, `timeDeposit`, `loan`, `cheque`, `accountManagement`, `accountPermission`, `reportDailyCash`, `reportDailyFinancial`.
- No role field. No group field. The user id is the only grouping dimension.

## Integrations
- Source of users: **Employees Settings** — only employees marked Subscribed (and Active) are eligible. Non-subscribed employees cannot be granted menu permissions.
- Consumers: every navigated menu in the dashboard sidebar consults `permissionsByUser[currentUserId][menuKey]` to decide whether to render the link / route guard.
- Side-effect: when an employee is later unsubscribed in Employees Settings, their stored `permissionsByUser` entry is **not** auto-cleared — it persists so that re-subscribing them brings back their old map.
- Banking sub-menu permissions (USD/KHR Credit/Debit Confirmation) are checked by Banking module's confirmation screens.
- The Reports section here only covers Banking Reports rows; Sales/Tax/Payroll reports inherit access via their respective module switches (e.g., `invoice`, `payrollBook`).

## Notes / Open Items
- This is the most important V2 specification detail: **permissions are per Subscribed Employee, never per role.** Any UI suggesting "Role" or "Permission Group" is wrong for WABOOKS.
- Administrator status (set in Company Settings → Manage Administrator) is orthogonal — it lives on the Users store and grants full access regardless of Menu Entitlement toggles.
- Auto-save UX: every toggle commits immediately and shows a toast. There is no dirty-state Save bar; this differs from Environment Settings.
- Select All flips all 24 rows; it does not respect any "system-required" minimum (none defined).
- Banking sub-items split USD vs KHR into distinct keys so a user can be granted USD-only or KHR-only visibility, matching how dual-currency accounting is set up in Cambodian SMEs.
- Row-spanning is computed in `rowsWithSpan` to avoid manual rowSpan maths when MENU_ROWS changes.
- The Description column doubles as inline V1-style help text — kept verbatim from the V1 reference.
