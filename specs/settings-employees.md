# Employees Settings

## Purpose
Employees Settings is the master list of every person at the company, both subscribed (active WABOOKS account holder consuming a seat) and non-subscribed (HR/payroll record only). The Administrator manages identity, employment, contact, address, and optional WABOOKS login credentials here. Employees added on this screen become the population from which Menu Entitlement, Payroll, Approval flows (Board), and Project Site Person-in-Charge selectors draw.

## Business Workflow
1. Administrator opens Settings → Employees.
2. Filter by tab (All / Subscribed / Non-Subscribed) and search by name, email, or position.
3. Click Add to open the full multi-section form, or Upload to bulk-import from the Excel template `WABOOKS_Sample_Employee_upload_EN.xls`.
4. Fill in Personal (Khmer + English name, Employee No., Legal ID, gender, DOB, nationality, position), Contact (mobile/office/emergency + email + entry/leave dates), Address, and optionally add a WABOOKS Account section to create login credentials.
5. If WABOOKS Account is added: enter an email-format ID, click Confirm (uniqueness check across Users and subscribed Employees), then set + confirm a password.
6. Save the record. Employees with a WABOOKS Account are flagged `subscribed: true` and immediately become a seat consumer.
7. From the list, toggle the Subscribed switch on a row to grant or revoke a seat, or click a row to open the Detail page; from Detail use Edit to update fields, or Reset Password to issue a new password.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/employees/page.tsx` — list with three pills (All, Subscribed, Non-Subscribed), search, Upload modal, Add button, table with avatar, EN+KH name stack, position, mobile, office, email, and a Subscribed toggle.
- `src/app/(dashboard)/settings/employees/add/page.tsx` — full Add form with Photo upload, Personal/Contact/Address/WABOOKS Account sections, sticky footer (Cancel / Save).
- `src/app/(dashboard)/settings/employees/[id]/page.tsx` — read-only Detail page showing 200px-wide avatar, personal/contact/address/account info, Reset Password dialog, Add WABOOKS Account dialog (for non-subscribed employees), and Edit button.
- `src/app/(dashboard)/settings/employees/[id]/edit/page.tsx` — editable form mirroring Add (without WABOOKS Account creation).
- `UploadModal` (with template URL `/templates/WABOOKS_Sample_Employee_upload_EN.xls`).
- Persistence via `useEmployeesStore` (Zustand persist); hydration-aware with skeleton loading rows.
- Filter state persisted via `usePersistedState` (`wabooks_employees_filter_search`, `wabooks_employees_filter_tab`).

## Key Screens
- Route: `/settings/employees` — list view.
  - Columns: Avatar, Name (EN with KH subtitle), Position, Mobile No., Office No., Email, Subscribed (Switch, right-aligned).
  - Toolbar: tab pills with counts, search input, Upload, Add (`+`).
- Route: `/settings/employees/add` — multi-card Add form, 1-col layout with 4-col grid on `xl`.
- Route: `/settings/employees/[id]` — Detail page with avatar card + read-only field cards.
- Route: `/settings/employees/[id]/edit` — Edit form, similar to Add but no WABOOKS account creation.

## Data Model / Fields
- `Employee` (`src/lib/mockData/employees.mock.ts`):
  - Identity: `id`, `employeeNo` (auto `YYYYMMDD_NNN`), `nameKh.{family,given}`, `nameEn.{family,given}`, `legalIdType` (National ID | Passport), `legalIdNumber`, `gender` (Male | Female), `dateOfBirth`, `nationality`, `photo`.
  - Employment: `position`, `department`, `entryDate`, `leaveDate`, `status` (Active | Inactive).
  - Contact: `officeNo`, `mobileNo`, `emergencyNo` (each stored as `+CC NUMBER`), `email`.
  - Address: `address.{line1, line2, city, country}`.
  - Account: `subscribed` (boolean — seat flag), `password`, `passwordResetAt`.
  - Payroll extras: `bankName`, `bankAccount`, `eFiling.{citizen, employeeType, married, dependentChild, position}` (populated by Payroll module or upload).

## Integrations
- Subscribed employees drive **Menu Entitlement** — permissions are assigned per Subscribed Employee directly (not via roles).
- Subscribed employees appear in **User Management** as a unified Users + Employees list (Employee role badge).
- Active employees feed **Payroll** roster and **Project Site** Person-in-Charge combobox.
- Active employees feed **Board / Approval** approver pickers (1st Manager, Acc. Manager, BM HQ).
- Administrator status (set in Company Settings) is stored against the corresponding User record, but admin assignment searches across employees by email.

## Notes / Open Items
- WABOOKS Account creation is optional at Add time; later, a non-subscribed employee can be promoted by opening Detail and using Add a WABOOKS Account.
- ID uniqueness is checked against both `useUsersStore` and other subscribed Employees on Confirm.
- Excel upload supports `.xlsx`, `.xls`, `.csv` and shows a Cambodian sample row in the template.
- KHR currency is irrelevant on this screen; the only numeric fields are dates and the Employee No.
- Toggling Subscribed off does NOT auto-clear Menu Entitlement permissions stored under that user id — those persist until the employee is re-subscribed.
- Skeleton loading is shown while the Zustand store rehydrates (`_hasHydrated` flag).
