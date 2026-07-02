# User Management Settings

## Purpose
User Management Settings is the unified directory of every login holder in the tenant — subscribed Employees plus Non-employee Users (external bookkeepers, owners' relatives, tax accountants given app access). The page exists primarily to add and manage **non-employee** Users (Employees are managed in Settings → Employees) and to give the Administrator one place to see who has app access. Even though both populations show here, only non-employee Users can be edited inline; subscribed Employees are read-only references back to the Employees screen.

## Business Workflow
1. Open Settings → User Management.
2. Read the merged list: every subscribed + active Employee appears (User Type = Employee) alongside every record from the Users store (User Type = Administrator / User).
3. Search by name, ID, mobile, or email; sort columns; paginate (15 / 25 / 50 per page).
4. Click Add a User to open the multi-section dialog: photo upload, Name, Mobile No. (dial code + number), Email (user@domain), ID (must be email format, Confirm button checks uniqueness), Password + Confirm Password. Save adds a new User with role `User`.
5. Click any row to open the User Detail modal showing avatar + key fields; from there Delete the user (with confirm) or Edit (only available for `source: "user"`, not Employees).
6. Multi-select rows for bulk Delete: Users are deleted, Employees are unsubscribed (`subscribed: false`) which moves them to Non-Subscribed in the Employees screen but does not destroy the record.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/user-management/page.tsx` — single page with merged list, Add User dialog, View User modal.
- Merged row model (`Row`) tags origin via `source: "user" | "employee"` and stores `empId` for the employee side.
- Deduplication on `idEmail.toLowerCase()` so an employee with a WABOOKS login is shown once.
- Sortable columns (`SortHeader`): Name, ID (Email), Mobile No., Email, User Type.
- Pagination controls (page size dropdown + first/prev/page-number/next/last) at the bottom.
- Add a User dialog: 3xl, two-column layout — left photo picker (200 px tall), right multi-row form with dial-code Select, `@`-split email, ID Confirm button validating email format + uniqueness against existing Users.
- Edit flow: populates the form pre-filled from a User row; Employee rows expose no Edit button (UX directs the admin to Settings → Employees).
- User Detail modal: avatar + dl grid (Name, ID, Mobile, Email, User Type), Edit + Delete actions, Close.
- Bulk and single Delete gated by `useConfirmStore`; bulk action splits behaviour: Users deleted, Employees unsubscribed, with a combined toast summary.
- Persistence: `useUsersStore` (Users) and `useEmployeesStore` (Employees) — User Management never directly writes to Employees beyond toggling `subscribed`.
- Dial code list: `+855, +1, +44, +66, +84, +60, +65, +82, +86, +81`.

## Key Screens
- Route: `/settings/user-management`
- Layout: header row (title + Add a User button), info subtitle, toolbar (Delete bulk + Search), table card, pagination row.
- Table columns: checkbox, avatar, Name, ID (Email), Mobile No., Email, User Type.
- Add / Edit dialog: 3xl with photo picker on the left.
- View dialog: lg with avatar + key-value list.

## Data Model / Fields
- `SystemUser` (`src/lib/mockData/users.mock.ts`):
  - `id`, `name`, `idEmail` (login ID, email format), `mobileNo` (`+CC NNNNN`), `email`, `avatar?`.
  - `role: UserRole` — Administrator | User | Employee (Employee is synthesised on the merged row, not stored).
  - `lastLogin`, `status`.
- Employee rows are mapped on-the-fly: id becomes `emp-<employeeId>`, role becomes `Employee`, source becomes `employee`, `empId` retained.

## Integrations
- Reads Employees from `useEmployeesStore` — any subscribed + active Employee appears automatically here without being duplicated.
- Writes back to Employees only via `updateEmployee(empId, { subscribed: false })` on delete (un-subscribing).
- Administrator role assignment lives in **Company Settings → Manage Administrator**; promotions write `role: "Administrator"` to the Users store and surface here as User Type = Administrator.
- ID uniqueness check on Add/Confirm covers Users store; WABOOKS-account creation on the Employees Add form also checks against this store to keep IDs globally unique.
- All login authentication, route guards, and Menu Entitlement assignments downstream key off the records visible in this list.

## Notes / Open Items
- The screen's stated scope ("Add and Manage Non-employee Users") is enforced softly: Employee rows are visible for completeness but cannot be edited here — the Edit button is hidden for employee rows.
- "Delete" on an Employee row never destroys the employee — it just un-subscribes them; the bulk-delete toast counts these separately as "unsubscribed".
- Photo upload uses `URL.createObjectURL` (object URLs only persist for the browser session — refreshing reloads without the photo unless saved to a backend, which is a known limitation).
- Pagination resets to page 1 on search input or page-size change.
- No KHR/USD relevance.
- Last Login is recorded as a string field but is not actually written by any auth flow in V2 — most rows show `"—"`.
- Bulk delete handles a mix of source types in one call and emits a combined success toast (e.g. "3 user(s) deleted · 2 employee(s) unsubscribed").
