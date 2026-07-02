# Environment Settings

## Purpose
Environment Settings is the central configuration switchboard that controls how every transactional module (Sales Invoice, Bills, Cash Book, Banking, Payroll, Reports) renders, calculates, and approves documents. Administrators tune document layout, numbering, currency rounding, taxation rates, balance-forwarding opening balances, auto-matching rules, and approval-table layouts here so the rest of the app stays consistent across the tenant.

## Business Workflow
1. Administrator opens Settings → Environment.
2. Expand the relevant accordion section (Add/Issue, Collections, Payments, Balance Forwarding, Reports).
3. Toggle switches, choose radio options, edit invoice/tax/WHT tables, or open the A/R or A/P Balance Forwarding dialog to set opening balances per contact.
4. Watch the inline live previews update (invoice table, KHQR header, approval block table, report header).
5. Click Save at the bottom; all section changes are committed to the `invoiceSettingsStore` (the dialog-specific A/R and A/P balance edits persist immediately on dialog Save and are independent of the global Save bar).

## What's Implemented (V2)
- `src/app/(dashboard)/settings/environment/page.tsx` — five accordion sections.
- Section 1 — Add/Issue: Invoice Settings (note, seal toggle, company email), Invoice No. Format (prefix, date format YYYYMMDD/YY/YYMM, counting digits 2-4), KHQR & VAT TIN display toggles, Contacts Settings (default currency, require Tax ID, contact categories, billing PIC autofill, inactive contacts), Item Management (toggles for Items, Spec, Project/Site, Discount), Taxation table (VAT rates, add/edit/delete inline), WHT table (same pattern), Exchange Rate (Fixed `USD 1 = KHR X` or NBC), Currency Conversion rounding (Up/Off/Down/None), Decimal Place Settings.
- Section 2 — Collections: Auto-match credit + history dialog, A/R Matching mode (Manage by Contact / Manage by Sales).
- Section 3 — Payments: Auto-match debit + history dialog, Use Approval for Expenses, Use Approval Table (1-5 blocks + Approval Date), Display Logo / Drafter, Approval Preview, Payroll toggle (`payrollEnabled`) + Payslip note + Send Email preview.
- Section 4 — Balance Forwarding: A/R toggle + Setup dialog (contact + currency + opening balance), A/P toggle + Setup dialog. Both dialogs persist directly to store on Save.
- Section 5 — Reports: Use Approval Table for Reports, block count 1-5, Approval Date, custom column names, Display Logo, Display Print Date, live Sales Report preview.
- Live previews: Invoice line-item table (bilingual), KHQR header with VAT TIN boxes, Approval block table, Sales Report header.
- Persistence via `useInvoiceSettingsStore` (Zustand persist); hydration-aware sync into local form state.

## Key Screens
- Route: `/settings/environment`
- Layout: vertical accordion sections, default Section 1 open.
- Save bar appears when `hasChanges` is true (sticky bottom).
- Dialogs: A/R Balance Forwarding Setup, A/P Balance Forwarding Setup, Auto Matching History (Credit / Debit — sample data scaffold), Edit Tax row, Edit WHT row.

## Data Model / Fields
- Invoice: `invoicePrefix`, `useDefaultInvoiceFormat`, `invoiceDateFormat`, `invoiceCountingDigits`, `useCompanyEmail`, `companySealToggle`, `displayVatTin`, `displayKhqr`, `noteOnInvoice`.
- Items: `useItem`, `useSpec`, `useProjectSite`, `useDiscount`.
- Taxation: `vatRates: VatRate[]` and `whtRates: WhtRate[]` — each row `{ name, description, rate, active, system }`.
- Currency: `exchangeRateMode` (`nbc` | `fixed`), `fixedRate`, `roundMode` (`up`/`off`/`down`/`none`), `decimalMode` (`up`/`off`/`down`), `contactDefaultCurrency` (USD | KHR).
- Contacts: `requireTaxId`, `useContactCategories`, `autoFillBillingPic`, `showInactiveContacts`.
- Balance Forwarding: `arBalanceForwardingEnabled`, `apBalanceForwardingEnabled`, `arBalances: Record<contactId, string>`, `apBalances: Record<contactId, string>`.
- Collections: `autoMatchCredit`, `arMatching` (`contact` | `sales`).
- Payments / Approval: `autoMatchDebit`, `useApprovalForExpenses`, `useApprovalTableForApproval`, `approvalBlocks` (1-5), `approvalDate`, `displayLogoOnApproval`, `displayDrafterOnApproval`.
- Payroll: `payrollEnabled`, `payslipNote`.
- Reports: `useReportApproval`, `reportBlocks`, `reportApprovalDate`, `reportShowLogo`, `reportShowPrintDate`, `reportApprovalColumns: string[]`.

## Integrations
- Drives invoice header, table, and footer rendering in Sales Invoice, Quotation, Receipts, Bills.
- `payrollEnabled` gates the entire Settings → Payroll page (shows disabled-state empty card otherwise).
- `useProjectSite`, `useDiscount`, `useSpec` toggle columns in transaction line items.
- VAT and WHT rates feed line-item dropdowns and tax calculation across Invoice and Bill.
- A/R and A/P opening balances populate the starting balance for each Contact's ledger.
- Approval block layout is rendered on Cash Book, Expenses, Cash Advances, and Receipts approval forms.
- Report approval columns/blocks render at the top right of every report PDF/print view.
- KHQR display toggle controls whether the invoice footer shows the QR Code uploaded in Company Settings.

## Notes / Open Items
- Heavy use of V1 patterns: accordion sections, live inline previews mixing Khmer (`font-khmer`) and English, gray "section header" rules.
- KHR previews use the `"R"` prefix everywhere (per project convention — never `៛`).
- Auto Matching History (Credit/Debit) is a UI scaffold with sample rows only; no real engine wired.
- A/R and A/P Balance Forwarding dialogs commit independently to avoid leaking edits into the global Save state.
- Hydration pattern: `useEffect` re-syncs local draft once `_hasHydrated` becomes true, intentionally not on every store mutation.
- System-defined VAT/WHT rows have `system: true` and are not editable or deletable.
