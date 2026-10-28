export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/',

  // Contacts
  CONTACTS: '/contacts',
  CONTACTS_ADD: '/contacts/add',
  CONTACTS_EDIT: (id: string) => `/contacts/${id}`,

  // Sales
  QUOTATION: '/sales/quotation',
  INVOICE: '/sales/invoice',
  INVOICE_UPLOAD: '/sales/invoice/upload',
  ACCOUNT_RECEIVABLE: '/sales/account-receivable',

  // Purchases
  PURCHASE_ORDER: '/purchases/purchase-order',
  BILL: '/purchases/bill',
  ACCOUNT_PAYABLE: '/purchases/account-payable',

  // Expenses
  RECEIPTS: '/expenses/receipts',
  APPROVALS: '/expenses/approvals',

  // Banking (includes cash, payroll, bank accounts)
  CASH_BOOK: '/banking/cash-book',
  CASH_BOOK_PURPOSE: '/banking/cash-book/purpose-setting',
  CASH_ADVANCES: '/banking/cash-advances',
  CASH_ADVANCES_DETAIL: (id: string) => `/banking/cash-advances/${id}`,
  PAYROLL_BOOK: '/banking/payroll-book',
  BANKING_USD_INQUIRY: '/banking/usd/account-inquiry',
  BANKING_USD_HISTORY: '/banking/usd/transaction-history',
  BANKING_USD_CREDIT: '/banking/usd/credit-confirmation',
  BANKING_USD_DEBIT: '/banking/usd/debit-confirmation',
  BANKING_KHR_INQUIRY: '/banking/khr/account-inquiry',
  BANKING_KHR_HISTORY: '/banking/khr/transaction-history',
  BANKING_KHR_CREDIT: '/banking/khr/credit-confirmation',
  BANKING_KHR_DEBIT: '/banking/khr/debit-confirmation',
  BANKING_TIME_DEPOSIT: '/banking/time-deposit',
  BANKING_LOAN: '/banking/loan',
  BANKING_CHEQUE: '/banking/cheque',
  BANKING_ACCOUNT_MGMT: '/banking/account-management',
  BANKING_ACCOUNT_PERM: '/banking/account-permission',

  // Reports
  REPORTS_OVERALL: '/reports',
  REPORTS_BUSINESS: '/reports/business',
  REPORTS_BUSINESS_STATUS: '/reports/business/business-status',
  REPORTS_SALES_LEDGER: '/reports/business/sales-ledger',
  REPORTS_EXPENSE_LEDGER: '/reports/business/expense-ledger',
  REPORTS_AR: '/reports/business/account-receivables',
  REPORTS_AP: '/reports/business/account-payables',
  REPORTS_PL: '/reports/business/profit-loss',
  REPORTS_BANKING: '/reports/banking',
  REPORTS_DAILY_CASH: '/reports/banking/daily-cash',
  REPORTS_DAILY_FINANCIAL: '/reports/banking/daily-financial',
  REPORTS_EFILING: '/reports/e-filing',
  REPORTS_EFILING_SALES: '/reports/e-filing/sales',
  REPORTS_EFILING_PURCHASES: '/reports/e-filing/purchases',
  REPORTS_EFILING_SALARY: '/reports/e-filing/salary',
  REPORTS_EFILING_WHT: '/reports/e-filing/withholding-tax',

  // Board (V1 communication / approval board module)
  BOARD_HOME: '/board',
  BOARD_MY_POSTS: '/board/my-posts',
  BOARD_APPROVAL: '/board/approval',
  BOARD_APPROVAL_DETAIL: (docNo: string) => `/board/approval/${docNo}`,
  BOARD_RECEIVED: '/board/received',
  BOARD_SENT: '/board/sent',

  // Settings
  SETTINGS_COMPANY: '/settings/company',
  SETTINGS_EMPLOYEES: '/settings/employees',
  SETTINGS_EMPLOYEES_ADD: '/settings/employees/add',
  SETTINGS_EMPLOYEES_EDIT: (id: string) => `/settings/employees/${id}`,
  SETTINGS_PAYROLL: '/settings/payroll',
  SETTINGS_ENVIRONMENT: '/settings/environment',
  SETTINGS_PURPOSE_ACCOUNT: '/settings/purpose-account',
  SETTINGS_MOBILE_NOTIFICATION: '/settings/mobile-notification',
  SETTINGS_PROJECT_SITE: '/settings/project-site',
  SETTINGS_ITEMS: '/settings/items',
  SETTINGS_TAX_ACCOUNTANT: '/settings/tax-accountant',
  SETTINGS_USER_MGMT: '/settings/user-management',
  SETTINGS_MENU_ENTITLEMENT: '/settings/menu-entitlement',
} as const
