"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"
import { useTranslation } from "@/hooks/useTranslation"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronDown, ChevronRight, Pencil, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { listContactsSync } from "@/lib/api/contacts"
import { useInvoiceSettingsStore, type VatRate, type WhtRate, type InvoiceDateFormat, type InvoiceCountingDigits } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { buildInvoiceNo } from "@/lib/utils/docNumber"

function AccordionSection({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(defaultOpen ?? false)
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <button className="w-full flex items-center justify-between bg-white border rounded-lg px-4 py-3 text-left hover:bg-gray-50">
          <span className="text-sm font-bold text-gray-800">{title}</span>
          {isOpen ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="bg-white border border-t-0 rounded-b-lg px-6 py-5 space-y-6">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export default function EnvironmentPage() {
  const { t } = useTranslation()
  const settings = useInvoiceSettingsStore()
  const companyLogoUrl = useCompanyProfileStore((s) => s.logoUrl)
  const companySealUrl = useCompanyProfileStore((s) => s.sealUrl)
  const companyQrUrl = useCompanyProfileStore((s) => s.qrUrl)
  const companyForm = useCompanyProfileStore((s) => s.form)
  const [hasChanges, setHasChanges] = useState(false)
  const [invoicePrefix, setInvoicePrefix] = useState(settings.invoicePrefix)
  const [useDefaultInvoiceFormat, setUseDefaultInvoiceFormat] = useState(settings.useDefaultInvoiceFormat)
  const [invoiceDateFormat, setInvoiceDateFormat] = useState<InvoiceDateFormat>(settings.invoiceDateFormat)
  const [invoiceCountingDigits, setInvoiceCountingDigits] = useState<InvoiceCountingDigits>(settings.invoiceCountingDigits)
  const [useCompanyEmail, setUseCompanyEmail] = useState(settings.useCompanyEmail)
  const [companySealToggle, setCompanySealToggle] = useState(settings.companySealToggle)
  const [displayVatTin, setDisplayVatTin] = useState(settings.displayVatTin)
  const [displayKhqr, setDisplayKhqr] = useState(settings.displayKhqr)
  const [noteOnInvoice, setNoteOnInvoice] = useState(settings.noteOnInvoice)
  const [useItem, setUseItem] = useState(settings.useItem)
  const [useSpec, setUseSpec] = useState(settings.useSpec)
  const [useProjectSite, setUseProjectSite] = useState(settings.useProjectSite)
  const [useDiscount, setUseDiscount] = useState(settings.useDiscount)
  const [exchangeRateMode, setExchangeRateMode] = useState<string>(settings.exchangeRateMode)
  const [fixedRate, setFixedRate] = useState(settings.fixedRate)
  const [roundMode, setRoundMode] = useState<string>(settings.roundMode)
  const [decimalMode, setDecimalMode] = useState<string>(settings.decimalMode)
  const [vatRows, setVatRows] = useState<VatRate[]>(settings.vatRates)
  const [whtRows, setWhtRows] = useState<WhtRate[]>(settings.whtRates)
  const [editTaxIndex, setEditTaxIndex] = useState<number | null>(null)
  const [editTaxName, setEditTaxName] = useState("")
  const [editTaxDesc, setEditTaxDesc] = useState("")
  const [editTaxRate, setEditTaxRate] = useState("")
  const [newTaxName, setNewTaxName] = useState("")
  const [newTaxDesc, setNewTaxDesc] = useState("")
  const [newTaxRate, setNewTaxRate] = useState("")
  const [editWhtIndex, setEditWhtIndex] = useState<number | null>(null)
  const [editWhtName, setEditWhtName] = useState("")
  const [editWhtDesc, setEditWhtDesc] = useState("")
  const [editWhtRate, setEditWhtRate] = useState("")
  const [newWhtName, setNewWhtName] = useState("")
  const [newWhtDesc, setNewWhtDesc] = useState("")
  const [newWhtRate, setNewWhtRate] = useState("")
  const [requireTaxId, setRequireTaxId] = useState(settings.requireTaxId)
  const [useContactCategories, setUseContactCategories] = useState(settings.useContactCategories)
  const [autoFillBillingPic, setAutoFillBillingPic] = useState(settings.autoFillBillingPic)
  const [showInactiveContacts, setShowInactiveContacts] = useState(settings.showInactiveContacts)
  const [arEnabled, setArEnabled] = useState(settings.arBalanceForwardingEnabled)
  const [apEnabled, setApEnabled] = useState(settings.apBalanceForwardingEnabled)
  const [useReportApproval, setUseReportApproval] = useState(settings.useReportApproval)
  const [reportBlocks, setReportBlocks] = useState(String(settings.reportBlocks))
  const [reportApprovalDate, setReportApprovalDate] = useState(settings.reportApprovalDate)
  const [reportShowLogo, setReportShowLogo] = useState(settings.reportShowLogo)
  const [reportShowPrintDate, setReportShowPrintDate] = useState(settings.reportShowPrintDate)
  const [reportApprovalColumns, setReportApprovalColumns] = useState<string[]>(settings.reportApprovalColumns)
  const [setupDialog, setSetupDialog] = useState<null | "ar" | "ap">(null)
  const [arBalances, setArBalances] = useState<Record<string, string>>(settings.arBalances)
  const [apBalances, setApBalances] = useState<Record<string, string>>(settings.apBalances)
  // Snapshots so Cancel rolls back the dialog's edits instead of leaking them into the next global save.
  const [balanceSnapshot, setBalanceSnapshot] = useState<Record<string, string> | null>(null)
  const [balanceSearch, setBalanceSearch] = useState("")

  const openSetup = (which: "ar" | "ap") => {
    setBalanceSnapshot(which === "ar" ? arBalances : apBalances)
    setBalanceSearch("")
    setSetupDialog(which)
  }
  const cancelSetup = () => {
    if (balanceSnapshot !== null) {
      if (setupDialog === "ar") setArBalances(balanceSnapshot)
      if (setupDialog === "ap") setApBalances(balanceSnapshot)
    }
    setBalanceSnapshot(null)
    setSetupDialog(null)
  }
  // Section 2 — Collections
  const [autoMatchCredit, setAutoMatchCredit] = useState(settings.autoMatchCredit)
  const [arMatching, setArMatching] = useState<"contact" | "sales">(settings.arMatching)
  // Auto matching History dialog (UI scaffold — sample data only, no engine)
  const [matchHistoryOpen, setMatchHistoryOpen] = useState<null | "credit" | "debit">(null)
  const [matchHistorySearch, setMatchHistorySearch] = useState("")
  const [matchHistoryAccount, setMatchHistoryAccount] = useState("all")
  const [matchHistorySelected, setMatchHistorySelected] = useState<string[]>([])
  type AutoMatchRule = { id: string; accountNo: string; remarks: string; contact: string; purpose: string; projectSite: string }
  const SAMPLE_CREDIT_RULES: AutoMatchRule[] = [
    { id: "c1", accountNo: "ACLEDA 2678901234", remarks: "kosign", contact: "Baby Outlet", purpose: "A/R Received", projectSite: "Holiday eating seafood" },
    { id: "c2", accountNo: "IBK 079200140123", remarks: "INT", contact: "Khmer", purpose: "Advance Received", projectSite: "" },
    { id: "c3", accountNo: "WING 999333222", remarks: "We've automatically processed", contact: "", purpose: "Advance Received", projectSite: "" },
  ]
  const SAMPLE_DEBIT_RULES: AutoMatchRule[] = [
    { id: "d1", accountNo: "ACLEDA 2678901234", remarks: "rent", contact: "Sokha Properties", purpose: "Rent Paid", projectSite: "" },
  ]
  // Section 3 — Payments
  const [autoMatchDebit, setAutoMatchDebit] = useState(settings.autoMatchDebit)
  const [useApprovalForExpenses, setUseApprovalForExpenses] = useState(settings.useApprovalForExpenses)
  const [useApprovalTableForApproval, setUseApprovalTableForApproval] = useState(settings.useApprovalTableForApproval)
  const [approvalBlocks, setApprovalBlocks] = useState(String(settings.approvalBlocks))
  const [approvalDate, setApprovalDate] = useState(settings.approvalDate)
  const [displayLogoOnApproval, setDisplayLogoOnApproval] = useState(settings.displayLogoOnApproval)
  const [displayDrafterOnApproval, setDisplayDrafterOnApproval] = useState(settings.displayDrafterOnApproval)
  const [payrollEnabled, setPayrollEnabled] = useState(settings.payrollEnabled)
  const [payslipNote, setPayslipNote] = useState(settings.payslipNote)
  const [contactDefaultCurrency, setContactDefaultCurrency] = useState<"USD" | "KHR">(settings.contactDefaultCurrency)

  // zustand-persist rehydrates async after the first client render. The useState
  // initializers above captured pre-hydration defaults — once the persisted state
  // arrives, copy it into the local draft so the form reflects the saved values.
  useEffect(() => {
    if (!settings._hasHydrated) return
    setInvoicePrefix(settings.invoicePrefix)
    setUseDefaultInvoiceFormat(settings.useDefaultInvoiceFormat)
    setInvoiceDateFormat(settings.invoiceDateFormat)
    setInvoiceCountingDigits(settings.invoiceCountingDigits)
    setUseCompanyEmail(settings.useCompanyEmail)
    setCompanySealToggle(settings.companySealToggle)
    setDisplayVatTin(settings.displayVatTin)
    setDisplayKhqr(settings.displayKhqr)
    setNoteOnInvoice(settings.noteOnInvoice)
    setUseItem(settings.useItem)
    setUseSpec(settings.useSpec)
    setUseProjectSite(settings.useProjectSite)
    setUseDiscount(settings.useDiscount)
    setExchangeRateMode(settings.exchangeRateMode)
    setFixedRate(settings.fixedRate)
    setRoundMode(settings.roundMode)
    setDecimalMode(settings.decimalMode)
    setVatRows(settings.vatRates)
    setWhtRows(settings.whtRates)
    setContactDefaultCurrency(settings.contactDefaultCurrency)
    setRequireTaxId(settings.requireTaxId)
    setUseContactCategories(settings.useContactCategories)
    setAutoFillBillingPic(settings.autoFillBillingPic)
    setShowInactiveContacts(settings.showInactiveContacts)
    setArEnabled(settings.arBalanceForwardingEnabled)
    setApEnabled(settings.apBalanceForwardingEnabled)
    setArBalances(settings.arBalances)
    setApBalances(settings.apBalances)
    setAutoMatchCredit(settings.autoMatchCredit)
    setArMatching(settings.arMatching)
    setAutoMatchDebit(settings.autoMatchDebit)
    setUseApprovalForExpenses(settings.useApprovalForExpenses)
    setUseApprovalTableForApproval(settings.useApprovalTableForApproval)
    setApprovalBlocks(String(settings.approvalBlocks))
    setApprovalDate(settings.approvalDate)
    setDisplayLogoOnApproval(settings.displayLogoOnApproval)
    setDisplayDrafterOnApproval(settings.displayDrafterOnApproval)
    setPayrollEnabled(settings.payrollEnabled)
    setPayslipNote(settings.payslipNote)
    setUseReportApproval(settings.useReportApproval)
    setReportBlocks(String(settings.reportBlocks))
    setReportApprovalDate(settings.reportApprovalDate)
    setReportShowLogo(settings.reportShowLogo)
    setReportShowPrintDate(settings.reportShowPrintDate)
    setReportApprovalColumns(settings.reportApprovalColumns)
    setHasChanges(false)
    // Intentional: only re-sync local draft on hydration, not on every store mutation —
    // re-running on each settings.* change would clobber unsaved edits the user is making.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings._hasHydrated])

  const handleAddTax = () => {
    if (!newTaxName.trim()) return toast.error("Tax name is required.")
    setVatRows([...vatRows, { name: newTaxName, description: newTaxDesc, rate: newTaxRate ? `${newTaxRate}%` : "0%", active: false, system: false }])
    setNewTaxName(""); setNewTaxDesc(""); setNewTaxRate("")
    markChanged()
    toast.success("Tax added.")
  }

  const handleAddWht = () => {
    if (!newWhtName.trim()) return toast.error("WHT name is required.")
    setWhtRows([...whtRows, { name: newWhtName, description: newWhtDesc, rate: newWhtRate ? `${newWhtRate}%` : "0%", active: false, system: false }])
    setNewWhtName(""); setNewWhtDesc(""); setNewWhtRate("")
    markChanged()
    toast.success("WHT added.")
  }

  function markChanged() { setHasChanges(true) }

  function handleSave() {
    settings.setMany({
      invoicePrefix,
      useDefaultInvoiceFormat,
      invoiceDateFormat,
      invoiceCountingDigits,
      useCompanyEmail,
      companySealToggle,
      displayVatTin,
      displayKhqr,
      noteOnInvoice,
      useItem,
      useSpec,
      useProjectSite,
      useDiscount,
      vatRates: vatRows,
      whtRates: whtRows,
      exchangeRateMode: exchangeRateMode as "nbc" | "fixed",
      fixedRate,
      roundMode: roundMode as "up" | "off" | "down" | "none",
      decimalMode: decimalMode as "up" | "off" | "down",
      contactDefaultCurrency,
      requireTaxId,
      useContactCategories,
      autoFillBillingPic,
      showInactiveContacts,
      arBalanceForwardingEnabled: arEnabled,
      apBalanceForwardingEnabled: apEnabled,
      arBalances,
      apBalances,
      autoMatchCredit,
      arMatching,
      autoMatchDebit,
      useApprovalForExpenses,
      useApprovalTableForApproval,
      approvalBlocks: Number(approvalBlocks) || 5,
      approvalDate,
      displayLogoOnApproval,
      displayDrafterOnApproval,
      payrollEnabled,
      payslipNote,
      useReportApproval,
      reportBlocks: Number(reportBlocks) || 5,
      reportApprovalDate,
      reportShowLogo,
      reportShowPrintDate,
      reportApprovalColumns,
    })
    setHasChanges(false)
    toast.success(t("settings.environment.settingsSaved"))
  }

  return (
    <div className="pb-20">
      <PageHeader title={t("settings.environment.title")} description={t("settings.environment.subtitle")} />

      <div className="space-y-3">
        {/* Section 1: Add/Issue transactions */}
        <AccordionSection title={t("settings.environment.sections.addIssue")} defaultOpen={true}>
          <div className="space-y-6">
            {/* Invoice Settings */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.invoiceSettings")}</p>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.companyEmailToggle")}</p>
                <Switch checked={useCompanyEmail} onCheckedChange={(v) => { setUseCompanyEmail(v); markChanged() }} />
              </div>
              <div className="mt-3">
                <Label className="text-xs">{t("settings.environment.noteOnInvoice")}</Label>
                <Textarea className="mt-1" rows={6} value={noteOnInvoice} onChange={(e) => { setNoteOnInvoice(e.target.value); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.companySealToggle")}</p>
                <Switch checked={companySealToggle} onCheckedChange={(v) => { setCompanySealToggle(v); markChanged() }} />
              </div>
              {/* Invoice preview */}
              <div className="mt-3 border rounded-lg p-4 bg-white">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border p-2 text-center w-14 font-khmer font-bold">លរ.<br/><span className="font-sans">N°</span></th>
                      <th className="border p-2 text-center font-khmer font-bold">បរិយាយមុខទំនិញ ឬ សេវាកម្ម<br/><span className="font-sans">Description</span></th>
                      <th className="border p-2 text-center w-28 font-khmer font-bold">បរិមាណ<br/><span className="font-sans">Quantity</span></th>
                      <th className="border p-2 text-center w-28 font-khmer font-bold">ថ្លៃឯកតា<br/><span className="font-sans">Unit Price</span></th>
                      <th className="border p-2 text-center w-28 font-khmer font-bold">ថ្លៃទំនិញ<br/><span className="font-sans">Amount</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td className="border p-2 h-10"></td><td className="border p-2"></td><td className="border p-2"></td><td className="border p-2"></td><td className="border p-2"></td></tr>
                    <tr><td colSpan={4} className="border p-2 text-right font-khmer whitespace-nowrap">សរុប (ដុល្លារ) / <span className="font-sans">Sub Total (USD)</span></td><td className="border p-2"></td></tr>
                    <tr><td colSpan={4} className="border p-2 text-right font-khmer whitespace-nowrap">អាករលើតម្លៃបន្ថែម ១០% (ដុល្លារ) / <span className="font-sans">VAT 10% (USD)</span></td><td className="border p-2"></td></tr>
                    <tr><td colSpan={4} className="border p-2 text-right font-khmer whitespace-nowrap">សរុបរួម (ដុល្លារ) / <span className="font-sans">Grand Total (USD)</span></td><td className="border p-2"></td></tr>
                  </tbody>
                </table>
                <p className="mt-4 text-sm"><span className="font-khmer">សម្គាល់</span> / <span className="font-bold">Notes</span></p>
                <div className="h-24"></div>
                <div className="grid grid-cols-2 gap-8 mt-6">
                  <div className="text-center">
                    <div className="border-t border-gray-800 pt-1">
                      <p className="text-xs font-khmer">ហត្ថលេខា និង ឈ្មោះអ្នកទិញ</p>
                      <p className="text-xs">Customer&apos;s Signature &amp; Name</p>
                    </div>
                  </div>
                  <div className="text-center relative">
                    {companySealToggle && companySealUrl && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-20 h-20 opacity-90 pointer-events-none">
                        <Image src={companySealUrl} alt="Company Seal" fill sizes="80px" className="object-contain" unoptimized />
                      </div>
                    )}
                    <div className="border-t border-gray-800 pt-1">
                      <p className="text-xs font-khmer">ហត្ថលេខា និង ឈ្មោះអ្នកលក់</p>
                      <p className="text-xs">Seller&apos;s Signature &amp; Name</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice No. Format */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.invoiceNoFormat")}</p>
              <div className="flex items-center justify-between py-2 mb-3">
                <p className="text-sm text-gray-700">{t("settings.environment.useDefaultFormat")}</p>
                <Switch checked={useDefaultInvoiceFormat} onCheckedChange={v => { setUseDefaultInvoiceFormat(v); markChanged() }} />
              </div>
              {!useDefaultInvoiceFormat && (
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <div>
                    <Label className="text-xs">{t("settings.environment.prefix")}</Label>
                    <Input value={invoicePrefix} onChange={e => { setInvoicePrefix(e.target.value); markChanged() }} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">{t("settings.environment.issueDateFormat")}</Label>
                    <Select value={invoiceDateFormat} onValueChange={(v) => { setInvoiceDateFormat(v as InvoiceDateFormat); markChanged() }}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="YYYYMMDD">{t("settings.environment.dateFormat.yyyymmdd")}</SelectItem>
                        <SelectItem value="YYMMDD">{t("settings.environment.dateFormat.yymmdd")}</SelectItem>
                        <SelectItem value="YYYYMM">{t("settings.environment.dateFormat.yyyymm")}</SelectItem>
                        <SelectItem value="YYMM">{t("settings.environment.dateFormat.yymm")}</SelectItem>
                        <SelectItem value="YYYY">{t("settings.environment.dateFormat.yyyy")}</SelectItem>
                        <SelectItem value="YY">{t("settings.environment.dateFormat.yy")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">{t("settings.environment.countingSequence")}</Label>
                    <Select value={String(invoiceCountingDigits)} onValueChange={(v) => { setInvoiceCountingDigits(Number(v) as InvoiceCountingDigits); markChanged() }}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">{t("settings.environment.counting.d2")}</SelectItem>
                        <SelectItem value="3">{t("settings.environment.counting.d3")}</SelectItem>
                        <SelectItem value="4">{t("settings.environment.counting.d4")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
              <div className="mb-3">
                <Label className="text-xs">{t("settings.environment.preview")}</Label>
                <div className="mt-1 bg-gray-50 rounded px-3 py-2 text-sm font-mono">
                  {buildInvoiceNo({
                    prefix: useDefaultInvoiceFormat ? "IV" : (invoicePrefix.trim() || "IV"),
                    date: new Date(),
                    seq: 1,
                    dateFormat: useDefaultInvoiceFormat ? "YYYYMMDD" : invoiceDateFormat,
                    countingDigits: useDefaultInvoiceFormat ? 3 : invoiceCountingDigits,
                  })}
                </div>
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.displayVatTin")}</p>
                <Switch checked={displayVatTin} onCheckedChange={(v) => { setDisplayVatTin(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.displayKhqr")}</p>
                <Switch checked={displayKhqr} onCheckedChange={(v) => { setDisplayKhqr(v); markChanged() }} />
              </div>
              {/* KHQR / Company preview */}
              <div className="mt-3 border rounded-lg p-6 bg-white flex items-start gap-8">
                <div className="flex-shrink-0 w-40 h-40 flex items-center justify-center relative">
                  {companyLogoUrl ? (
                    <Image src={companyLogoUrl} alt="Company Logo" fill sizes="160px" className="object-contain" unoptimized />
                  ) : (
                    <div className="text-7xl font-bold text-[#0069B9] italic">W</div>
                  )}
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <p className="text-base font-khmer">{companyForm.nameKh}</p>
                    <p className="text-base font-bold">{companyForm.nameEn}</p>
                  </div>
                  {displayVatTin && (
                    <div>
                      <p className="text-sm font-khmer">លេខអត្តសញ្ញាណកម្ម អតប <span className="font-sans font-bold">(VAT TIN)</span></p>
                      <div className="flex gap-0.5 mt-1 flex-wrap">
                        {companyForm.vatTin.split("").map((ch, i) => (
                          <span key={i} className="inline-flex items-center justify-center w-6 h-6 border border-gray-700 text-sm font-mono">{ch}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-3 text-sm">
                    <div>
                      <p className="font-khmer text-xs text-gray-600">អាសយដ្ឋាន</p>
                      <p className="font-bold">Address</p>
                    </div>
                    <p>{[companyForm.addressLine1, companyForm.addressLine2, companyForm.city, companyForm.country].filter(Boolean).join(", ")}</p>
                    <div>
                      <p className="font-khmer text-xs text-gray-600">ទូរស័ព្ទលេខ</p>
                      <p className="font-bold">Telephone</p>
                    </div>
                    <p>{companyForm.telCode}{companyForm.telNumber}</p>
                  </div>
                </div>
                {displayKhqr && (
                  <div className="flex-shrink-0 w-32 h-40 flex items-center justify-center border rounded bg-white relative">
                    {companyQrUrl ? (
                      <Image src={companyQrUrl} alt="Invoice QR Code" fill sizes="128px" className="object-contain p-1" unoptimized />
                    ) : (
                      <span className="text-[10px] text-gray-400 text-center px-2">No QR uploaded in Company settings</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Contacts Settings */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.contactsSettings")}</p>
              <div className="flex items-center justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.defaultCurrency")}</p>
                <RadioGroup
                  value={contactDefaultCurrency}
                  onValueChange={(v) => { setContactDefaultCurrency(v as "USD" | "KHR"); markChanged() }}
                  className="flex gap-6"
                >
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="USD" id="ccu" /><Label htmlFor="ccu" className="text-sm">USD</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="KHR" id="cck" /><Label htmlFor="cck" className="text-sm">KHR</Label></div>
                </RadioGroup>
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.requireTaxId")}</p>
                <Switch checked={requireTaxId} onCheckedChange={(v) => { setRequireTaxId(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.useContactCategories")}</p>
                <Switch checked={useContactCategories} onCheckedChange={(v) => { setUseContactCategories(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.autoFillBillingPic")}</p>
                <Switch checked={autoFillBillingPic} onCheckedChange={(v) => { setAutoFillBillingPic(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.showInactiveContacts")}</p>
                <Switch checked={showInactiveContacts} onCheckedChange={(v) => { setShowInactiveContacts(v); markChanged() }} />
              </div>
            </div>

            {/* Item Management */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.itemManagement")}</p>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.useItem")}</p>
                <Switch checked={useItem} onCheckedChange={(v) => { setUseItem(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.useSpec")}</p>
                <Switch checked={useSpec} onCheckedChange={(v) => { setUseSpec(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.useProjectSite")}</p>
                <Switch checked={useProjectSite} onCheckedChange={(v) => { setUseProjectSite(v); markChanged() }} />
              </div>
              <div className="flex items-start justify-between py-2">
                <p className="text-sm text-gray-700">{t("settings.environment.useDiscount")}</p>
                <Switch checked={useDiscount} onCheckedChange={(v) => { setUseDiscount(v); markChanged() }} />
              </div>
            </div>

            {/* Taxation */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.taxationInfo")}</p>
              <div className="bg-white rounded-lg border">
                <Table>
                  <TableHeader><TableRow><TableHead>{t("settings.environment.taxName")}</TableHead><TableHead>{t("settings.environment.description")}</TableHead><TableHead>{t("settings.environment.rate")}</TableHead><TableHead>{t("settings.environment.active")}</TableHead><TableHead className="w-16"></TableHead></TableRow></TableHeader>
                  <TableBody>
                    {vatRows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm">{row.name}</TableCell>
                        <TableCell className="text-sm text-gray-500">{row.description}</TableCell>
                        <TableCell className="text-sm">{row.rate}</TableCell>
                        <TableCell><Switch checked={row.active} onCheckedChange={(v) => { setVatRows(vatRows.map((r, idx) => idx === i ? { ...r, active: v } : r)); markChanged() }} /></TableCell>
                        <TableCell>{!row.system && <div className="flex gap-1"><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                          setEditTaxIndex(i)
                          setEditTaxName(row.name)
                          setEditTaxDesc(row.description)
                          setEditTaxRate(row.rate.replace("%", ""))
                        }}><Pencil className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => { setVatRows(vatRows.filter((_, idx) => idx !== i)); toast.success(`${row.name} ${t("settings.environment.removed")}`); markChanged() }}><Trash2 className="h-3 w-3" /></Button></div>}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell><Input placeholder="Enter Tax Name" value={newTaxName} onChange={e => setNewTaxName(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder="Enter Description" value={newTaxDesc} onChange={e => setNewTaxDesc(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder="0%" value={newTaxRate} onChange={e => setNewTaxRate(e.target.value.replace("%", ""))} className="w-20" /></TableCell>
                      <TableCell colSpan={2}><Button variant="ghost" size="sm" onClick={handleAddTax} className="text-[#0069B9] h-[30px]">Add New</Button></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* WHT */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.wht")}</p>
              <div className="bg-white rounded-lg border">
                <Table>
                  <TableHeader><TableRow><TableHead>{t("settings.environment.taxName")}</TableHead><TableHead>{t("settings.environment.description")}</TableHead><TableHead>{t("settings.environment.rate")}</TableHead><TableHead>{t("settings.environment.active")}</TableHead><TableHead className="w-16"></TableHead></TableRow></TableHeader>
                  <TableBody>
                    {whtRows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm">{row.name}</TableCell>
                        <TableCell className="text-sm text-gray-500">{row.description ?? ""}</TableCell>
                        <TableCell className="text-sm">{row.rate}</TableCell>
                        <TableCell>
                          <Switch
                            checked={row.active}
                            onCheckedChange={(v) => {
                              setWhtRows(whtRows.map((r, idx) => idx === i ? { ...r, active: v } : r))
                              markChanged()
                            }}
                          />
                        </TableCell>
                        <TableCell>{!row.system && <div className="flex gap-1"><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                          setEditWhtIndex(i)
                          setEditWhtName(row.name)
                          setEditWhtDesc(row.description ?? "")
                          setEditWhtRate(row.rate.replace("%", ""))
                        }}><Pencil className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => { setWhtRows(whtRows.filter((_, idx) => idx !== i)); toast.success(`${row.name} ${t("settings.environment.removed")}`); markChanged() }}><Trash2 className="h-3 w-3" /></Button></div>}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell><Input placeholder="Enter WHT Name" value={newWhtName} onChange={e => setNewWhtName(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder="Enter Description" value={newWhtDesc} onChange={e => setNewWhtDesc(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder="0%" value={newWhtRate} onChange={e => setNewWhtRate(e.target.value.replace("%", ""))} className="w-20" /></TableCell>
                      <TableCell colSpan={2}><Button variant="ghost" size="sm" onClick={handleAddWht} className="text-[#0069B9] h-[30px]">Add New</Button></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Exchange Rate */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-3">{t("settings.environment.exchangeRate")}</p>
              <RadioGroup value={exchangeRateMode} onValueChange={v => { setExchangeRateMode(v); markChanged() }} className="space-y-2">
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="fixed" id="fixed" /><Label htmlFor="fixed" className="text-sm">{t("settings.environment.fixedRate")}</Label>
                  {exchangeRateMode === "fixed" && <span className="text-sm ml-2">USD 1 = KHR <Input value={fixedRate} onChange={e => { setFixedRate(e.target.value); markChanged() }} className="w-20 inline-flex" /></span>}
                </div>
                <div className="flex items-center gap-2"><RadioGroupItem value="nbc" id="nbc" /><Label htmlFor="nbc" className="text-sm">{t("settings.environment.nbcRate")}</Label></div>
              </RadioGroup>
              <div className="mt-4">
                <p className="text-sm font-bold text-gray-700 mb-2">Currency Conversion Settings <span className="font-normal text-gray-500">(for foreign currency exchange to KHR transactions resulting less then KHR 100)</span></p>
                <RadioGroup value={roundMode} onValueChange={v => { setRoundMode(v); markChanged() }} className="flex gap-6">
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="up" id="ru" /><Label htmlFor="ru" className="text-sm">{t("settings.environment.roundUp")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="off" id="ro" /><Label htmlFor="ro" className="text-sm">{t("settings.environment.roundOff")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="down" id="rd" /><Label htmlFor="rd" className="text-sm">{t("settings.environment.roundDown")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="none" id="rn" /><Label htmlFor="rn" className="text-sm">{t("settings.environment.noRounding")}</Label></div>
                </RadioGroup>
              </div>
              <div className="mt-4">
                <p className="text-sm font-bold text-gray-700 mb-2">Decimal Place Settings <span className="font-normal text-gray-500">(for calculation of foreign currencies resulting more than 2 decimal places)</span></p>
                <RadioGroup value={decimalMode} onValueChange={v => { setDecimalMode(v); markChanged() }} className="flex gap-6">
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="up" id="du" /><Label htmlFor="du" className="text-sm">{t("settings.environment.roundUp")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="off" id="do" /><Label htmlFor="do" className="text-sm">{t("settings.environment.roundOff")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="down" id="dd" /><Label htmlFor="dd" className="text-sm">{t("settings.environment.roundDown")}</Label></div>
                </RadioGroup>
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* Section 2 */}
        <AccordionSection title={t("settings.environment.sections.collections")}>
          <div className="flex items-start justify-between py-2">
            <div>
              <p className="text-sm text-gray-700">
                {t("settings.environment.autoMatchCredit")}{" "}
                <button
                  type="button"
                  onClick={() => { setMatchHistorySearch(""); setMatchHistorySelected([]); setMatchHistoryAccount("all"); setMatchHistoryOpen("credit") }}
                  className="text-[#0069B9] hover:underline ml-1"
                >
                  [ {t("settings.environment.autoMatchHistory")} ]
                </button>
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{t("settings.environment.autoMatchCreditDesc")}</p>
            </div>
            <Switch checked={autoMatchCredit} onCheckedChange={(v) => { setAutoMatchCredit(v); markChanged() }} />
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold text-gray-400 uppercase mb-2">{t("settings.environment.arMatching")}</p>
            <RadioGroup value={arMatching} onValueChange={(v) => { setArMatching(v as "contact" | "sales"); markChanged() }} className="space-y-2">
              <div className="flex items-center gap-2"><RadioGroupItem value="contact" id="mc" /><Label htmlFor="mc" className="text-sm">{t("settings.environment.manageByContact")}</Label></div>
              <div className="flex items-center gap-2"><RadioGroupItem value="sales" id="ms" /><Label htmlFor="ms" className="text-sm">{t("settings.environment.manageBySales")}</Label></div>
            </RadioGroup>
          </div>
        </AccordionSection>

        {/* Section 3 */}
        <AccordionSection title={t("settings.environment.sections.payments")}>
          <div className="flex items-start justify-between py-2">
            <div>
              <p className="text-sm font-bold text-gray-800">
                {t("settings.environment.autoMatchDebit")}{" "}
                <button
                  type="button"
                  onClick={() => { setMatchHistorySearch(""); setMatchHistorySelected([]); setMatchHistoryAccount("all"); setMatchHistoryOpen("debit") }}
                  className="text-[#0069B9] font-normal ml-1 hover:underline"
                >
                  [ {t("settings.environment.autoMatchHistory")} ]
                </button>
              </p>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                {t("settings.environment.autoMatchDebitDesc")}
              </p>
            </div>
            <Switch checked={autoMatchDebit} onCheckedChange={(v) => { setAutoMatchDebit(v); markChanged() }} />
          </div>

          <div className="flex items-start justify-between py-2">
            <div>
              <p className="text-sm font-bold text-gray-800">{t("settings.environment.useApproval")}</p>
              <p className="text-xs text-gray-500 mt-1">{t("settings.environment.useApprovalDesc")}</p>
            </div>
            <Switch checked={useApprovalForExpenses} onCheckedChange={(v) => { setUseApprovalForExpenses(v); markChanged() }} />
          </div>

          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.useApprovalTable")}</p>
            <Switch checked={useApprovalTableForApproval} onCheckedChange={(v) => { setUseApprovalTableForApproval(v); markChanged() }} />
          </div>
          {useApprovalTableForApproval && (
            <div className="flex items-center flex-wrap gap-6 pl-0">
              <RadioGroup value={approvalBlocks} onValueChange={(v) => { setApprovalBlocks(v); markChanged() }} className="flex flex-wrap gap-6">
                {[1,2,3,4,5].map(n => (
                  <div key={n} className="flex items-center gap-1.5"><RadioGroupItem value={String(n)} id={`b${n}`} /><Label htmlFor={`b${n}`} className="text-sm">{n} {t("settings.environment.blocks")}</Label></div>
                ))}
              </RadioGroup>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="rounded" checked={approvalDate} onChange={(e) => { setApprovalDate(e.target.checked); markChanged() }} /> Approval Date
              </label>
            </div>
          )}

          <div className="flex items-center justify-between py-2 mt-2">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.displayLogo")}</p>
            <Switch checked={displayLogoOnApproval} onCheckedChange={(v) => { setDisplayLogoOnApproval(v); markChanged() }} />
          </div>

          {/* Approval preview */}
          <div className="border rounded-lg p-6 bg-white">
            <div className="flex items-start gap-8">
              {displayLogoOnApproval && (
                <div className="flex-shrink-0 w-32 h-32 flex items-center justify-center relative">
                  {companyLogoUrl ? (
                    <Image src={companyLogoUrl} alt="Company Logo" fill sizes="128px" className="object-contain" unoptimized />
                  ) : (
                    <div className="text-6xl font-bold text-[#0069B9] italic">W</div>
                  )}
                </div>
              )}
              <div className="flex-1">
                {(() => {
                  const blocks = Math.max(1, Math.min(5, Number(approvalBlocks) || 5))
                  // Default block headers — 5th block is left blank to mirror the WABOOKS reference layout.
                  const headers = ["Requester", "1st Manager", "Acc. Manager", "BM HQ", ""].slice(0, blocks)
                  const sample = ["Yanchhoung", "", "Smith Rows", "", ""].slice(0, blocks)
                  return (
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr>
                          {headers.map((h, i) => (
                            <th key={i} className="border p-2 text-center font-bold">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          {sample.map((v, i) => (
                            <td key={i} className="border p-3 text-center h-16">{v}</td>
                          ))}
                        </tr>
                        {approvalDate && (
                          <tr>
                            {Array.from({ length: blocks }).map((_, i) => (
                              <td key={i} className="border p-2 text-center">/</td>
                            ))}
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )
                })()}
              </div>
            </div>
            <p className="text-center text-2xl font-bold mt-6">Approval</p>
          </div>

          <div className="flex items-center justify-between py-2 mt-3">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.displayDrafter")}</p>
            <Switch checked={displayDrafterOnApproval} onCheckedChange={(v) => { setDisplayDrafterOnApproval(v); markChanged() }} />
          </div>

          {/* Payroll Settings */}
          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.payrollSettings")}</p>
            <Switch checked={payrollEnabled} onCheckedChange={(v) => { setPayrollEnabled(v); markChanged() }} />
          </div>
          {payrollEnabled && (
          <div className="pl-0 space-y-4">
            <div>
              <p className="text-sm text-gray-700 mb-2">{t("settings.environment.noteOnPayslip")}</p>
              <Textarea  rows={10} value={payslipNote} onChange={(e) => { setPayslipNote(e.target.value); markChanged() }} />
              <p className="text-xs text-gray-400 text-right mt-1">({payslipNote.length} / 1,000 chars)</p>
            </div>

            <div>
              <p className="text-sm text-gray-700 mb-1">Preview</p>
              <p className="text-sm font-bold text-gray-800 border-b pb-2 mb-3">Send Email</p>
              <div className="space-y-3">
                <div className="grid grid-cols-[90px_1fr] items-center gap-3">
                  <Label className="text-sm">From</Label>
                  <div></div>
                </div>
                <div className="grid grid-cols-[90px_1fr] items-center gap-3">
                  <Label className="text-sm">Subject</Label>
                  <Input className="bg-gray-50" value="[WABOOKS Co., Ltd.]" disabled />
                </div>
                <div className="grid grid-cols-[90px_1fr_auto] items-center gap-3">
                  <Label className="text-sm">To</Label>
                  <Input placeholder="Employee" onChange={markChanged} />
                  <Button className="bg-[#0069B9] hover:bg-[#0057A0]" size="sm" onClick={() => toast.info("Recipient added")}>+Add</Button>
                </div>
                <div className="grid grid-cols-[90px_1fr] items-start gap-3">
                  <Label className="text-sm pt-2">Contents</Label>
                  <Textarea
                    rows={8}
                    className="bg-gray-50"
                    disabled
                    value={"[6 on April, 2026]\nDear [Employee Name],\nThis email is to inform you that your payslip for the pay period of [Pay Period Dates] is now available.\nImportant Information:\n    - Your net pay for this period is [Net Pay Amount].\n    - Your next pay date is [Next Pay Date]."}
                  />
                </div>
                <p className="text-xs text-gray-400 text-right">(358 Bytes / 1,000 Byte)</p>
              </div>
            </div>
          </div>
          )}
        </AccordionSection>

        {/* Section 4 */}
        <AccordionSection title={t("settings.environment.sections.balanceForwarding")}>
          <div className="flex items-start justify-between py-2">
            <div>
              <p className="text-sm text-gray-800">
                A/R Balance Forwarding Settings{" "}
                <button
                  type="button"
                  onClick={() => openSetup("ar")}
                  className="text-[#0069B9] hover:underline"
                >
                  [ Setup ]
                </button>
              </p>
              <p className="text-xs text-gray-400 mt-0.5">A/R Balance Forwarding by each Contact.</p>
            </div>
            <Switch checked={arEnabled} onCheckedChange={(v) => { setArEnabled(v); markChanged() }} />
          </div>

          <div className="flex items-start justify-between py-2">
            <div>
              <p className="text-sm text-gray-800">
                A/P Balance Forwarding Settings{" "}
                <button
                  type="button"
                  onClick={() => openSetup("ap")}
                  className="text-[#0069B9] hover:underline"
                >
                  [ Setup ]
                </button>
              </p>
              <p className="text-xs text-gray-400 mt-0.5">A/P Balance Forwarding by each Contact.</p>
            </div>
            <Switch checked={apEnabled} onCheckedChange={(v) => { setApEnabled(v); markChanged() }} />
          </div>

          <Dialog open={setupDialog !== null} onOpenChange={(o) => { if (!o) cancelSetup() }}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {setupDialog === "ar" ? "A/R" : "A/P"} Balance Forwarding Setup
                </DialogTitle>
                <DialogDescription>
                  Set the opening {setupDialog === "ar" ? "Account Receivable" : "Account Payable"} balance for each contact.
                </DialogDescription>
              </DialogHeader>
              <Input
                placeholder="Search contacts..."
                value={balanceSearch}
                onChange={(e) => setBalanceSearch(e.target.value)}
                
              />
              <div className="max-h-[50vh] overflow-auto border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Contact</TableHead>
                      <TableHead>Currency</TableHead>
                      <TableHead className="w-40">Opening Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(() => {
                      const q = balanceSearch.trim().toLowerCase()
                      const rows = listContactsSync({ includeDeleted: false })
                        .filter((c) => !q || c.displayName.toLowerCase().includes(q))
                      if (rows.length === 0) {
                        return (
                          <TableRow>
                            <TableCell colSpan={3} className="text-center text-sm text-gray-400 py-6">
                              No contacts match &ldquo;{balanceSearch}&rdquo;.
                            </TableCell>
                          </TableRow>
                        )
                      }
                      return rows.map((c) => {
                        const map = setupDialog === "ar" ? arBalances : apBalances
                        const setMap = setupDialog === "ar" ? setArBalances : setApBalances
                        return (
                          <TableRow key={c.id}>
                            <TableCell className="text-sm">{c.displayName}</TableCell>
                            <TableCell className="text-sm text-gray-500">{c.currency}</TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={map[c.id] ?? ""}
                                onChange={(e) => setMap({ ...map, [c.id]: e.target.value })}
                                className="h-[30px]"
                              />
                            </TableCell>
                          </TableRow>
                        )
                      })
                    })()}
                  </TableBody>
                </Table>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={cancelSetup}>Cancel</Button>
                <Button
                  className="bg-[#0069B9] hover:bg-[#0057A0]"
                  onClick={() => {
                    // Persist balance edits straight to the store so they don't depend on the global Save bar.
                    if (setupDialog === "ar") settings.set("arBalances", arBalances)
                    if (setupDialog === "ap") settings.set("apBalances", apBalances)
                    toast.success(`${setupDialog === "ar" ? "A/R" : "A/P"} balances saved`)
                    setBalanceSnapshot(null)
                    setSetupDialog(null)
                  }}
                >
                  Save
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </AccordionSection>

        {/* Section 5 */}
        <AccordionSection title={t("settings.environment.sections.reports")}>
          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">Use Approval Table for Reports</p>
            <Switch checked={useReportApproval} onCheckedChange={(v) => { setUseReportApproval(v); markChanged() }} />
          </div>
          {useReportApproval && (
            <>
              <div className="flex items-center flex-wrap gap-6">
                <RadioGroup value={reportBlocks} onValueChange={(v) => { setReportBlocks(v); markChanged() }} className="flex flex-wrap gap-6">
                  {[1,2,3,4,5].map(n => (
                    <div key={n} className="flex items-center gap-1.5"><RadioGroupItem value={String(n)} id={`rb${n}`} /><Label htmlFor={`rb${n}`} className="text-sm">{n} {t("settings.environment.blocks")}</Label></div>
                  ))}
                </RadioGroup>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" className="rounded" checked={reportApprovalDate} onChange={(e) => { setReportApprovalDate(e.target.checked); markChanged() }} />
                  Approval Date
                </label>
              </div>
              <div className="mt-2">
                <Label className="text-xs text-gray-500">Column Names</Label>
                <div className="grid grid-cols-5 gap-2 mt-1">
                  {Array.from({ length: Number(reportBlocks) || 0 }).map((_, i) => (
                    <Input
                      key={i}
                      value={reportApprovalColumns[i] ?? ""}
                      onChange={(e) => {
                        const next = [...reportApprovalColumns]
                        while (next.length <= i) next.push("")
                        next[i] = e.target.value
                        setReportApprovalColumns(next)
                        markChanged()
                      }}
                      className="h-[30px] text-xs"
                      placeholder={`Block ${i + 1}`}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">Display your Company Logo</p>
            <Switch checked={reportShowLogo} onCheckedChange={(v) => { setReportShowLogo(v); markChanged() }} />
          </div>

          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">Display the Print Date</p>
            <Switch checked={reportShowPrintDate} onCheckedChange={(v) => { setReportShowPrintDate(v); markChanged() }} />
          </div>

          {/* Report preview */}
          <div className="border rounded-lg p-6 bg-white mt-3">
            {useReportApproval && (
              <div className="flex justify-end mb-6">
                <table className="border-collapse text-sm">
                  <thead>
                    <tr>
                      {reportApprovalColumns.slice(0, Number(reportBlocks)).map((c, i) => (
                        <th key={i} className="border p-2 px-4 text-center font-bold min-w-[90px] max-w-[120px] truncate">{c}</th>
                      ))}
                      {Number(reportBlocks) < 5 && <th className="border p-2 px-4 min-w-[90px]"></th>}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {reportApprovalColumns.slice(0, Number(reportBlocks)).map((c, i) => (
                        <td key={i} className="border p-3 px-4 text-center h-16 truncate max-w-[120px]">{c}</td>
                      ))}
                      {Number(reportBlocks) < 5 && <td className="border p-3"></td>}
                    </tr>
                    {reportApprovalDate && (
                      <tr>
                        {Array.from({ length: Math.max(Number(reportBlocks), 1) + (Number(reportBlocks) < 5 ? 1 : 0) }).map((_, i) => (
                          <td key={i} className="border p-2 text-center">/</td>
                        ))}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-center text-2xl font-bold mb-2">Sales Report</p>
            <p className="text-right text-xs text-gray-500 mb-2">Last Update : 23-04-2026 16:22:14</p>
            <div className="flex justify-between text-sm mb-2">
              <span>Inquiry Period (23-04-2026 ~ 23-04-2026) Name : All</span>
              <span>Based on Transaction Statements</span>
            </div>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th rowSpan={2} className="border p-2 text-left align-bottom font-bold">Name</th>
                  <th rowSpan={2} className="border p-2 text-left align-bottom font-bold">Tax ID</th>
                  <th colSpan={4} className="border p-2 text-center font-bold">Sales</th>
                </tr>
                <tr className="bg-gray-100">
                  <th className="border p-2 text-left font-bold">No. of Invoices</th>
                  <th className="border p-2 text-right font-bold">Amount</th>
                  <th className="border p-2 text-right font-bold">Tax</th>
                  <th className="border p-2 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr><td colSpan={6} className="border p-6 text-center text-gray-500">No transaction found.</td></tr>
              </tbody>
            </table>

            <div className="flex items-center justify-between mt-6 border rounded p-3">
              <div className="flex items-center gap-3">
                {reportShowLogo && (
                  companyLogoUrl ? (
                    <div className="relative h-8 w-12">
                      <Image src={companyLogoUrl} alt="Company Logo" fill sizes="48px" className="object-contain" unoptimized />
                    </div>
                  ) : (
                    <div className="text-3xl font-bold text-[#0069B9] italic">W</div>
                  )
                )}
                <span className="text-sm font-bold">WABOOKS Co., Ltd.</span>
              </div>
              {reportShowPrintDate && <span className="text-sm text-gray-600">23-04-2026</span>}
            </div>
          </div>
        </AccordionSection>
      </div>

      {/* Edit Tax dialog */}
      <Dialog open={editTaxIndex !== null} onOpenChange={(o) => !o && setEditTaxIndex(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settings.environment.editTax")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">{t("settings.environment.taxName")}</Label>
              <Input value={editTaxName} onChange={(e) => setEditTaxName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">{t("settings.environment.description")}</Label>
              <Input value={editTaxDesc} onChange={(e) => setEditTaxDesc(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">{t("settings.environment.rate")}</Label>
              <Input
                value={editTaxRate}
                onChange={(e) => setEditTaxRate(e.target.value.replace("%", ""))}
                className="mt-1"
                placeholder="0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTaxIndex(null)}>Cancel</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0]"
              onClick={() => {
                if (editTaxIndex === null) return
                if (!editTaxName.trim()) { toast.error("Tax name is required."); return }
                setVatRows(vatRows.map((r, idx) => idx === editTaxIndex ? {
                  ...r,
                  name: editTaxName.trim(),
                  description: editTaxDesc.trim(),
                  rate: editTaxRate ? `${editTaxRate}%` : "0%",
                } : r))
                markChanged()
                toast.success("Tax updated.")
                setEditTaxIndex(null)
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit WHT dialog */}
      <Dialog open={editWhtIndex !== null} onOpenChange={(o) => !o && setEditWhtIndex(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit WHT</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">{t("settings.environment.taxName")}</Label>
              <Input value={editWhtName} onChange={(e) => setEditWhtName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">{t("settings.environment.description")}</Label>
              <Input value={editWhtDesc} onChange={(e) => setEditWhtDesc(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">{t("settings.environment.rate")}</Label>
              <Input
                value={editWhtRate}
                onChange={(e) => setEditWhtRate(e.target.value.replace("%", ""))}
                className="mt-1"
                placeholder="0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditWhtIndex(null)}>Cancel</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0]"
              onClick={() => {
                if (editWhtIndex === null) return
                if (!editWhtName.trim()) { toast.error("WHT name is required."); return }
                setWhtRows(whtRows.map((r, idx) => idx === editWhtIndex ? {
                  ...r,
                  name: editWhtName.trim(),
                  description: editWhtDesc.trim(),
                  rate: editWhtRate ? `${editWhtRate}%` : "0%",
                } : r))
                markChanged()
                toast.success("WHT updated.")
                setEditWhtIndex(null)
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Auto matching History dialog (UI scaffold — sample data, no engine) */}
      <Dialog open={matchHistoryOpen !== null} onOpenChange={(o) => { if (!o) setMatchHistoryOpen(null) }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t("settings.environment.autoMatchHistory")}</DialogTitle>
            <DialogDescription className="sr-only">
              {matchHistoryOpen === "debit"
                ? t("settings.environment.autoMatchDebit")
                : t("settings.environment.autoMatchCredit")}
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const rows = matchHistoryOpen === "debit" ? SAMPLE_DEBIT_RULES : SAMPLE_CREDIT_RULES
            const accounts = Array.from(new Set(rows.map((r) => r.accountNo)))
            const q = matchHistorySearch.trim().toLowerCase()
            const filtered = rows.filter((r) => {
              if (matchHistoryAccount !== "all" && r.accountNo !== matchHistoryAccount) return false
              if (!q) return true
              return [r.remarks, r.contact, r.purpose, r.projectSite].some((v) => v?.toLowerCase().includes(q))
            })
            const allChecked = filtered.length > 0 && filtered.every((r) => matchHistorySelected.includes(r.id))
            return (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex gap-2">
                    <Button
                      className="bg-[#0069B9] hover:bg-[#0057A0]"
                      onClick={() => toast.info(t("settings.environment.createRuleStub"))}
                    >
                      {t("settings.actions.create")}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={matchHistorySelected.length === 0}
                      onClick={() => {
                        toast.success(`${matchHistorySelected.length} ${t("settings.environment.ruleDeleted")}`)
                        setMatchHistorySelected([])
                      }}
                    >
                      {t("settings.actions.delete")}
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={matchHistoryAccount} onValueChange={setMatchHistoryAccount}>
                      <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("settings.environment.allAccounts")}</SelectItem>
                        {accounts.map((a) => (<SelectItem key={a} value={a}>{a}</SelectItem>))}
                      </SelectContent>
                    </Select>
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder={t("settings.environment.matchSearchPlaceholder")}
                        className="w-64 pl-8"
                        value={matchHistorySearch}
                        onChange={(e) => setMatchHistorySearch(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <div className="border rounded-md overflow-hidden">
                  <div className="max-h-[55vh] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50">
                          <TableHead className="w-10">
                            <Checkbox
                              checked={allChecked}
                              onCheckedChange={(v) => {
                                if (v) setMatchHistorySelected(filtered.map((r) => r.id))
                                else setMatchHistorySelected([])
                              }}
                            />
                          </TableHead>
                          <TableHead>{t("settings.environment.accountNo")}</TableHead>
                          <TableHead>{t("settings.environment.remarks")}</TableHead>
                          <TableHead>{t("settings.environment.contacts")}</TableHead>
                          <TableHead>{t("settings.environment.purpose")}</TableHead>
                          <TableHead>{t("settings.environment.projectSite")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center text-sm text-gray-400 py-10">
                              {t("settings.environment.noMatchingRules")}
                            </TableCell>
                          </TableRow>
                        ) : (
                          filtered.map((r) => {
                            const checked = matchHistorySelected.includes(r.id)
                            return (
                              <TableRow key={r.id}>
                                <TableCell>
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(v) => {
                                      setMatchHistorySelected((prev) =>
                                        v ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                                      )
                                    }}
                                  />
                                </TableCell>
                                <TableCell className="text-sm font-mono whitespace-nowrap">{r.accountNo}</TableCell>
                                <TableCell className="text-sm">{r.remarks}</TableCell>
                                <TableCell className="text-sm">
                                  {r.contact ? <span className="text-[#0069B9]">{r.contact}</span> : ""}
                                </TableCell>
                                <TableCell className="text-sm">
                                  {r.purpose ? <span className="text-[#0069B9]">{r.purpose}</span> : ""}
                                </TableCell>
                                <TableCell className="text-sm">
                                  {r.projectSite ? <span className="text-[#0069B9]">{r.projectSite}</span> : ""}
                                </TableCell>
                              </TableRow>
                            )
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Save Bar */}
      {hasChanges && (
        <div className="fixed bottom-0 right-0 bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-between z-50" style={{ width: "calc(100% - 200px)" }}>
          <span className="text-sm text-gray-500">{t("settings.environment.unsavedChanges")}</span>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>{t("settings.actions.saveChanges")}</Button>
        </div>
      )}
    </div>
  )
}
