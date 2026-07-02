# Expenses - Approvals

## Purpose
The Approvals screen is the central workflow hub for routing expense-related requests (expense vouchers, bill approvals, payroll approvals, cash advance requests) through internal review. It lets requestors submit a draft, an assigned approver review/sign off, and finance use the resulting approved voucher as the authoritative record before posting to the books. This is the gate between "someone asked to spend money" and "the system books a payable / cash-out".

## Business Workflow
1. Requestor opens Approvals and clicks New, or clicks Request Approval from Bills / Receipts / Payroll Book.
2. Drawer opens; requestor fills Subject, Date, Scheduled Date, picks an Approver from subscribed/active employees, adds line items (Purpose/Account, Contact, Description, Amount KHR/USD) or sees source-locked line items from a Bill/Receipt.
3. Requestor either Save Draft (status = Draft, can be edited) or Send for Approval (status = Pending).
4. Approver opens the row -> redirects to /board/approval/[documentNo] for the full review page (signature panel, line item table, source document link-throughs).
5. Approver decides: Approve -> status = Completed; Reject -> status = Rejected. Bulk Approve/Reject is available from the table toolbar for selected non-cash-advance rows.
6. On Completed, downstream documents become postable (Bill posts to Purchases, Receipt becomes Approved). On delete, source documents are rolled back (approvalRef cleared) and return to the yellow "Not Yet Approved" state.
7. Cash Advance Request rows are read-only here; clicking opens the CashAdvanceRequestDialog instead of the approval detail.

## What's Implemented (V2)
- Route `/expenses/approvals` (`src/app/(dashboard)/expenses/approvals/page.tsx`).
- Page redirect from `/expenses` -> `/expenses/receipts` (Approvals is a sibling tab, not the default).
- `ApprovalDrawer` (`src/components/expenses/ApprovalDrawer.tsx`) - create / edit / view modes, draft + send, signature table, source line items, payroll payload panel, attachment list, BL/RC source link previews.
- KPI cards: All Approvals, Pending, Completed, Rejected (count + KHR + USD totals).
- Data table with view-settings, sticky columns (select, Document No.), sortable Document No. and Subject, KHR/USD coloring, attachment + description icons, memo button, green check for Completed.
- Date range filter (AdvancedDateRangePicker), text search across documentNo / subject / requestor.
- BulkActionBar with Approve, Reject, Delete (rolls back source bills/receipts).
- Excel export (`exportApprovalsToExcel`).
- Cash Advance Request rows merged into the same table from `useCashAdvancesStore`.
- Memo panel (`MemoPanel`) per row.
- Persisted filters (search, page, pageSize, activeKpi, date range, sorting) via `usePersistedState`.

## Key Screens
- `/expenses/approvals` - list view. Layout: PageHeader -> 4 KPI cards -> date range + actions row (search, view-setting, Excel, Add) -> BulkActionBar -> DataTable -> totals footer (KHR / USD) -> PaginationBar.
- `ApprovalDrawer` - right-side drawer used for new approval and edit. Sections: header (status badge, Doc No., maximize), Subject + Description, Requestor (current user) + Date + Scheduled Date, Approver select (subscribed employees), Request Type dropdown (locked when coming from a source doc), Line Items table or source-locked cards, Attachments, Signature panel (ApprovalSignatureTable), footer with Save Draft / Send / Edit / Copy depending on mode.
- `/board/approval/[documentNo]` - full-page approval detail (opened by row click for non-CA rows; lives under the Board module).

## Data Model / Fields
`Approval` (`src/lib/mockData/approvals.mock.ts`):
- `id`, `documentType` (e.g. "Approval", "Expense Approval", "Bill Approval", "Cash Advance"), `documentNo` (e.g. `VO_260511_001` via `nextApprovalDocNo`).
- `title`, `subject`, `description`.
- `expensesKHR`, `expensesUSD`, `totalAmountKHR`, `totalAmountUSD` (USD column shown green when > 0).
- `date`, `scheduledDate`, `requestedDate` (all stored as `dd-mm-yyyy`).
- `requestor` (auto = current user), `approver` (from subscribed Employees), `requestType` (Expense / Bill / Payroll / Cash Advance approval).
- `status`: `Draft | Pending | Completed | Rejected`.
- `lineItems[]`: `{ id, purposeAccount, contact, description, amountKHR, amountUSD }`. Line item `id` prefixes `bill-` / `receipt-` link back to the source document.
- `attachments[]`: filenames.
- `payrollPayload?` (`PayrollApprovalPayload`): employeeCount, currency, totalEarnings, totalDeductions, netSalary, breakdown (earnings/deductions arrays). Drives the No. of Employees panel.

## Integrations
- Expenses (Receipts) -> Approvals: bulk Request Approval on selected Receipts creates a new Approval with `requestType = "Expense approval"`, `documentTypeOverride = "Expense Approval"`, and source-locked line items prefixed `receipt-{id}`. Receipts get `approvalRef` stamped on save.
- Purchases (Bills) -> Approvals: same pattern, line item ids prefixed `bill-{id}`, Bills carry an `approvalRef`. On Approval Delete the page calls `rollbackSourceDocs` to clear `approvalRef` on referenced bills/receipts.
- Payroll Book -> Approvals: opens drawer pre-filled with `payrollPayload`, locks Request Type to Payroll approval.
- Cash Advances -> Approvals: `useCashAdvancesStore` ledgers' `requests[]` are mapped into synthetic `Approval` rows (id prefix `ca_req__`); clicking opens `CashAdvanceRequestDialog`, not the standard detail page.
- Board module: completed/pending approvals are reviewed at `/board/approval/[documentNo]`.
- Settings (Employees): the Approver dropdown is populated from `useEmployeesStore` filtered by `subscribed && status === "Active"` (matches the WABOOKS Menu Entitlement model - permissions per Subscribed Employee).
- Reports / Cash-Book: Completed approvals are the upstream evidence for downstream postings (consumed indirectly via Bills / Receipts / Payroll once they flip to Approved).

## Notes / Open Items
- V1 parity: signature block (ApprovalSignatureTable), source line item locking, requestor/approver flow, Excel export, voucher numbering format `VO_YYMMDD_NNN`.
- The page redirect at `/expenses/page.tsx` sends users to Receipts, not Approvals - matches V1 default tab.
- Cash Advance rows are virtual (synthesized from a separate store) and are excluded from bulk Approve/Reject/Delete and from row selection (checkbox hidden).
- Drafts are saved but the column set does not show a Draft KPI - drafts still count toward "All Approvals" but not Pending/Completed/Rejected buckets.
- Approver list falls back to the persisted name even if the employee is no longer in the active list (graceful degradation note in drawer code).
- Skeleton/mock: persistence is `localStorage` via `saveApprovals()`; no real API. The `approvalHistory` array on Cash Advance requests is the only audit trail surfaced (mapped to a single "Approved by" name in the synthesized row).
- Open: no email/notification to approver; no SLA / due-date escalation; no multi-step approver chains (single approver per request).
