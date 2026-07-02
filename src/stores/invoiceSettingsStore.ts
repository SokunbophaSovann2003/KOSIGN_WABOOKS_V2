import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface VatRate {
  name: string
  description: string
  rate: string
  active: boolean
  system: boolean
}

export interface WhtRate {
  name: string
  description?: string
  rate: string
  active: boolean
  // Locked seed rows: name/description/rate are read-only; only `active` can be toggled.
  system?: boolean
}

export type ExchangeRateMode = "nbc" | "fixed"
export type RoundMode = "up" | "off" | "down" | "none"
export type DecimalMode = "up" | "off" | "down"
export type ContactDefaultCurrency = "USD" | "KHR"
export type ArMatchingMode = "contact" | "sales"
export type InvoiceDateFormat = "YYYYMMDD" | "YYMMDD" | "YYYYMM" | "YYMM" | "YYYY" | "YY"
export type InvoiceCountingDigits = 2 | 3 | 4

export interface InvoiceSettings {
  invoicePrefix: string
  useDefaultInvoiceFormat: boolean
  invoiceDateFormat: InvoiceDateFormat
  invoiceCountingDigits: InvoiceCountingDigits
  displayVatTin: boolean
  displayKhqr: boolean
  companySealToggle: boolean
  useCompanyEmail: boolean
  noteOnInvoice: string

  useItem: boolean
  useSpec: boolean
  useProjectSite: boolean
  useDiscount: boolean

  vatRates: VatRate[]
  whtRates: WhtRate[]

  exchangeRateMode: ExchangeRateMode
  fixedRate: string
  roundMode: RoundMode
  decimalMode: DecimalMode
  contactDefaultCurrency: ContactDefaultCurrency

  // Contacts Settings (subsection of Add/Issue transactions)
  requireTaxId: boolean
  useContactCategories: boolean
  autoFillBillingPic: boolean
  showInactiveContacts: boolean

  // Section 2 — Collections
  autoMatchCredit: boolean
  arMatching: ArMatchingMode

  // Section 3 — Payments
  autoMatchDebit: boolean
  useApprovalForExpenses: boolean
  useApprovalTableForApproval: boolean
  approvalBlocks: number
  approvalDate: boolean
  displayLogoOnApproval: boolean
  displayDrafterOnApproval: boolean
  approvalColumnLabels: string[]
  approvalSigners: string[]
  payrollEnabled: boolean
  payslipNote: string

  // Section 4 — Balance Forwarding
  arBalanceForwardingEnabled: boolean
  apBalanceForwardingEnabled: boolean
  // Single as-of cut-off date (forw_dt) remembered for the Setup dialog. ISO yyyy-mm-dd.
  // The opening-balance AMOUNTS themselves live in the shared lib/utils/arApBalance store
  // (per contact+currency), so they're consistent across Settings, the contact modal, and reports.
  arForwardingDate: string
  apForwardingDate: string

  // Section 5 — Reports
  useReportApproval: boolean
  reportBlocks: number
  reportApprovalDate: boolean
  reportShowLogo: boolean
  reportShowPrintDate: boolean
  reportApprovalColumns: string[]
}

const DEFAULT_VAT_RATES: VatRate[] = [
  { name: "VAT 10%", description: "VAT 10%", rate: "10%", active: true, system: true },
  { name: "VAT 0%(VAT0)", description: "VAT 0%", rate: "%", active: true, system: true },
  { name: "Exclusive of VAT", description: "VAT Exemption", rate: "%", active: true, system: true },
  { name: "VAT State Charge 10%", description: "State Charge VAT 10%", rate: "10%", active: false, system: true },
]

const DEFAULT_WHT_RATES: WhtRate[] = [
  { name: "WHT Tax on Service 15%", rate: "15%", active: true, system: true },
  { name: "WHT Tax on Interest 15%", rate: "15%", active: true, system: true },
  { name: "WHT Tax on Interest 6%", rate: "6%", active: true, system: true },
  { name: "WHT Tax on Interest 4%", rate: "4%", active: true, system: true },
  { name: "WHT Tax on Rental (Physical Person) 10%", rate: "10%", active: true, system: true },
  { name: "WHT Tax on Rental (Legal Person) 10%", rate: "10%", active: true, system: true },
  { name: "WHT on non-resident (Dividend) 14%", rate: "14%", active: true, system: true },
  { name: "WHT on non-resident (Interest) 14%", rate: "14%", active: true, system: true },
  { name: "WHT on non-resident (Loyalty, Rental) 14%", rate: "14%", active: true, system: true },
  { name: "DTA-WHT on non-resident (Interest) 0%", rate: "0%", active: true, system: true },
  { name: "WHT on non-resident (Management fee, Technical Service) 14%", rate: "14%", active: true, system: true },
  { name: "Prakas 525-WHT on non-resident (Interest) 10%", rate: "10%", active: true, system: true },
  { name: "Non-Resident (Other Service) 14%", rate: "14%", active: true, system: true },
]

