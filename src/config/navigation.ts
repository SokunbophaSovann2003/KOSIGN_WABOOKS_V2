import { Users, FileText, Receipt, BookOpen, Wallet, DollarSign, BarChart3, Settings, Building2, CreditCard, Banknote, ClipboardCheck, Package, UserCog, Bell, MapPin, Box, Calculator, Menu, Landmark, Briefcase, LayoutGrid, Home, StickyNote, Inbox, Send, CircleDollarSign, SlidersHorizontal } from "lucide-react"
import type { MainMenu } from "@/stores/navStore"
import { ROUTES } from "@/constants/routes"

export interface SidebarNavItem {
  label: string
  labelKey?: string
  href: string
  icon?: React.ComponentType<{ className?: string }>
  badge?: number
  children?: SidebarNavItem[]
  menuKey?: string
}

export interface SidebarNavGroup {
  label: string
  labelKey?: string
  icon?: React.ComponentType<{ className?: string }>
  variant?: "default" | "card"
  items: SidebarNavItem[]
}

export interface TopNavItem {
  label: string
  labelKey?: string
  menu: MainMenu
  defaultHref: string
  icon?: React.ComponentType<{ className?: string }>
}

export const topNavItems: TopNavItem[] = [
  { label: "Contacts", labelKey: "nav.contacts", menu: "contacts", defaultHref: ROUTES.CONTACTS, icon: Users },
  { label: "Sales/Expenses", labelKey: "nav.salesExpenses", menu: "sales-expenses", defaultHref: ROUTES.INVOICE, icon: Receipt },
  { label: "Banking", labelKey: "nav.banking", menu: "banking", defaultHref: ROUTES.CASH_BOOK, icon: CreditCard },
  { label: "Reports", labelKey: "nav.reports", menu: "reports", defaultHref: ROUTES.REPORTS_OVERALL, icon: BarChart3 },
  { label: "Settings", labelKey: "nav.settings", menu: "settings", defaultHref: ROUTES.SETTINGS_COMPANY, icon: Settings },
  { label: "Board", labelKey: "nav.board", menu: "board", defaultHref: ROUTES.BOARD_APPROVAL, icon: LayoutGrid },
]

