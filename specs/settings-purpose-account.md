# Purpose / Account Settings

## Purpose
Purpose / Account Settings defines the dropdown list of business reasons (a.k.a. "purposes" or "G/L account labels") used to categorise money flows. The Administrator maintains two parallel lists: one for **credits** (Sales / money in) and one for **debits** (Expense / Bill / money out). These purposes populate the Purpose dropdown on Cash Book, Banking Credit/Debit Confirmation, Cash Advances, and matching rules so transactions can be classified consistently.

## Business Workflow
1. Open Settings → Purpose / Account.
2. Two accordion sections appear: "Please set Purpose/Account for Sales" (credit direction, default open) and "Please set Purpose/Account for Expense/Bill" (debit direction).
3. In each section's table, manage existing rows:
   - Toggle Active on/off per row.
   - Move a row up or down with the chevron buttons to reorder how it appears in dropdowns elsewhere.
   - Remove a row with the round minus button.
4. Click [Add Purpose] to open the bulk-edit dialog: edit any existing row's Name / Description inline, delete rows, or add new rows via the bottom Add (`+`) button.
5. Save the dialog to commit all draft changes to the store at once.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/purpose-account/page.tsx` — single page, two `AccordionSection`s reusing a shared `PurposeTable` component parameterised by `direction`.
- `PurposeTable` for credit and debit, each with: name, description, Active Switch, Up/Down reorder buttons, Remove button.
- Add Purpose dialog: max-width 3xl, table of editable draft rows, inline edit / delete actions, bottom row with a clear-form (`Minus`) and add (`+`) action.
- Persistence via `usePurposeStore` (Zustand persist) with selector hook `usePurposesByDirection(direction)`; mutations: `setItems`, `removeItem`, `toggleActive`, `moveItem`.
- Confirmation toasts for add / remove (`settings.purpose.toasts.added`, `removed`).
- Localized strings via `t("settings.purpose.*")`.

## Key Screens
- Route: `/settings/purpose-account`
- Layout: vertical stack of two accordion sections; "Sales" defaults open.
- Each section renders a table card and an [Add Purpose] link below it.
- Add Purpose dialog: 3xl, scroll table; Cancel / Save footer.

## Data Model / Fields
- `PurposeItem`: `id`, `name`, `description`, `active: boolean`, `direction: "credit" | "debit"`.
- Store shape (`usePurposeStore`): an ordered list of `PurposeItem`s, persisted; selector `usePurposesByDirection` filters by direction while preserving order.
- IDs generated as `${direction[0]}${Date.now()}` (e.g. `c1700...` for credit, `d1700...` for debit).

## Integrations
- Credit purposes feed the Purpose dropdown on **Banking → Credit Confirmation** (USD and KHR) and the A/R Auto-Matching rules in Environment Settings → Collections.
- Debit purposes feed **Banking → Debit Confirmation**, **Cash Book** debit entries, **Cash Advances**, and the A/P Auto-Matching rules in Environment Settings → Payments.
- Order set here drives the dropdown order in those screens; only Active purposes appear.
- Reports module groups transactions by Purpose for the Sales by Purpose and Expenses by Purpose breakdowns.

## Notes / Open Items
- Two independent ordered lists (credit, debit) — there is no shared catalogue; a "Rent Paid" purpose for debit and a "Rent Received" purpose for credit are separate rows.
- The Add Purpose dialog uses a draft-state pattern: all edits are local until Save; Cancel discards them.
- Inactive purposes remain in the list (and store) but are hidden from downstream dropdowns.
- No bulk import or template — purposes are typically a small fixed set per business.
- The `Maximize2` icon in the dialog header is non-functional (a V1 visual placeholder).
- KHR/USD does not apply to this screen — purposes are currency-agnostic labels.
