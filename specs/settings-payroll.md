# Payroll Settings

## Purpose
Payroll Settings is the master list of employees enrolled in payroll processing, capturing the personal, tax/e-Filing, banking, and contact details that the monthly Payroll Book run needs. Administrators or HR use it to add payroll employees, bulk import via the Excel template, and review e-Filing requirements per employee (citizenship, marital status, dependent children) so the General Department of Taxation e-Filing export builds correctly.

## Business Workflow
1. Confirm the Payroll module is enabled — toggle "Payroll Settings" under Environment Settings → Payments. If disabled, this screen shows a "Payroll is currently disabled" empty state with a link back to Environment Settings.
2. Open Settings → Payroll.
3. Filter by tab (All / Active / Inactive) and search by name, employee number, or department. Use View Setting to choose which of the 10 default columns to show.
4. Click Add to open the multi-tab Add Payroll dialog (`AddPayrollDialog`), or Upload to import from the Excel template; click Template inside the Upload modal to download a sample.
5. Click any row to open the read-only Payroll Details modal — it shows Employee Info, e-Filing Requirement, and Account Information. From here use Edit to reopen the dialog with the record loaded, or Delete (confirm dialog) to remove the payroll record.
6. Multi-select rows via checkboxes and click Download to export the selected rows to Excel.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/payroll/page.tsx` — main list page; gated on `payrollEnabled` from `useInvoiceSettingsStore`.
- Tab pills (All / Active / Inactive) with live counts and persisted state.
- Search input persisted as `wabooks_settings_payroll_filter_search`; tab persisted as `wabooks_settings_payroll_filter_tab`.
- `ViewSetting` component for show/hide columns; preferences stored under `wabooks_settings_payroll_view`.
- Toolbar buttons: Download (selected, with count), Upload, Add.
- Excel upload: `xlsx`-parsed with field mapping (Family/Given names KH+EN, Employee No., Legal ID, Gender, DOB, Nationality, Department, Position, Entry Date, Status, Citizen, Employee Type, Married, Dependent Child, Position, Bank, Account No., Mobile Code/No., Email); skips rows missing required fields and reports skipped count.
- Template download produces `WABOOKS_Sample_Payroll_upload_EN.xlsx` with a Cambodian sample row (KH/EN names, ABA bank, +855 dial code).
- Table columns (toggleable): Full Name EN, Full Name KH, Employee No., Gender, Department, Position, Entry Date, Status (Active/Inactive Badge), Mobile No., Email.
- Skeleton rows during store hydration.
- Read-only Payroll Details modal with three sections (Employee Information, e-Filing Requirement, Account Information) and footer actions (Delete on left, Cancel + Edit on right).
- `AddPayrollDialog` (`src/components/shared/AddPayrollDialog.tsx`) used for both Add and Edit flows.
- `NewPayrollEntryModal` under `src/components/payroll/` (related but separate from the settings list — used during Payroll Book entry creation in the Sales/Expenses module).
- Persistence via `useEmployeesStore` (shared with Employees Settings).
- Bulk Excel export of selected rows.

## Key Screens
- Route: `/settings/payroll`
- Disabled-state route: same path; shows dashed-border empty card pointing to `/settings/environment`.
- Layout: tab pills + toolbar above a full-width table.
- Payroll Details modal: max-width 2xl, scrollable, three labelled sections.

## Data Model / Fields
- Reuses `Employee` (`src/lib/mockData/employees.mock.ts`); payroll-specific fields:
  - Identity: `nameKh`, `nameEn`, `employeeNo`, `legalIdType`, `legalIdNumber`, `gender`, `dateOfBirth`, `nationality`.
  - Employment: `department`, `position` (internal), `entryDate`, `status`.
  - Contact: `mobileNo`, `email`.
  - Banking: `bankName`, `bankAccount`.
  - e-Filing: `eFiling.citizen`, `eFiling.employeeType` (Resident | Non-Resident), `eFiling.married` (Yes | No), `eFiling.dependentChild` (number), `eFiling.position` (taxation position).

## Integrations
- Gated by Environment Settings → Payments → Payroll Settings switch (`payrollEnabled` field on `useInvoiceSettingsStore`).
- Shares the `useEmployeesStore` with Settings → Employees and Settings → User Management — adding a payroll record creates an employee row, deleting removes it everywhere.
- e-Filing fields are consumed by Reports (Tax / e-Filing export) and by the Tax Accountant when preparing GDT filings.
- Bank Name + Account No. are pulled by the Payroll Book run when generating salary payment instructions and by the Send Email (payslip) flow.
- The default payslip note configured in Environment Settings (Payments → Note on Payslip) is the body of the email preview shown when payslips are dispatched.
- Sales/Expenses → Payroll Book consumes this roster; subscribed status is irrelevant for payroll (payroll employees may or may not have WABOOKS logins).

## Notes / Open Items
- KHR vs USD is not addressed in this screen — salary amounts are entered downstream in Payroll Book. Setting here is purely roster.
- Excel upload tolerates two date formats and falls back gracefully (`YYYY-MM-DD` → ISO; `DD-MM-YYYY` strings supported in templates).
- The same data store backs Employees and Payroll, so an employee can be edited from either screen. The Payroll list does NOT filter by `subscribed` — it shows every employee, since payroll often includes non-app users.
- View Setting / column visibility persists per browser via `loadViewColumns`.
- Both `AddPayrollDialog` instances are rendered (one for Add, one for Edit) and toggled by separate state keys; this is a deliberate React pattern, not a bug.
- Confirm dialog (via `useConfirmStore`) gates every destructive action — bulk and single delete.
- Empty/disabled-state pattern mirrors V1: dashed gray panel pointing the user to the toggle in Environment Settings.
- e-Filing fields explicitly map to GDT (General Department of Taxation Cambodia) requirements for monthly salary tax filing.
