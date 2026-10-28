import React from 'react'
import { Users, FileText, Receipt, BookOpen, Wallet, DollarSign, BarChart3, Settings, Building2, CreditCard, Banknote, ClipboardCheck, Package, UserCog, Bell, MapPin, Box, Calculator, Menu, TrendingUp, TrendingDown, Landmark, Briefcase } from "lucide-react"
import { ROUTES } from './routes'

export interface NavItem {
  label: string
  href: string
  icon?: React.ComponentType<{ className?: string }>
  badge?: number
  children?: NavItem[]
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const SIDEBAR_NAV: NavGroup[] = [
  {
    label: 'Contacts',
    items: [
      {
        label: 'Contacts Inquiry',
        href: ROUTES.CONTACTS,
        icon: Users,
      },
    ],
  },
  {
    label: 'Sales',
    items: [
      {
        label: 'Quotation',
        href: ROUTES.QUOTATION,
        icon: FileText,
      },
      {
        label: 'Invoice',
        href: ROUTES.INVOICE,
        icon: FileText,
      },
      {
        label: 'Account Receivable',
        href: ROUTES.ACCOUNT_RECEIVABLE,
        icon: TrendingUp,
      },
    ],
  },
  {
    label: 'Purchases',
    items: [
      {
        label: 'Purchase Order',
        href: ROUTES.PURCHASE_ORDER,
        icon: Package,
      },
      {
        label: 'Bill',
        href: ROUTES.BILL,
        icon: Receipt,
      },
      {
        label: 'Account Payable',
        href: ROUTES.ACCOUNT_PAYABLE,
        icon: TrendingDown,
      },
    ],
  },
  {
    label: 'Expenses',
    items: [
      {
        label: 'Receipts',
        href: ROUTES.RECEIPTS,
        icon: Receipt,
      },
      {
        label: 'Approvals',
        href: ROUTES.APPROVALS,
        icon: ClipboardCheck,
      },
    ],
  },
  {
    label: 'Cash & Banking',
    items: [
      {
        label: 'Cash Book',
        href: ROUTES.CASH_BOOK,
        icon: BookOpen,
      },
      {
        label: 'Cash Advances',
        href: ROUTES.CASH_ADVANCES,
        icon: Wallet,
      },
      {
        label: 'USD Accounts',
        href: ROUTES.BANKING_USD_INQUIRY,
        icon: DollarSign,
        children: [
          { label: 'Account Inquiry', href: ROUTES.BANKING_USD_INQUIRY },
          { label: 'Transaction History', href: ROUTES.BANKING_USD_HISTORY },
          { label: 'Credit Confirmation', href: ROUTES.BANKING_USD_CREDIT },
          { label: 'Debit Confirmation', href: ROUTES.BANKING_USD_DEBIT },
        ],
      },
      {
        label: 'KHR Accounts',
        href: ROUTES.BANKING_KHR_INQUIRY,
        icon: Banknote,
        children: [
          { label: 'Account Inquiry', href: ROUTES.BANKING_KHR_INQUIRY },
          { label: 'Transaction History', href: ROUTES.BANKING_KHR_HISTORY },
          { label: 'Credit Confirmation', href: ROUTES.BANKING_KHR_CREDIT },
          { label: 'Debit Confirmation', href: ROUTES.BANKING_KHR_DEBIT },
        ],
      },
      { label: 'Time Deposit', href: ROUTES.BANKING_TIME_DEPOSIT, icon: Landmark },
      { label: 'Loan', href: ROUTES.BANKING_LOAN, icon: CreditCard },
      { label: 'Cheque', href: ROUTES.BANKING_CHEQUE, icon: CreditCard },
    ],
  },
  {
    label: 'Payroll',
    items: [
      {
        label: 'Payroll Book',
        href: ROUTES.PAYROLL_BOOK,
        icon: Briefcase,
      },
    ],
  },
  {
    label: 'Reports',
    items: [
      {
        label: 'Business Reports',
        href: ROUTES.REPORTS_BUSINESS_STATUS,
        icon: BarChart3,
        children: [
          { label: 'Business Status', href: ROUTES.REPORTS_BUSINESS_STATUS },
          { label: 'Sales Ledger', href: ROUTES.REPORTS_SALES_LEDGER },
          { label: 'Expense Ledger', href: ROUTES.REPORTS_EXPENSE_LEDGER },
          { label: 'Account Receivables', href: ROUTES.REPORTS_AR },
          { label: 'Account Payables', href: ROUTES.REPORTS_AP },
          { label: 'Profit & Loss', href: ROUTES.REPORTS_PL },
        ],
      },
      {
        label: 'Banking Reports',
        href: ROUTES.REPORTS_DAILY_CASH,
        icon: CreditCard,
        children: [
          { label: 'Daily Cash', href: ROUTES.REPORTS_DAILY_CASH },
          { label: 'Daily Financial', href: ROUTES.REPORTS_DAILY_FINANCIAL },
        ],
      },
      {
        label: 'E-Filing',
        href: ROUTES.REPORTS_EFILING_SALES,
        icon: FileText,
        children: [
          { label: 'Sales', href: ROUTES.REPORTS_EFILING_SALES },
          { label: 'Purchases', href: ROUTES.REPORTS_EFILING_PURCHASES },
          { label: 'Salary', href: ROUTES.REPORTS_EFILING_SALARY },
          { label: 'Withholding Tax', href: ROUTES.REPORTS_EFILING_WHT },
        ],
      },
    ],
  },
  {
    label: 'Settings',
    items: [
      { label: 'Company', href: ROUTES.SETTINGS_COMPANY, icon: Building2 },
      { label: 'Employees', href: ROUTES.SETTINGS_EMPLOYEES, icon: Users },
      { label: 'Payroll', href: ROUTES.SETTINGS_PAYROLL, icon: DollarSign },
      { label: 'Environment', href: ROUTES.SETTINGS_ENVIRONMENT, icon: Settings },
      { label: 'Purpose/Account', href: ROUTES.SETTINGS_PURPOSE_ACCOUNT, icon: BookOpen },
      { label: 'Mobile Notification', href: ROUTES.SETTINGS_MOBILE_NOTIFICATION, icon: Bell },
      { label: 'Project/Site', href: ROUTES.SETTINGS_PROJECT_SITE, icon: MapPin },
      { label: 'Items', href: ROUTES.SETTINGS_ITEMS, icon: Box },
      { label: 'Tax Accountant', href: ROUTES.SETTINGS_TAX_ACCOUNTANT, icon: Calculator },
      { label: 'User Management', href: ROUTES.SETTINGS_USER_MGMT, icon: UserCog },
      { label: 'Menu Entitlement', href: ROUTES.SETTINGS_MENU_ENTITLEMENT, icon: Menu },
    ],
  },
]