export const sidebarMenus: Record<MainMenu, SidebarNavGroup[]> = {
  contacts: [
    {
      label: "Contacts",
      labelKey: "sidebar.contacts",
      icon: Users,
      items: [
        { label: "Contacts Inquiry", labelKey: "sidebar.contactsInquiry", href: ROUTES.CONTACTS, icon: Users, menuKey: "contactsInquiry" },
      ],
    },
  ],

  "sales-expenses": [
    {
      label: "Sales",
      labelKey: "sidebar.sales",
      icon: Receipt,
      items: [
        { label: "Invoice", labelKey: "sidebar.invoice", href: ROUTES.INVOICE, menuKey: "invoice" },
      ],
    },
    {
      label: "Purchases",
      labelKey: "sidebar.purchases",
      icon: Package,
      items: [
        { label: "Bill", labelKey: "sidebar.bill", href: ROUTES.BILL, menuKey: "bill" },
      ],
    },
    {
      label: "Expenses",
      labelKey: "sidebar.expenses",
      icon: Wallet,
      items: [
        { label: "Receipts", labelKey: "sidebar.receipts", href: ROUTES.RECEIPTS, menuKey: "receipts" },
        { label: "Payroll Book", labelKey: "sidebar.payrollBook", href: ROUTES.PAYROLL_BOOK, menuKey: "payrollBook" },
      ],
    },
    {
      label: "Approvals",
      labelKey: "sidebar.approvals",
      icon: ClipboardCheck,
      items: [
        { label: "Approvals", labelKey: "sidebar.approvals", href: ROUTES.APPROVALS, menuKey: "approvals" },
      ],
    },
  ],

  banking: [
    {
      label: "Cash",
      labelKey: "sidebar.cash",
      icon: Wallet,
      items: [
        { label: "Cash Book", labelKey: "sidebar.cashBook", href: ROUTES.CASH_BOOK, menuKey: "cashBook" },
        { label: "Advances", labelKey: "sidebar.advances", href: ROUTES.CASH_ADVANCES, menuKey: "advances" },
      ],
    },
    {
      label: "Current & Savings (KHR)",
      labelKey: "sidebar.currentSavingsKHR",
      icon: CreditCard,
      items: [
        { label: "Account Inquiry", labelKey: "sidebar.accountInquiry", href: ROUTES.BANKING_KHR_INQUIRY, menuKey: "khrAccountInquiry" },
        { label: "Transaction History", labelKey: "sidebar.transactionHistory", href: ROUTES.BANKING_KHR_HISTORY, menuKey: "khrTransactionHistory" },
        { label: "Credit Confirmation", labelKey: "sidebar.creditConfirmation", href: ROUTES.BANKING_KHR_CREDIT, menuKey: "khrCreditConfirmation" },
      ],
    },
    {
      label: "Current & Savings (USD)",
      labelKey: "sidebar.currentSavingsUSD",
      icon: CreditCard,
      items: [
        { label: "Account Inquiry", labelKey: "sidebar.accountInquiry", href: ROUTES.BANKING_USD_INQUIRY, menuKey: "usdAccountInquiry" },
        { label: "Transaction History", labelKey: "sidebar.transactionHistory", href: ROUTES.BANKING_USD_HISTORY, menuKey: "usdTransactionHistory" },
        { label: "Credit Confirmation", labelKey: "sidebar.creditConfirmation", href: ROUTES.BANKING_USD_CREDIT, menuKey: "usdCreditConfirmation" },
        { label: "Debit Confirmation", labelKey: "sidebar.debitConfirmation", href: ROUTES.BANKING_USD_DEBIT, menuKey: "usdDebitConfirmation" },
      ],
    },
    {
      label: "Others",
      labelKey: "sidebar.others",
      icon: CircleDollarSign,
      items: [
        { label: "Time Deposit", labelKey: "sidebar.timeDeposit", href: ROUTES.BANKING_TIME_DEPOSIT, menuKey: "timeDeposit" },
        { label: "Loan", labelKey: "sidebar.loan", href: ROUTES.BANKING_LOAN, menuKey: "loan" },
        { label: "Cheque", labelKey: "sidebar.cheque", href: ROUTES.BANKING_CHEQUE, menuKey: "cheque" },
      ],
    },
    {
      label: "Admin",
      labelKey: "sidebar.admin",
      variant: "card" as const,
      items: [
        { label: "Account Management", labelKey: "sidebar.accountManagement", href: ROUTES.BANKING_ACCOUNT_MGMT, menuKey: "accountManagement" },
        { label: "Account Permission", labelKey: "sidebar.accountPermission", href: ROUTES.BANKING_ACCOUNT_PERM, menuKey: "accountPermission" },
      ],
    },
  ],

  reports: [
    {
      label: "Reports",
      labelKey: "sidebar.reportsGroup",
      icon: BarChart3,
      items: [
        {
          label: "Overall Reports",
          labelKey: "sidebar.overallReports",
          href: ROUTES.REPORTS_OVERALL,
          icon: LayoutGrid,
        },
        {
          label: "Business Reports",
          labelKey: "sidebar.businessReports",
          href: ROUTES.REPORTS_BUSINESS_STATUS,
          icon: BarChart3,
          children: [
            { label: "Business Status", href: ROUTES.REPORTS_BUSINESS_STATUS },
            { label: "Sales Ledger", href: ROUTES.REPORTS_SALES_LEDGER },
            { label: "Expense Ledger", href: ROUTES.REPORTS_EXPENSE_LEDGER },
            { label: "Account Receivables", href: ROUTES.REPORTS_AR },
            { label: "Account Payables", href: ROUTES.REPORTS_AP },
            { label: "Profit & Loss", href: ROUTES.REPORTS_PL },
          ],
        },
        {
          label: "Banking Reports",
          labelKey: "sidebar.bankingReports",
          href: ROUTES.REPORTS_DAILY_CASH,
          icon: CreditCard,
          children: [
            { label: "Daily Cash", href: ROUTES.REPORTS_DAILY_CASH, menuKey: "reportDailyCash" },
            { label: "Daily Financial", href: ROUTES.REPORTS_DAILY_FINANCIAL, menuKey: "reportDailyFinancial" },
          ],
        },
      ],
    },
    {
      label: "Tax Preparation",
      labelKey: "sidebar.taxPreparation",
      icon: FileText,
      items: [
        {
          label: "E-Filing",
          labelKey: "sidebar.eFiling",
          href: ROUTES.REPORTS_EFILING_SALES,
          icon: FileText,
          children: [
            { label: "Sales", href: ROUTES.REPORTS_EFILING_SALES },
            { label: "Purchases", href: ROUTES.REPORTS_EFILING_PURCHASES },
            { label: "Salary", href: ROUTES.REPORTS_EFILING_SALARY },
            { label: "Withholding Tax", href: ROUTES.REPORTS_EFILING_WHT },
          ],
        },
      ],
    },
  ],

  board: [
    {
      label: "",
      items: [
        { label: "Home", labelKey: "sidebar.boardHome", href: ROUTES.BOARD_HOME, icon: Home },
        { label: "My Posts", labelKey: "sidebar.boardMyPosts", href: ROUTES.BOARD_MY_POSTS, icon: StickyNote },
        { label: "Approval", labelKey: "sidebar.boardApproval", href: ROUTES.BOARD_APPROVAL, icon: ClipboardCheck },
      ],
    },
    {
      label: "Communication Board",
      labelKey: "sidebar.boardCommunication",
      icon: Inbox,
      items: [
        { label: "Received Board", labelKey: "sidebar.boardReceived", href: ROUTES.BOARD_RECEIVED },
        { label: "Sent Board", labelKey: "sidebar.boardSent", href: ROUTES.BOARD_SENT },
      ],
    },
  ],

  settings: [
    {
      label: "Settings",
      labelKey: "sidebar.settingsGroup",
      icon: Building2,
      items: [
        { label: "Company", labelKey: "sidebar.company", href: ROUTES.SETTINGS_COMPANY },
      ],
    },
    {
      label: "Employees",
      labelKey: "sidebar.employeesGroup",
      icon: Users,
      items: [
        { label: "Employees", labelKey: "sidebar.employees", href: ROUTES.SETTINGS_EMPLOYEES },
        { label: "Payroll", labelKey: "sidebar.payroll", href: ROUTES.SETTINGS_PAYROLL },
      ],
    },
    {
      label: "Preferences",
      labelKey: "sidebar.preferencesGroup",
      icon: SlidersHorizontal,
      items: [
        { label: "Environment Setting", labelKey: "sidebar.environment", href: ROUTES.SETTINGS_ENVIRONMENT },
        { label: "Purpose/Account Setting", labelKey: "sidebar.purposeAccount", href: ROUTES.SETTINGS_PURPOSE_ACCOUNT },
        { label: "Mobile Notification", labelKey: "sidebar.mobileNotification", href: ROUTES.SETTINGS_MOBILE_NOTIFICATION },
      ],
    },
    {
      label: "Project",
      labelKey: "sidebar.projectGroup",
      icon: MapPin,
      items: [
        { label: "Project/Site", labelKey: "sidebar.projectSite", href: ROUTES.SETTINGS_PROJECT_SITE },
        { label: "Items", labelKey: "sidebar.items", href: ROUTES.SETTINGS_ITEMS },
        { label: "Tax Accountant", labelKey: "sidebar.taxAccountant", href: ROUTES.SETTINGS_TAX_ACCOUNTANT },
      ],
    },
    {
      label: "Admin",
      labelKey: "sidebar.adminGroup",
      variant: "card" as const,
      items: [
        { label: "User Management", labelKey: "sidebar.userManagement", href: ROUTES.SETTINGS_USER_MGMT },
        { label: "Menu Entitlement", labelKey: "sidebar.menuEntitlement", href: ROUTES.SETTINGS_MENU_ENTITLEMENT },
      ],
    },
  ],
}
