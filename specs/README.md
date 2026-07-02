# WABOOKS V2 — Project Status

A 1:1 UI clone of WABOOKS V1, rebuilt on a modern Next.js stack. Target users are Cambodian SMBs running their books in KHR and USD. Currently a UI-complete frontend wired to in-memory mock stores; no real backend integration yet.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| UI primitives | shadcn/ui on Radix + Base UI |
| Styling | Tailwind CSS 3.4 |
| State | Zustand stores (per domain, under `src/stores/`) |
| Forms | React Hook Form + Zod |
| Tables | @tanstack/react-table |
| Charts | Recharts |
| Date | date-fns |
| Excel export | xlsx |
| Data | Mock data in `src/lib/mockData/`; no API calls in production yet |

## Build Principles (V1 clone discipline)

- **1:1 V1 parity**: every screen must look and behave like V1 unless explicitly redesigned. Cross-check against `specs/v1-reference/` before deviating.
- **Design tokens**: shared spacing, color, and typography rules — gray-bar section headers, blue vertical-bar accents (`w-1 h-4 bg-blue-500`), V1Pagination component.
- **Reusable patterns**: `ContactsDataTable`, `V1Pagination`, edit-inline forms, Bulk Upload pattern, gray-bar section blocks. Reuse before building new.
- **KHR currency symbol**: always render KHR as `R` prefix (e.g. `R1,200,000`). Never use `₭`. `formatKHR()` enforces this.
- **Permissions**: Menu / feature entitlement is granted **per Subscribed Employee** directly — not via roles. See `settings-menu-entitlement.md`.
- **Dual currency**: KHR and USD coexist on most accounting screens. Cross-currency totals are kept separate (no auto-aggregation) except on Profit & Loss where a user-supplied exchange rate converts to a base currency.
- **No backend yet**: every store is Zustand + mock data. API client scaffolds under `src/lib/api/` are stubs.

## Feature Status Matrix

Legend: **Done** = production-shape UI + logic on mock data · **Partial** = key flows work, some columns/actions are placeholders · **Skeleton** = page exists with table or layout but most actions wired to TODO.

### Contacts
| Feature | Status | Doc |
|---|---|---|
| Contacts (list / add / detail / trash / upload) | Done | [contacts.md](contacts.md) |

### Sales
| Feature | Status | Doc |
|---|---|---|
| Quotation | Done | [quotation.md](quotation.md) |
| Invoice | Done | [invoice.md](invoice.md) |

### Purchases
| Feature | Status | Doc |
|---|---|---|
| Purchase Order | Partial | [purchase-order.md](purchase-order.md) |
| Bill | Partial | [bill.md](bill.md) |

### Expenses
| Feature | Status | Doc |
|---|---|---|
| Approvals | Partial | [expenses-approvals.md](expenses-approvals.md) |
| Receipts | Partial | [expenses-receipts.md](expenses-receipts.md) |

### Banking
| Feature | Status | Doc |
|---|---|---|
| Cash Book | Done | [cash-book.md](cash-book.md) |
| Cash Advances | Partial | [cash-advances.md](cash-advances.md) |
| Cheque | Partial | [cheque.md](cheque.md) |
| KHR Accounts | Partial | [banking-khr.md](banking-khr.md) |
| USD Accounts | Partial | [banking-usd.md](banking-usd.md) |
| Loan | Skeleton | [loan.md](loan.md) |
| Payroll Book | Partial | [payroll-book.md](payroll-book.md) |
| Time Deposit | Skeleton | [time-deposit.md](time-deposit.md) |
| Account Management | Done | [banking-account-management.md](banking-account-management.md) |
| Account Permission | Skeleton | [banking-account-permission.md](banking-account-permission.md) |

### Reports
| Feature | Status | Doc |
|---|---|---|
| Banking (Daily Cash, Daily Financial) | Partial | [reports-banking.md](reports-banking.md) |
| Business (P&L, Status, AR, AP, Sales/Expense Ledger) | Done | [reports-business.md](reports-business.md) |
| E-Filing (Sales/Purchases/Salary/Withholding) | Partial | [reports-e-filing.md](reports-e-filing.md) |

