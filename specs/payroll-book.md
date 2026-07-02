# Payroll Book

## Purpose
Payroll Book records each pay-cycle payout the business makes to its staff — typically monthly Salary, optional Bonus, and Salary + Seniority Indemnity Payment (SIP) runs as required by Cambodian labour law. Each entry is a batch covering one month and one currency, with a roster of employees, earnings, deductions (including Withholding Tax), and a net salary. The Payroll Book is the source-of-truth for who got paid what, ties into the approval workflow, and finally to a Paid status once the bank disburses.

## Business Workflow
1. Payroll Manager opens Banking → Payroll Book at month end.
2. Click **New** to open `NewPayrollEntryModal`. Pick month/year, type (Salary / Salary & SIP / Bonus), currency (USD or KHR), and add employees.
3. For each employee enter Basic Salary, Position Allowance, Other Allowance (earnings) and Advanced Payment, Withholding Tax, Other Deduction (deductions). Net Salary is auto-computed.
4. Save — the entry lands with status `Not Yet Approved` (amber row).
5. Select one or more entries (single currency) and click **Request Approval** to open the shared `ApprovalDrawer`. The aggregated breakdown (earnings categories + deduction categories) flows into the approval document.
6. Once approved, the entries become `Approved` (white row) and carry an `approvalDocNo` / remarks reference.
7. Select the Approved entries and click **Mark as Paid** to flip status to `Paid` (emerald row). Paid rows cannot be re-selected.
8. Export to Excel or print at any point; KPI cards summarise Total Earnings, Total Net Salary, Total Deductions across USD and KHR.

## What's Implemented (V2)
- Page: `src/app/(dashboard)/banking/payroll-book/page.tsx` — KPI cards, filters, table, bulk-action bar, ApprovalDrawer integration.
- Component: `src/components/payroll/NewPayrollEntryModal.tsx` — create/edit one payroll entry with employee lines.
- Approval glue: `src/components/expenses/ApprovalDrawer.tsx` (reused from Expenses) with `payrollPayload` defaults; submitted approvals are pushed into `mockApprovals` and the source payroll entries are flipped to `Approved` with the approval document number.
- Seed data: `src/lib/mockData/payrolls.mock.ts` (`mockPayrolls`, `savePayrolls`, `PayrollEntry`); type lives in `src/types/payroll.types.ts`.
- Excel: `exportPayrollBookToExcel` writes `Sales_Expenses_Payroll_Payroll Book_{ddMMyyyy}.xlsx`.
- Filter state persisted under `wabooks_payroll_filter_*`; view columns under `wabooks_payroll_view_setting`.
- Feature flag: the page checks `useInvoiceSettingsStore.payrollEnabled` and shows a "Payroll is currently disabled" panel pointing to Settings → Environment when off.

## Key Screens
**Route:** `/banking/payroll-book`
- KPI row: `TOTAL EARNINGS` | `TOTAL NET SALARY` (success) | `TOTAL DEDUCTION` (danger). Each card shows count, KHR `R{integer}`, and USD `${amount}`. KPI selection toggles which card is highlighted (purely visual today).
- Filter row: Tax Year select (All + descending years derived from `monthYear`), Type select (All / Salary / Salary & SIP / Bonus), SearchInput, ViewSetting, Excel, Print, Upload (disabled), New.
- Table columns: select | Date | Month/Year | Type | Subject | No. of Employees | Currency | Net Salary (right) | Total Earnings (right) | Deductions (right, red) | Remarks | Actions (Edit / Delete).
- Row tint: `Not Yet Approved` → amber; `Paid` → emerald.
- BulkActionBar with Request Approval (disabled if mixed currencies) and Mark as Paid (enabled only on Approved selection).
- Footer per-currency totals; PaginationBar at the bottom.

**New / Edit modal:** `NewPayrollEntryModal` — adds the batch metadata, employee roster, and per-employee earnings/deductions; aggregates to `totalEarnings`, `totalDeductions`, `netSalary` on save.

**ApprovalDrawer (shared):** when invoked from payroll, it preloads `requestType = "Payroll approval"`, a title built from the selected subjects, and a `PayrollApprovalPayload` containing employee count, currency, totals, and a breakdown by earning/deduction category aggregated from every selected entry.

## Data Model / Fields
`PayrollEntry` (see `src/types/payroll.types.ts`):
- `id`, `date` (dd-mm-yyyy), `monthYear` (`MM-yyyy`)
- `type` — `"Salary"` | `"Salary & SIP(Seniority Indemnity Payment)"` | `"Bonus"`
- `subject` — free text
- `noOfEmployees`
- `currency` — `"USD"` (`$`, 2 decimals) | `"KHR"` (`R`, integer)
- `totalEarnings`, `totalDeductions`, `netSalary`
- `remarks` — usually the approval document number
- `status` — `"Not Yet Approved"` | `"Approved"` | `"Paid"`
- `approvalDocNo?`
- `employees[]` — `PayrollEmployeeLine`: `id`, `name`, `position`, `basicSalary`, `positionAllowance`, `otherAllowance`, `advancedPayment`, `withholdingTax`, `otherDeduction`, `earnings`, `deductions`, `netSalary`
- `createdBy`, `createdAt`

`PayrollApprovalPayload` (sent to ApprovalDrawer):
- `employeeCount`, `currency`, `totalEarnings`, `totalDeductions`, `netSalary`
- `breakdown.earnings[]` and `breakdown.deductions[]` — each `{ label, amount }` aggregated across selected entries.

## Integrations
- **Approvals:** uses the same `ApprovalDrawer` and `mockApprovals` store as Expenses; saving an approval back-fills the source payroll entries with `status: "Approved"`, `approvalDocNo`, and `remarks`.
- **Settings → Environment / Payments:** the feature is gated by `useInvoiceSettingsStore.payrollEnabled`. When off, the page shows a disabled-state panel and a link to Settings.
- **Banking USD / KHR:** the eventual "Paid" disbursement is recorded against a bank account through Debit Confirmation (purpose: Salary) — that link is set by the user during the Confirmation flow rather than auto-created.
- **Reports:** payroll totals feed the payroll-summary report and the P&L wages line (when reports are built out).
- **Contacts (employees):** the employee roster is free-text inside the modal today; in the V1 reference, employees come from a configured employee master, which V2 has not wired yet.

## Notes / Open Items
- V1 reference: KPI card layout (count, KHR + USD lines), tax-year filter, row tinting (amber / emerald), and the Mark-as-Paid two-step workflow mirror V1 1:1.
- KHR amounts use the `R` prefix; USD uses `$` with 2 decimals.
- Bulk approval and Mark-as-Paid block mixed-currency selections.
- Upload (Excel bulk upload) is intentionally disabled — out of scope for V2 preview.
- Employee roster is entered manually each cycle; no per-employee history view yet.
- Withholding Tax is a flat number entered by the user; the Cambodian progressive tax brackets are not computed.
- Skeletons: pay-slip PDF generation, employee master integration, and bank-file (CSV/SFTP) export for disbursement.
