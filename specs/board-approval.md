# Board — Approval

## Purpose
Approval is the dedicated Board tab that lists every expense, bill, and payroll approval request flowing through the company, regardless of who raised it or who is approving. It is the team-wide view of the approval system, the same data that drives the Expenses → Approvals workspace but surfaced as a social-style Board feed where requestors and approvers can comment, track status, and print finalized records.

## Business Workflow
1. A user creates an approval from Expenses → Approvals, Purchases → Bills, Payroll Book → Request Approval, or directly from the Board composer (Article composer toggled to Approval mode).
2. The approval is assigned a document type (Approval / Expense Approval / Bill Approval / Payroll Approval), an auto-generated `documentNo` (e.g. `VO_241224_002`), a requestor, an approver, a requested date, a scheduled date, and a list of line items with amounts in KHR and/or USD.
3. The new approval appears in the Approval tab list with status `Pending` (no approver yet) or `Pending — In Progress` (approver assigned). Drafts appear under the Draft tab.
4. Approver opens the detail page, reviews line items (with links back to the source Bill or Receipt where applicable), discusses in the comments side panel, and acts: Approve (`Completed`), Reject (`Rejected`), or leave as Draft.
5. On `Completed`, a faint "PAID" watermark is rendered on the detail screen and the print template becomes available. Once finalized (`Completed` or `Rejected`), Edit and Delete actions are removed.
6. Print produces an A4 portrait approval voucher with the company logo, signature table (1–5 configurable signer columns from Invoice Settings), KHR/USD totals, and a line-item table.

## What's Implemented (V2)
- List page at `/board/approval` with tabs: All, Pending, In Progress, Completed, Rejected, Draft, each with a live count badge.
- Search bar (title, document no., requestor) above the list.
- Detail page at `/board/approval/[docNo]` with a two-column layout: main content + 320 px Comments rail.
- Source linking: line items prefixed `bill-<id>` open `BillDetailModal` in preview; items prefixed `receipt-<id>` open `ReceiptDetailModal`.
- Inline edit via `ApprovalDrawer` (reused from Expenses), preserving original `id`, `documentNo`, `requestor`, and `date`.
- Delete with confirmation via `useConfirmStore`.
- Print template (`ApprovalPrintTemplate`) driven by `useInvoiceSettingsStore` (logo, drafter visibility, column labels, signers, KHR/USD totals).
- "PAID" watermark on Completed approvals (screen only, hidden in print).
- Comments thread (`CommentsThread`) keyed by `approval-<docNo>` persisted to localStorage.

## Key Screens
- **`/board/approval`** — List. Shows the requestor avatar (initials, orange), name, requested date, request type, title, status badge (icon + color), document number (mono), and combined USD/KHR total per row. Cards are full-width with subtle border on hover.
- **`/board/approval/[docNo]`** — Detail. Header breadcrumb (`Home > <documentType>`), Back link, requestor block, kebab menu (Print / Edit / Delete — Edit and Delete hidden once finalized), title, status badge, six metadata rows (Document No., Request Type, Request Date, Scheduled Date, Total Amount, Approver), description, and a horizontally-scrolling row of `SourceCard` chips for each line item.

## Data Model / Fields
`Approval`:
- `id`, `documentType` (Approval / Expense Approval / Bill Approval / Payroll Approval), `documentNo`, `title`, `subject`
- `requestor`, `requestType`, `requestedDate`, `scheduledDate`, `date`
- `approver` (free-text employee name; empty string = unassigned)
- `expensesKHR`, `expensesUSD`, `totalAmountKHR`, `totalAmountUSD`
- `status`: `Pending` | `Completed` | `Rejected` | `Draft`
- `description`
- `lineItems[]`: `id`, `purposeAccount`, `contact`, `description`, `amountKHR`, `amountUSD`
- `attachments[]` (string filenames)
- `payrollPayload?` — set when generated from Payroll Book; carries `employeeCount`, `currency`, `totalEarnings`, `totalDeductions`, `netSalary`, and earnings/deductions breakdown for the No. of Employees panel.

Persisted via `createPersistedArray("wabooks-approvals", …)` in localStorage.

## Integrations
- **Expenses → Approvals**: same `mockApprovals` array; the Board Approval list is a parallel social-feed view of that data.
- **Purchases → Bills**: bills request approval; line items with id prefix `bill-` link back to `BillDetailModal`.
- **Expenses → Receipts**: receipt approvals; line items prefixed `receipt-` link back to `ReceiptDetailModal`.
- **Payroll Book**: payroll approvals carry a `payrollPayload` for the salary breakdown.
- **Settings → Invoice Settings** (`useInvoiceSettingsStore`): controls the print template (signer columns, labels, drafter, logo, approval date row, table-vs-blocks layout).
- **Settings → Company Profile** (`useCompanyProfileStore`): logo on the print template.
- **Home feed**: completed/rejected approvals shown as cards via `approvalToFeedItem` on `/board`, `/board/my-posts`.

## Notes / Open Items
- Approver assignment is a free-text employee name, not a structured FK to Employees.
- Multi-step / multi-approver routing is not implemented — a single `approver` field per record.
- Comments are stored in localStorage per `threadKey`; no server sync, no notifications fired.
- Drafts appear in the list under their own tab; the underlying record uses the same `Approval` shape with `status: "Draft"`.
- The `In Progress` tab is derived (Pending with an approver assigned) — there is no explicit "In Progress" status value.