### Board (internal messaging / approvals)
| Feature | Status | Doc |
|---|---|---|
| Approval | Partial | [board-approval.md](board-approval.md) |
| Article | Partial | [board-article.md](board-article.md) |
| Comments (`c/`) | Skeleton | [board-c.md](board-c.md) |
| My Posts | Partial | [board-my-posts.md](board-my-posts.md) |
| Received | Partial | [board-received.md](board-received.md) |
| Sent | Partial | [board-sent.md](board-sent.md) |

### Settings
| Feature | Status | Doc |
|---|---|---|
| Company | Done | [settings-company.md](settings-company.md) |
| Employees | Done | [settings-employees.md](settings-employees.md) |
| Environment | Partial | [settings-environment.md](settings-environment.md) |
| Items | Done | [settings-items.md](settings-items.md) |
| Menu Entitlement | Done | [settings-menu-entitlement.md](settings-menu-entitlement.md) |
| Mobile Notification | Partial | [settings-mobile-notification.md](settings-mobile-notification.md) |
| Payroll | Done | [settings-payroll.md](settings-payroll.md) |
| Project / Site | Skeleton | [settings-project-site.md](settings-project-site.md) |
| Purpose / Account | Done | [settings-purpose-account.md](settings-purpose-account.md) |
| Tax & Accountant | Partial | [settings-tax-accountant.md](settings-tax-accountant.md) |
| User Management | Done | [settings-user-management.md](settings-user-management.md) |

## High-Level Summary

- **Strongest areas**: Contacts, Sales (Quotation + Invoice), Cash Book, Reports → Business (P&L, AR/AP, Ledgers), most of Settings. These are V1-faithful and end-to-end usable on mock data.
- **Mid-progress areas**: Purchases (Bill / PO), Expenses, most Banking sub-features beyond Cash Book, Reports → Banking, Reports → E-Filing, Board.
- **Lightest areas**: Loan, Time Deposit, Banking Account Permission, Project/Site, Board Comments. Routes exist; tables and create flows are placeholders.
- **No backend wiring yet**: all data flows through Zustand stores fed from `src/lib/mockData/`. The `src/lib/api/` directory contains client scaffolding (axios + react-query) but production endpoints are not connected.
- **Cambodia-specific tax compliance**: E-Filing screens produce the four GDT-shaped templates (Sales/Purchases VAT, Salary, Withholding). Templates are downloaded and uploaded manually to the GDT portal — there is no direct API.

## Cross-Cutting Items Worth Knowing

- **Auth**: `useAuthStore` provides current user (display name appears on e-filing audit, board posts, etc.). Login screens live under `src/app/(auth)/`.
- **Layout & navigation**: persistent sidebar + topbar under `src/components/layout/`. Sidebar collapse state in `sidebarStore`.
- **Tables**: standardised on `@tanstack/react-table` with the V1Pagination component for footer paging across every list screen.
- **Export**: Excel via `src/lib/export-excel.ts`; print via `src/lib/print-table.ts`. No PDF export anywhere yet.
- **Validation**: Zod schemas live under `src/lib/validations/`, wired into React Hook Form on every create/edit dialog.
- **Persistence**: most user-facing filters (date ranges, currency, search) use `usePersistedState` to survive navigation across tabs.

## How to Use These Docs

- **Onboarding a new collaborator** → read this README, then the docs for the 3–4 modules they will touch.
- **Picking up an unfinished feature** → open its `<feature>.md`, jump to "What's Implemented (V2)" and "Notes / Open Items".
- **Adding a new screen** → follow the V1 patterns documented in `contacts.md` and `cash-book.md` (the most thoroughly cloned features). Always cross-check `specs/v1-reference/` first.
- **Status drift** → when a feature's status changes (Skeleton → Partial → Done), update its row in the matrix above **and** the corresponding `<feature>.md`.
