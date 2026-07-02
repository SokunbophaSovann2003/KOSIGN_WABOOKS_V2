import { Users, FileText, Receipt, BookOpen, Wallet, DollarSign, BarChart3, Settings, Building2, CreditCard, Banknote, ClipboardCheck, Package, UserCog, Bell, MapPin, Box, Calculator, Menu, Landmark, Briefcase, SlidersHorizontal } from "lucide-react"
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
  { label: "Reports", labelKey: "nav.reports", menu: "reports", defaultHref: ROUTES.REPORTS_BUSINESS, icon: BarChart3 },
  { label: "Settings", labelKey: "nav.settings", menu: "settings", defaultHref: ROUTES.SETTINGS_COMPANY, icon: Settings },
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
        { label: "Quotation", labelKey: "sidebar.quotation", href: ROUTES.QUOTATION, menuKey: "quotation" },
        { label: "Invoice", labelKey: "sidebar.invoice", href: ROUTES.INVOICE, menuKey: "invoice" },
      ],
    },
    {
      label: "Expenses",
      labelKey: "sidebar.expenses",
      icon: Wallet,
      items: [
        { label: "Purchase Order", labelKey: "sidebar.purchaseOrder", href: ROUTES.PURCHASE_ORDER, menuKey: "purchaseOrder" },
        { label: "Bill", labelKey: "sidebar.bill", href: ROUTES.BILL, menuKey: "bill" },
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
        { label: "Debit Confirmation", labelKey: "sidebar.debitConfirmation", href: ROUTES.BANKING_KHR_DEBIT, menuKey: "khrDebitConfirmation" },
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
          label: "Business Reports",
          labelKey: "sidebar.businessReports",
          href: ROUTES.REPORTS_BUSINESS,
          icon: BarChart3,
        },
        {
          label: "Banking Reports",
          labelKey: "sidebar.bankingReports",
          href: ROUTES.REPORTS_BANKING,
          icon: CreditCard,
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
          href: ROUTES.REPORTS_EFILING,
          icon: FileText,
        },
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
      ],
    },
    {
      label: "Project",
      labelKey: "sidebar.projectGroup",
      icon: MapPin,
      items: [
        { label: "Project/Site", labelKey: "sidebar.projectSite", href: ROUTES.SETTINGS_PROJECT_SITE },
        { label: "Items", labelKey: "sidebar.items", href: ROUTES.SETTINGS_ITEMS },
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
