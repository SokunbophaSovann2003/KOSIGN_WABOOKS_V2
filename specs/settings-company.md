# Company Settings

## Purpose
The Company Settings screen captures the legal identity, branding assets, designated Administrators, supporting documents, and billing/subscription information for the WABOOKS tenant. It is configured by the company owner or an Administrator and acts as the source of truth that downstream modules (Invoice, Reports, Approval, Banking) consume for headers, seals, QR codes, and VAT TIN display.

## Business Workflow
1. Administrator opens Settings → Company.
2. On the Profile tab, click Edit to enter Khmer Name, English Name, VAT TIN, Representative, telephone, fax, email, and address (line 1, line 2, city, country).
3. Upload Logo (200x100), Company Seal (300x300), and Invoice QR Code (300x440); each accepts PNG, JPG, GIF up to 2 MB.
4. Save the profile; required fields are validated client-side.
5. Manage Administrators: open the Manage dialog, search by name/email/ID from existing Users, promote to Administrator, or demote (Delete) back to User.
6. Add the Business License and any other Documents (images or PDF, up to 5 MB each).
7. Switch to the Billing tab to review Subscription Date, Subscriber, current Plan, and Payment Information; use Change to update payment bank/account, or Change Plan to switch between Starter/Professional/Enterprise tiers.

## What's Implemented (V2)
- `src/app/(dashboard)/settings/company/page.tsx` — single page with two tabs (Profile, Billing).
- Profile tab cards: Basic Information (inline edit pattern), Administrator (avatar strip + Manage dialog), Documents (Business License tile + Other Documents tiles).
- Billing tab: gray-bar rows for Subscription Date, Subscriber, Subscribed Plan, Payment Information; Change Plan button opens radio dialog with three plans.
- Dialogs: Change Payment Information, Manage Administrator (search + promote/demote), Change Plan.
- Image upload helpers (`fileToDataUrl`) with 2 MB cap for images, 5 MB cap for documents.
- Persistence via `useCompanyProfileStore` (Zustand persist) including `form`, `logoUrl`, `sealUrl`, `qrUrl`, `businessLicense`, `documents`, `currentPlan`, `paymentInfo`.
- Hydration-safe rendering with skeleton placeholders before persist rehydrates.

## Key Screens
- Route: `/settings/company`
- Tabs: Profile, Billing
- Profile layout: full-width cards in a stack; each Basic Information row uses a 200px label / value grid, with red-dot required markers.
- Billing layout: 200px label / value rows on top and bottom borders, followed by a Change Plan button.

## Data Model / Fields
- `CompanyForm`: `nameKh`, `nameEn`, `vatTin`, `representative`, `telCode`, `telNumber`, `faxCode`, `faxNumber`, `emailUser`, `emailDomain`, `addressLine1`, `addressLine2`, `city`, `country`.
- Branding assets (data URLs): `logoUrl`, `sealUrl`, `qrUrl`.
- Documents: `businessLicense` (single asset) and `documents: CompanyDoc[]` (each with `id`, `name`, `url`).
- Administrator list is derived from `useUsersStore` filtered by `role === "Administrator"`.
- Billing: `currentPlan` (`starter` | `professional` | `enterprise`), `paymentInfo` (`bank`, `accountNumber`, `accountHolder`).
- Country options: Cambodia, Thailand, Vietnam, Laos, Singapore, Malaysia, US, UK. Banks: ACLEDA, ABA, Canadia, Wing, Sathapana, Prince Bank, Chip Mong, Kookmin.

## Integrations
- Logo, Seal, VAT TIN, address, telephone are pulled by Environment Settings invoice/approval/report previews.
- Invoice QR Code is consumed by Invoice and Receipts modules when `displayKhqr` is enabled in Environment.
- Administrators are sourced from the central Users store and feed back into User Management.
- Payment Information appears on invoices and receipts as the company's default collection account.

## Notes / Open Items
- Inline edit pattern matches V1 (single Edit button toggles all rows into input mode; Save validates required fields).
- VAT TIN is rendered character-by-character into bordered boxes on previews (mirrors V1 invoice header).
- Billing tab is UI-only; plan changes and payment changes are persisted client-side via Zustand and not wired to any backend.
- Plan IDs are localized through `t("settings.company.billing.*")` keys; pricing is shown as USD only (`$19/$49/$99`).
