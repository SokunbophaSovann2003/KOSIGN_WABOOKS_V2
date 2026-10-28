# Mobile Notification Settings

## Purpose
Mobile Notification Settings lets an Administrator (or the logged-in user, scope TBD) decide which push notification categories the WABOOKS companion mobile app should deliver to the subscribed employee's device. The screen groups notifications by business domain (Invoice, Bill, Approval, Banking, Payroll) so noisy categories can be muted without disabling everything.

## Business Workflow
1. Open Settings → Mobile Notification.
2. Review the five grouped cards (Invoice, Bill, Approval, Banking, Payroll).
3. Toggle individual notification types on or off; common types include New Invoice, Invoice Paid, Invoice Overdue, New Bill, Bill Due, Bill Overdue, Approval Request, Approval Approved, Approval Rejected, Large Cash Transaction, Low Bank Balance, Payroll Processed, Payslip Sent.
4. Click Save to persist all preferences in a single batch (unlike Menu Entitlement, this screen uses a manual Save button).

## What's Implemented (V2)
- `src/app/(dashboard)/settings/mobile-notification/page.tsx` — single page, max-width 2xl stacked cards.
- Five sections defined in `SECTIONS` constant: invoice (3 items), bill (3), approval (3), banking (2), payroll (2) — 13 toggles total.
- Local `enabled` state seeded from `useNotificationStore.mobilePrefs` merged over `INITIAL_MOBILE_PREFS` defaults.
- Per-row layout: localized label on the left, Switch on the right.
- Save button calls `saveMobilePrefs(enabled)` and emits a success toast.

## Key Screens
- Route: `/settings/mobile-notification`
- Layout: vertical stack of Cards (max-width `2xl`), header title via shared `PageHeader`. Save button below the last card.

## Data Model / Fields
- `mobilePrefs: Record<settingId, boolean>` persisted in `useNotificationStore`.
- Setting IDs implemented: `inv_new`, `inv_payment`, `inv_overdue`, `bill_new`, `bill_due`, `bill_overdue`, `appr_new`, `appr_approved`, `appr_rejected`, `cash_large`, `cash_low`, `pay_processed`, `pay_slip`.
- Labels and section titles come from the i18n bundle under `settings.mobileNotif.*`.

## Integrations
- Drives downstream push-notification logic in the (separate) WABOOKS mobile app — V2 only writes the preferences; the mobile delivery channel is out of scope.
- Banking categories depend on Banking module events (large transactions, low balance threshold).
- Payroll categories depend on the Payroll module having `payrollEnabled` (set in Environment Settings → Payments).
- Approval categories depend on the Board / Approval workflow producing events.

## Notes / Open Items
- Skeleton-only screen — no actual push delivery wired; preferences are stored client-side via Zustand persist.
- No per-employee scoping yet — the preferences are tenant-wide as written, though the UX strongly implies per-user (a `userId` dimension would be added when the mobile app is integrated).
- "Large Transaction" and "Low Balance" thresholds are not user-configurable in V2.
- Save is a manual button (no auto-save), differing from Menu Entitlement; this matches the V1 reference behaviour.
- Light screen — no list, no filters, no bulk actions.
