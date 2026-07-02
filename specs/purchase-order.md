# Purchase Order

## Purpose
The Purchase Order (PO) module lets the business formally request goods or services from a vendor before any invoice is received. It captures vendor details, line items, dates and totals at issue time, then acts as the upstream document for a Bill once the goods/services arrive. POs are not accounting entries on their own — they are a commitment record that drives downstream Bill creation.

## Business Workflow
1. Draft a PO via "Add" (or copy an existing PO). New POs start in status `Pending`.
2. Review and approve internally — status flips to `Approved` (status is editable inline from the detail modal).
3. Send the PO to the vendor by email. The list supports bulk send, but only when all selected POs belong to the same contact (enforced by `canSendSelection`).
4. When goods/services are received and the vendor invoice arrives, click "Convert to Bill" on the detail modal. The PO header, items and totals are seeded into sessionStorage and the New Bill modal opens pre-filled in copy mode.
5. The PO can be marked `Completed` once the matching Bill has been entered, or `Rejected` if cancelled.

## What's Implemented (V2)
- List page at `/purchases/purchase-order` using the V1 Contacts table pattern (`ContactsDataTable`, `V1Pagination`).
- Date range filter (`AdvancedDateRangePicker`, default last 30 days) + search across name, document number, and description.
- DataTable with persisted sorting (`wabooks_po_filter_sorting`), persisted page/pageSize, 12 toggleable columns via `ViewSetting`.
- Row click opens `PODetailModal`; per-row Memo button (sticky-note icon with count badge from `useMemoStore`).
- Toolbar: Send (bulk, same-contact only), Copy (single selection), Add, View settings, Excel export, Print, plus the date range picker.
- `NewPurchaseOrderModal` — full PO form (header + line items + attachments). Supports `create`, `edit`, `copy` modes; copy regenerates `poNo` and resets status to `Pending`.
- `PODetailModal` — full read view with inline status editor, line item table, Edit / Delete / Print / Send / Convert-to-Bill actions.
- `PurchaseOrderPreview` — print/email-ready PO rendering used inside the Send Email dialog preview.
- Excel export (`exportPurchaseOrdersToExcel`) honouring the active date range as the report period, and table print (`printTable`).
- `SendEmailDialog` integration with pre-filled subject and body using the first selected PO's contact + amount.
- `ConfirmDeleteModal` for delete (single or bulk) with pluralized copy.
- Currency totals footer rendered inline in the table footer — separate Total(KHR) and Total(USD) rows with transaction counts.
- MemoPanel keyed by `po-{id}`.

## Key Screens
- `src/app/(dashboard)/purchases/purchase-order/page.tsx` — `/purchases/purchase-order`. List view in the V1 "contained card" layout: title row (View / Excel / Print / Add) + toolbar row (Send / Copy / date range + Search) + bordered table with inline totals footer + V1Pagination.
- `NewPurchaseOrderModal` — Dialog (maximizable). Header fields, line item editor, attachments, save.
- `PODetailModal` — Dialog (maximizable). Header summary with inline-editable status `Select`, line items, footer actions including "Convert to Bill".

## Data Model / Fields
Source: `src/lib/mockData/purchaseOrders.mock.ts` (types are defined inline in the mock file rather than a separate `types/` file).

Header (`PurchaseOrder`)
- `id`, `poNo` (e.g. `PO-20250430001`), `date` (dd-MM-yyyy)
- `name`, `contactId` (link to Contacts), `taxId`, `representative`
- `currency` (`USD` | `KHR`), `exchangeRate`
- `billingInfo` (multi-line vendor block — analogous to Bill's `issuerInfo`)
- `paymentTerms?` (optional), `issueDate`, `dueDate`
- `description`, `notes`
- `status` (`Pending` | `Approved` | `Rejected` | `Completed`)
- `author`, `lastModifiedDate`, `lastModifiedBy`

Line items (`PurchaseOrderItem`)
- `id`, `item`, `specification`, `quantity`, `uom`
- `unitPrice`, `amount`, `tax`, `taxAmount`, `remarks`

Totals
- `subtotal`, `tax`, `total`, `totalKHR`

Attachments — handled via `AttachmentField` in the modal (file list; not yet persisted on the type).

## Integrations
- PO → Bill: `handleConvertToBill` builds a draft Bill from the PO (mapping `billingInfo` → `issuerInfo`, items, totals, KHR conversion, status `Open`, empty `approvalRef`), writes it to `sessionStorage["wabooks_convert_to_bill"]`, and routes to `/purchases/bill`. The Bill page picks it up, opens `NewBillModal` in copy mode, and lets the user finalise.
- PO → Email: `SendEmailDialog` is opened from the toolbar with a pre-filled subject and body templated from the first selected PO and the company name from `useCompanyProfileStore`.
- Vendor link: header uses `contactId` referencing Contacts; bulk send is gated to same-contact selections.
- Item catalog: line items reference items by `item` name (linked to the Items catalog in the modal).
- Memos: keyed by `po-{id}` via `useMemoStore` (shared store with Bills and other modules).
- Document numbering: `generatePurchaseOrderNo()` from `src/lib/utils/docNumber.ts` mints sequential `PO-YYYYMMDDNNN` numbers.

## Notes / Open Items
- V1 patterns applied: contained card layout, ContactsDataTable + V1Pagination, View settings, inline totals footer per currency, date range default of last 30 days, KHR symbol `R`.
- PO has no KPI card row (unlike Bill) — V1 PO list does not surface status KPIs.
- No approval workflow on PO — `approvalRef` does not exist on the PO type; approvals live on the Bill side. Status flow `Pending → Approved → Completed` is a manual inline status change in the detail modal, not a multi-step approval drawer.
- No "Receive" step — there is no goods-receipt note; receipt is implicit when Convert-to-Bill is used.
- Send action shows a confirmation dialog and toasts success; no actual email transport is wired.
- Excel-bulk-upload import is not implemented for PO (Bill has an Upload button; PO does not).
- Attachments wired through `AttachmentField` in the modal but not persisted on the `PurchaseOrder` type.
- Status `Rejected` is in the type union but has no dedicated UI affordance beyond inline selection.
- Mock data persists to localStorage via `savePurchaseOrders()` — no backend yet.
- The PO types are defined inline in `purchaseOrders.mock.ts` rather than in `src/types/`; consider moving them to `src/types/purchaseOrder.types.ts` for consistency with Bill.
