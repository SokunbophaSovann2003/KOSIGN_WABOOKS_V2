# Cash Advances

## Purpose
Cash Advances tracks money handed out to employees or projects before formal expense settlement — a common practice in Cambodian SMBs where a manager, sales rep, or site engineer receives a float, spends against it, and later settles with receipts. Each "ledger" is a per-person or per-purpose float account with its own balance, assignees, and signature workflow.

## Business Workflow
1. Owner creates a Cash Advance ledger (e.g. "CEO's Cash Advances", "DEV GLOBAL site"), picks currency, color bar, paying bank account, and assigns one or more users.
2. A debit transaction is recorded each time cash is paid out to the assignee (decreasing the ledger balance).
3. A credit transaction is recorded when the assignee returns unused cash or when a settlement clears outstanding debits.
4. The assignee can submit a Cash Advance Request before disbursement; the request goes through an approval chain (Pending → Approved / Rejected) with first-manager, account-manager and BM/HQ signatures.
5. Outstanding (Open) debit transactions are bundled into a Settlement document with a subject, document no., total amount, and signatures; once settled, those transactions become read-only.
6. Owner reviews three tabs on the ledger detail page: Transactions, Settlements, Requests.
7. Inactive ledgers are hidden by default but can be shown via the status tabs.

## What's Implemented (V2)
- List page: `src/app/(dashboard)/banking/cash-advances/page.tsx` — card list of ledgers grouped by Active / Inactive / All status tabs.
- Detail page: `src/app/(dashboard)/banking/cash-advances/[id]/page.tsx` — three tabs (Transactions, Settlements, Requests) with bulk Settle / Request actions.
- Components in `src/components/cash-advances/`:
  - `CashAdvanceLedgerDialog.tsx` — create/edit a ledger (name, currency, bank account, payment method, assignees, color bar, active flag).
  - `CashAdvanceTxDialog.tsx` — create/edit a debit or credit transaction; auto-creates a linked Cash Book entry.
  - `SettlementDialog.tsx` — bundle selected transactions into a settlement document with subject, description, signatures.
  - `CashAdvanceRequestDialog.tsx` — request flow with approval history and signatures.
  - `SignatureGrid.tsx` — 4-slot signature row (Requester / 1st Manager / Account Manager / BM HQ / Extra).
  - `UserManagementDialog.tsx` — manage which employees are assigned to the ledger.
- Store: `src/stores/cashAdvancesStore.ts` (Zustand) — CRUD for ledgers, transactions, settlements, requests; mirrors balance recalculation.
- Seed data: `src/lib/mockData/cashAdvances.mock.ts`.

## Key Screens
**List route:** `/banking/cash-advances`
- PageHeader, status tabs (Active / Inactive / All with counts), Excel / Print / New Ledger buttons.
- Each ledger renders as a horizontal card with left color bar, name, bank account & payment method, AssigneeDropdown, last transaction (+/- amount and date), bold balance (green positive / red negative), and a kebab menu (User Management / Edit / Delete).

**Detail route:** `/banking/cash-advances/[id]`
- Header: back arrow, ledger name + bank/currency, balance card, AssigneeDropdown, Edit, Delete.
- Tabs: Transactions (Open vs Settled badge per row), Settlements, Requests.
- Transactions table columns: select | Date | Name | Purpose/Account | Amount (signed, color-coded) | Balance | Reference | Status | Actions. Selected row + Debit → Request button; one or more selected → Settle button.
- Settlements table columns: Date | Document No. | Subject | Transactions | Requested By | Requested On.
- Requests table columns: Date | Document No. | Subject | Amount | Status (Pending / Approved / Rejected) | Requested By | Requested On.

## Data Model / Fields
`CashAdvanceLedger` (see `src/types/cashAdvances.types.ts`):
- `id`, `name`, `balance`, `currency` (USD / KHR), `lastTxDate`, `lastTxAmount`, `lastTxType`, `paymentMethod`, `assignees[]`, `isActive`, `colorBar`, `bankAccount`
- `transactions[]`, `settlements[]`, `requests[]`

`CashAdvanceTransaction`: `id`, `date`, `name`, `amount`, `balance`, `purposeAccount`, `description`, `reference`, `type` (Debit / Credit), `settlementId?`, `linkedCashBookEntryId?`.

`CashAdvanceSettlement`: `id`, `date`, `documentNo`, `subject`, `description`, `noOfTransactions`, `totalAmount`, `balanceForwarded`, `totalCredit`, `totalDebit`, `endingBalance`, `signatures` (SignatureRow), `requestedOn`, `requestedBy`, `transactionIds[]`.

`CashAdvanceRequest`: `id`, `date`, `documentNo`, `subject`, `description`, `beneficiaryAccount`, `scheduledDate`, `requestingAmount`, `noOfRequests`, `signatures`, `requestedOn`, `requestedBy`, `transactionId`, `status` (Pending / Approved / Rejected), `approvalHistory[]`.

Currency formatting uses `formatCurrency` — USD shows `$`, KHR shows `R` prefix.

## Integrations
- **Cash Book:** every cash-advance transaction writes a linked Cash Book entry; deleting the cash-book entry or the advance transaction cascades the reverse. Link fields: `linkedCashBookEntryId` on the advance side and `linkedAdvanceLedgerId` / `linkedAdvanceTxId` on the Cash Book side.
- **Contacts (employees):** assignees and signature slots pull from `mockUsers`.
- **Banking accounts:** the `bankAccount` field references an account in Account Management (free-text label that should match an account in `mockUSDAccounts` / `mockKHRAccounts`).
- **Approvals:** settlements and requests use the SignatureGrid pattern shared with Expenses/Payroll approval flows.
- **Reports:** settlement and request totals feed cash-flow and expense reports (when reports are built out).

## Notes / Open Items
- V1 reference: ledger card layout (color bar, balance on the right, kebab menu) and three-tab detail view mirror V1 1:1.
- Settlements lock the underlying transactions: once a transaction has a `settlementId` it cannot be edited or selected for re-settlement.
- Approval history is stored per-request but the actual approval routing is not wired to a global approval queue yet.
- Deletion is blocked if the ledger still has transactions.
- Color bar selection and AssigneeDropdown are reused from V1 patterns.
- Skeletons: SignatureGrid renders printable/exportable layout but there is no e-signature integration.
