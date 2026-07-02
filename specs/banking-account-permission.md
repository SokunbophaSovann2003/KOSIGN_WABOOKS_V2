# Banking — Account Permission

## Purpose
Account Permission decides which Subscribed Employees can see and act on each banking account. WABOOKS uses a per-employee permission model (no roles) so an owner picks an employee from the dropdown, flips Switches per account, and the chosen employee is constrained to those accounts in the USD / KHR pages, Cash Book contact selection, and Cash Advance assignment lists. An "All Users" mode applies a single change to every active employee at once.

## Business Workflow
1. Admin opens Banking → Account Permission.
2. Pick one employee from the user dropdown, or pick "All Users" to bulk-edit every active employee.
3. The table renders every banking account the company has (banks + Time Deposits + Loans) with a single Permission Switch per row.
4. Toggle individual switches per account, or use the **Select All** checkbox at the top right to flip every account at once for the selected employee.
5. In "All Users" mode, a Switch shows ON only when every employee already has that account enabled; toggling propagates the change to all employees.
6. Changes save to `localStorage` immediately under `wabooks-account-permissions` and persist across reloads.

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/account-permission/page.tsx`.
- Account list builder: `buildAccountRows()` merges `mockUSDAccounts`, `mockKHRAccounts`, `mockTimeDeposits`, and `mockLoans` into a uniform `AccountRow[]`.
- Storage: `loadPermissions()` / `savePermissions()` keep a `{ [employeeId]: { [accountId]: boolean } }` map in `localStorage` under `wabooks-account-permissions`.
- User picker: shadcn `Popover` + `Command` searchable list over `mockUsers` filtered by `status === "Active"`, with an "All Users" sentinel option.
- Column sort on Account Type, Bank, Account No., Currency, Type (Manual / Online).
- Select-All checkbox at the top of the page (right of the user dropdown).

## Key Screens
**Route:** `/banking/account-permission`
- Header: PageHeader "Account Permission".
- Toolbar:
  - **User selector** (left) — searchable popover with All Users + every active employee `{name} ({role})`.
  - **Select All** checkbox (right) — toggles every account in the table for the selected employee (or for every employee, in All Users mode).
- Table columns (all sortable): Account Type (emerald) | Bank | Account No. (mono, emerald) | Currency (emerald) | Type (emerald — Manual / Online) | Permission (Switch, center).
- A toast confirms the bulk Select-All action.

## Data Model / Fields
`AccountRow` (local to the page):
- `id` — bank account id, or `td-{id}` / `ln-{id}` for time deposits / loans.
- `accountType` — `Current (USD)`, `Savings (KHR)`, `Time Deposits`, or `Loan`.
- `bank`, `accountNo`, `currency` (USD / KHR), `type` (`"Manual"` if `inputType==="manual"`, else `"Online"`; TD and Loan are always Manual).

Permission map shape (in localStorage):
```
{
  [employeeId: string]: {
    [accountId: string]: boolean
  }
}
```

User entries come from `mockUsers`; only `status === "Active"` employees are shown. The KHR currency column carries the `R` prefix in other Banking pages, but in this grid the Currency column shows the literal code ("USD" / "KHR").

## Integrations
- **Account Management:** every account added (bank, TD, or loan) appears here automatically through `buildAccountRows()`.
- **WeUMS365 / Users:** the employee dropdown reads `mockUsers` — when WeUMS365 employee provisioning is wired up this becomes the source.
- **Banking USD / KHR (Inquiry, Transaction History, Confirmations):** intended downstream consumers — these views should filter to accounts the current employee has permission for. The demo currently shows all accounts to all users; enforcement is a deliberate gap.
- **Cash Advances:** assignee dropdown on a ledger could be cross-checked against the ledger's bank account permission (not enforced today).
- **Settings → Subscribed Employees:** related to the Menu Entitlement model — Account Permission is the per-account counterpart that complements menu-level visibility.

## Notes / Open Items
- V1 reference: per-employee Switch grid, All Users bulk mode, and the emerald-coloured account columns mirror V1 1:1.
- WABOOKS' permission model is per-Subscribed-Employee, not via roles — Account Permission is one of two grids that implement that model (the other being Menu Entitlement at Settings → Subscribed Employees).
- Currency in this grid is the code string (`USD` / `KHR`); the `R` prefix is not used here since no amounts are shown.
- "All Users" mode shows a Switch as ON only when every employee has that account enabled — partial coverage shows as OFF (no third "indeterminate" state).
- Permissions are stored client-side in `localStorage`; nothing is synced to a server in V2.
- Enforcement is a gap — downstream Banking pages do not yet filter their data based on this map. The grid is functional; the gate is not.
- No audit trail of who toggled what when.