const DEFAULT_NOTE = `Payment Method:
Bank Name: Kook min Bank Cambodia PLC (Toul Kork Branch)
Acc. Name : WeBOOKS
Ac. No : 981-011-010-137
Exchange Rate: 4066
THANKS !`

export const DEFAULT_INVOICE_SETTINGS: InvoiceSettings = {
  invoicePrefix: "IV",
  useDefaultInvoiceFormat: false,
  invoiceDateFormat: "YYYYMMDD",
  invoiceCountingDigits: 3,
  displayVatTin: true,
  displayKhqr: true,
  companySealToggle: true,
  useCompanyEmail: true,
  noteOnInvoice: DEFAULT_NOTE,

  useItem: true,
  useSpec: true,
  useProjectSite: false,
  useDiscount: true,

  vatRates: DEFAULT_VAT_RATES,
  whtRates: DEFAULT_WHT_RATES,

  exchangeRateMode: "nbc",
  fixedRate: "4026",
  roundMode: "up",
  decimalMode: "up",
  contactDefaultCurrency: "KHR",

  requireTaxId: true,
  useContactCategories: true,
  autoFillBillingPic: true,
  showInactiveContacts: false,

  autoMatchCredit: true,
  arMatching: "sales",

  autoMatchDebit: true,
  useApprovalForExpenses: true,
  useApprovalTableForApproval: true,
  approvalBlocks: 5,
  approvalDate: false,
  displayLogoOnApproval: true,
  displayDrafterOnApproval: false,
  approvalColumnLabels: ["Requester", "1st Manager", "Acc. Manager", "BM HQ", "Reviewer"],
  approvalSigners: ["Yanchhoung", "", "Smith Rows", "", ""],
  payrollEnabled: true,
  payslipNote:
    "Dear [Employee Name],\nThis email is to inform you that your payslip for the pay period of [Pay Period Dates] is now available.\nImportant Information:\n    - Your net pay for this period is [Net Pay Amount].\n    - Your next pay date is [Next Pay Date].\n\nThank you for your continued hard work and dedication.\nSincerely,\nThe [Company Name] Payroll Department",

  arBalanceForwardingEnabled: true,
  apBalanceForwardingEnabled: true,
  arForwardingDate: "",
  apForwardingDate: "",

  useReportApproval: true,
  reportBlocks: 5,
  reportApprovalDate: true,
  reportShowLogo: true,
  reportShowPrintDate: true,
  reportApprovalColumns: ["GM", "CTO", "COO", "CFO"],
}

interface InvoiceSettingsStore extends InvoiceSettings {
  _hasHydrated: boolean
  set: <K extends keyof InvoiceSettings>(key: K, value: InvoiceSettings[K]) => void
  setMany: (patch: Partial<InvoiceSettings>) => void
  reset: () => void
  setHasHydrated: (b: boolean) => void
}

export const useInvoiceSettingsStore = create<InvoiceSettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_INVOICE_SETTINGS,
      _hasHydrated: false,
      set: (key, value) => set({ [key]: value } as Partial<InvoiceSettings>),
      setMany: (patch) => set(patch),
      reset: () => set(DEFAULT_INVOICE_SETTINGS),
      setHasHydrated: (b) => set({ _hasHydrated: b }),
    }),
    {
      name: "wabooks_invoice_settings_store",
      version: 3,
      migrate: (persisted: unknown, version) => {
        let p = (persisted as Partial<InvoiceSettings>) ?? {}
        if (version < 2) {
          p = {
            ...p,
            invoiceDateFormat: p.invoiceDateFormat ?? DEFAULT_INVOICE_SETTINGS.invoiceDateFormat,
            invoiceCountingDigits: p.invoiceCountingDigits ?? DEFAULT_INVOICE_SETTINGS.invoiceCountingDigits,
          }
        }
        if (version < 3) {
          p = {
            ...p,
            approvalColumnLabels: p.approvalColumnLabels ?? DEFAULT_INVOICE_SETTINGS.approvalColumnLabels,
            approvalSigners: p.approvalSigners ?? DEFAULT_INVOICE_SETTINGS.approvalSigners,
          }
        }
        return p
      },
      partialize: (state) => {
        const { _hasHydrated: _, set: __, setMany: ___, reset: ____, setHasHydrated: _____, ...rest } = state
        void _; void __; void ___; void ____; void _____
        return rest
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)

export function getInvoiceSettings(): InvoiceSettings {
  return useInvoiceSettingsStore.getState()
}

export function getActiveVatRateNames(): string[] {
  return useInvoiceSettingsStore.getState().vatRates.filter((r) => r.active).map((r) => r.name)
}

export function getVatRateValue(name: string): number {
  const row = useInvoiceSettingsStore.getState().vatRates.find((r) => r.name === name)
  if (!row) return 0
  const n = parseFloat(row.rate.replace("%", ""))
  if (isNaN(n)) return 0
  return n / 100
}
