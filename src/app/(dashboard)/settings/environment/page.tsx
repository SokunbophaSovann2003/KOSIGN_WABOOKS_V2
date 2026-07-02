"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"
import { useTranslation } from "@/hooks/useTranslation"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronDown, ChevronUp, Info, Pencil, Search, Trash2, Plus, Upload, FileSpreadsheet } from "lucide-react"
import { ContactCombobox } from "@/components/shared/ContactCombobox"
import { toast } from "@/lib/ui/app-toast"
import { listContactsSync } from "@/lib/api/contacts"
import { getOverride, setOverride, clearOverride } from "@/lib/utils/arApBalance"
import { useInvoiceSettingsStore, type VatRate, type WhtRate, type InvoiceDateFormat, type InvoiceCountingDigits } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { buildInvoiceNo } from "@/lib/utils/docNumber"

function AccordionSection({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(defaultOpen ?? false)
  return (
    <div className="border-b border-gray-200">
      <button
        type="button"
        aria-label={isOpen ? t("settings.environment.collapse") : t("settings.environment.expand")}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between py-4 text-left"
        onClick={() => setIsOpen((o) => !o)}
      >
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
        </span>
        <span className="text-gray-400">
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>
      {isOpen && <div className="pb-4 pl-6 space-y-6 max-w-[800px]">{children}</div>}
    </div>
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
  const [balanceSearch, setBalanceSearch] = useState("")
  // Working rows for the Setup dialog (add-as-you-go, like legacy szon_0007_001).
  // Single source of truth = the shared opening-balance store (lib/utils/arApBalance),
  // the SAME data the per-contact AR/AP history modal + the contact badges + the AR/AP
  // reports read. So a balance set here flows straight through to each contact.
  type BfRow = { rowId: string; contactId: string; amount: string }
  const [bfRows, setBfRows] = useState<BfRow[]>([])
  // Single Balance Forwarding Date applied to all rows in this dialog (the as-of cut-off).
  const [bfDate, setBfDate] = useState("")
  const uid = () => Math.random().toString(36).slice(2, 10)

  const openSetup = (which: "ar" | "ap") => {
    const type = which === "ar" ? "AR" : "AP"
    let seedDate = ""
    const rows: BfRow[] = []
    for (const c of listContactsSync({ includeDeleted: false })) {
      const ov = getOverride(type, c.id, c.currency)
      if (ov) {
        rows.push({ rowId: uid(), contactId: c.id, amount: String(ov.amount) })
        if (!seedDate) seedDate = ov.date
      }
    }
    rows.push({ rowId: uid(), contactId: "", amount: "" }) // trailing blank row to add a new contact
    setBfRows(rows)
    setBfDate((which === "ar" ? settings.arForwardingDate : settings.apForwardingDate) || seedDate || new Date().toISOString().split("T")[0])
    setBalanceSearch("")
    setSetupDialog(which)
  }
  const cancelSetup = () => {
    setBfRows([])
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
  const [approvalColumnLabels, setApprovalColumnLabels] = useState<string[]>(settings.approvalColumnLabels)
  const [approvalSigners, setApprovalSigners] = useState<string[]>(settings.approvalSigners)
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
    setAutoMatchCredit(settings.autoMatchCredit)
    setArMatching(settings.arMatching)
    setAutoMatchDebit(settings.autoMatchDebit)
    setUseApprovalForExpenses(settings.useApprovalForExpenses)
    setUseApprovalTableForApproval(settings.useApprovalTableForApproval)
    setApprovalBlocks(String(settings.approvalBlocks))
    setApprovalColumnLabels(settings.approvalColumnLabels)
    setApprovalSigners(settings.approvalSigners)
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
    if (!newTaxName.trim()) return toast.error(t("settings.environment.taxNameRequired"))
    setVatRows([...vatRows, { name: newTaxName, description: newTaxDesc, rate: newTaxRate ? `${newTaxRate}%` : "0%", active: false, system: false }])
    setNewTaxName(""); setNewTaxDesc(""); setNewTaxRate("")
    markChanged()
    toast.success(t("settings.environment.taxAdded"))
  }

  const handleAddWht = () => {
    if (!newWhtName.trim()) return toast.error(t("settings.environment.whtNameRequired"))
    setWhtRows([...whtRows, { name: newWhtName, description: newWhtDesc, rate: newWhtRate ? `${newWhtRate}%` : "0%", active: false, system: false }])
    setNewWhtName(""); setNewWhtDesc(""); setNewWhtRate("")
    markChanged()
    toast.success(t("settings.environment.whtAdded"))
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
      autoMatchCredit,
      arMatching,
      autoMatchDebit,
      useApprovalForExpenses,
      useApprovalTableForApproval,
      approvalBlocks: Number(approvalBlocks) || 5,
      approvalColumnLabels,
      approvalSigners,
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

  // Auto-save on Enter — no Save button. Textareas keep Enter for newlines.
  function handleKeyDownSave(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" || e.shiftKey) return
    if (e.target instanceof HTMLTextAreaElement) return
    if (!hasChanges) return
    e.preventDefault()
    handleSave()
  }

  return (
    <div className="pb-20" onKeyDown={handleKeyDownSave}>
      <PageHeader title={t("settings.environment.title")} className="border-b border-gray-200 pb-4 mb-0" />

      <div>
        {/* Section 1: Add/Issue transactions */}
        <AccordionSection title={t("settings.environment.sections.addIssue")} defaultOpen={true}>
          <div className="space-y-6">
            {/* Invoice Settings */}
            <div>
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.invoiceSettings")}</p>
              <div className="flex items-start justify-between pt-2 pb-1">
                <p className="text-sm font-bold text-gray-800">{t("settings.environment.companyEmailToggle")}</p>
                <Switch checked={useCompanyEmail} onCheckedChange={(v) => { setUseCompanyEmail(v); markChanged() }} />
              </div>
              <div className="mt-1">
                <Label className="text-xs">{t("settings.environment.noteOnInvoice")}</Label>
                <Textarea className="mt-1" rows={6} value={noteOnInvoice} onChange={(e) => { setNoteOnInvoice(e.target.value); markChanged() }} />
              </div>
              <div className="flex items-start justify-between pt-5 pb-1">
                <p className="text-sm font-bold text-gray-800">{t("settings.environment.companySealToggle")}</p>
                <Switch checked={companySealToggle} onCheckedChange={(v) => { setCompanySealToggle(v); markChanged() }} />
              </div>
              {/* Invoice preview */}
              <div className="mt-1 border rounded-lg p-4 bg-white">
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
                        <Image src={companySealUrl} alt={t("settings.environment.altCompanySeal")} fill sizes="80px" className="object-contain" unoptimized />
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
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.invoiceNoFormat")}</p>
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
                    <Image src={companyLogoUrl} alt={t("settings.environment.altCompanyLogo")} fill sizes="160px" className="object-contain" unoptimized />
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
                      <Image src={companyQrUrl} alt={t("settings.environment.altInvoiceQr")} fill sizes="128px" className="object-contain p-1" unoptimized />
                    ) : (
                      <span className="text-[10px] text-gray-400 text-center px-2">{t("settings.environment.noQrUploaded")}</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Contacts Settings */}
            <div>
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.contactsSettings")}</p>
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
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.itemManagement")}</p>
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
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.taxationInfo")}</p>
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
                      <TableCell><Input placeholder={t("settings.environment.enterTaxName")} value={newTaxName} onChange={e => setNewTaxName(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder={t("settings.environment.enterDescription")} value={newTaxDesc} onChange={e => setNewTaxDesc(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder="0%" value={newTaxRate} onChange={e => setNewTaxRate(e.target.value.replace("%", ""))} className="w-20" /></TableCell>
                      <TableCell colSpan={2}><Button variant="ghost" size="sm" onClick={handleAddTax} className="text-[#0069B9] h-[30px]">{t("settings.environment.addNew")}</Button></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* WHT */}
            <div>
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.wht")}</p>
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
                      <TableCell><Input placeholder={t("settings.environment.enterWhtName")} value={newWhtName} onChange={e => setNewWhtName(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder={t("settings.environment.enterDescription")} value={newWhtDesc} onChange={e => setNewWhtDesc(e.target.value)} /></TableCell>
                      <TableCell><Input placeholder="0%" value={newWhtRate} onChange={e => setNewWhtRate(e.target.value.replace("%", ""))} className="w-20" /></TableCell>
                      <TableCell colSpan={2}><Button variant="ghost" size="sm" onClick={handleAddWht} className="text-[#0069B9] h-[30px]">{t("settings.environment.addNew")}</Button></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Exchange Rate */}
            <div>
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">{t("settings.environment.exchangeRate")}</p>
              <RadioGroup value={exchangeRateMode} onValueChange={v => { setExchangeRateMode(v); markChanged() }} className="space-y-2">
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="fixed" id="fixed" /><Label htmlFor="fixed" className="text-sm">{t("settings.environment.fixedRate")}</Label>
                  {exchangeRateMode === "fixed" && <span className="text-sm ml-2">USD 1 = KHR <Input value={fixedRate} onChange={e => { setFixedRate(e.target.value); markChanged() }} className="w-20 inline-flex" /></span>}
                </div>
                <div className="flex items-center gap-2"><RadioGroupItem value="nbc" id="nbc" /><Label htmlFor="nbc" className="text-sm">{t("settings.environment.nbcRate")}</Label></div>
              </RadioGroup>
              <div className="mt-4">
                <p className="text-sm font-bold text-gray-700 mb-2">{t("settings.environment.currencyConversionSettings")} <span className="font-normal text-gray-500">{t("settings.environment.currencyConversionHint")}</span></p>
                <RadioGroup value={roundMode} onValueChange={v => { setRoundMode(v); markChanged() }} className="flex gap-6">
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="up" id="ru" /><Label htmlFor="ru" className="text-sm">{t("settings.environment.roundUp")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="off" id="ro" /><Label htmlFor="ro" className="text-sm">{t("settings.environment.roundOff")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="down" id="rd" /><Label htmlFor="rd" className="text-sm">{t("settings.environment.roundDown")}</Label></div>
                  <div className="flex items-center gap-1.5"><RadioGroupItem value="none" id="rn" /><Label htmlFor="rn" className="text-sm">{t("settings.environment.noRounding")}</Label></div>
                </RadioGroup>
              </div>
              <div className="mt-4">
                <p className="text-sm font-bold text-gray-700 mb-2">{t("settings.environment.decimalPlaceSettings")} <span className="font-normal text-gray-500">{t("settings.environment.decimalPlaceHint")}</span></p>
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
              <p className="text-sm font-bold text-gray-800">
                {t("settings.environment.autoMatchCredit")}{" "}
                <button
                  type="button"
                  onClick={() => { setMatchHistorySearch(""); setMatchHistorySelected([]); setMatchHistoryAccount("all"); setMatchHistoryOpen("credit") }}
                  className="text-[#0069B9] font-normal ml-1 hover:underline"
                >
                  [ {t("settings.environment.autoMatchHistory")} ]
                </button>
              </p>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{t("settings.environment.autoMatchCreditDesc")}</p>
            </div>
            <Switch checked={autoMatchCredit} onCheckedChange={(v) => { setAutoMatchCredit(v); markChanged() }} />
          </div>
          <div className="mt-3">
            <p className="text-sm font-bold text-gray-800 mb-2">{t("settings.environment.arMatching")}</p>
            <RadioGroup value={arMatching} onValueChange={(v) => { setArMatching(v as "contact" | "sales"); markChanged() }} className="space-y-2">
              <div className="flex items-center gap-2"><RadioGroupItem value="contact" id="mc" /><Label htmlFor="mc" className="text-sm font-bold text-gray-800">{t("settings.environment.manageByContact")}</Label></div>
              <div className="flex items-center gap-2"><RadioGroupItem value="sales" id="ms" /><Label htmlFor="ms" className="text-sm font-bold text-gray-800">{t("settings.environment.manageBySales")}</Label></div>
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
                <input type="checkbox" className="rounded" checked={approvalDate} onChange={(e) => { setApprovalDate(e.target.checked); markChanged() }} /> {t("settings.environment.approvalDate")}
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
                    <Image src={companyLogoUrl} alt={t("settings.environment.altCompanyLogo")} fill sizes="128px" className="object-contain" unoptimized />
                  ) : (
                    <div className="text-6xl font-bold text-[#0069B9] italic">W</div>
                  )}
                </div>
              )}
              <div className="flex-1">
                {(() => {
                  const blocks = Math.max(1, Math.min(5, Number(approvalBlocks) || 5))
                  return (
                    <table className="w-full table-fixed border-collapse text-sm">
                      <thead>
                        <tr>
                          {Array.from({ length: blocks }).map((_, i) => (
                            <th key={i} className="border p-0 text-center font-bold">
                              <input
                                value={approvalColumnLabels[i] ?? ""}
                                onChange={(e) => {
                                  const next = [...approvalColumnLabels]
                                  while (next.length <= i) next.push("")
                                  next[i] = e.target.value
                                  setApprovalColumnLabels(next)
                                  markChanged()
                                }}
                                placeholder={t("settings.environment.blockN", { n: i + 1 })}
                                className="w-full bg-transparent p-2 text-center font-bold outline-none focus:bg-blue-50"
                              />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          {Array.from({ length: blocks }).map((_, i) => (
                            <td key={i} className="border p-0 text-center h-16">
                              <input
                                value={approvalSigners[i] ?? ""}
                                onChange={(e) => {
                                  const next = [...approvalSigners]
                                  while (next.length <= i) next.push("")
                                  next[i] = e.target.value
                                  setApprovalSigners(next)
                                  markChanged()
                                }}
                                placeholder={t("settings.environment.signerN", { n: i + 1 })}
                                className="w-full h-16 bg-transparent p-2 text-center outline-none focus:bg-blue-50"
                              />
                            </td>
                          ))}
                        </tr>
                        {/* Date row — always present; shows the blank date line each approver signs against. */}
                        {/* Date row — blank date line; spaces left for the approver to write the date by hand. */}
                        <tr>
                          {Array.from({ length: blocks }).map((_, i) => (
                            <td key={i} className="border p-2 text-center text-gray-500">/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  )
                })()}
              </div>
            </div>
            <p className="text-center text-2xl font-bold mt-6">{t("settings.environment.approvalTitle")}</p>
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
              <p className="text-xs text-gray-400 text-right mt-1">({payslipNote.length} / 1,000 {t("settings.environment.chars")})</p>
            </div>

            <div>
              <p className="text-sm text-gray-700 mb-1">{t("settings.environment.preview")}</p>
              <p className="text-sm font-bold text-gray-800 border-b pb-2 mb-3">{t("settings.environment.sendEmail")}</p>
              <div className="space-y-3">
                <div className="grid grid-cols-[90px_1fr] items-center gap-3">
                  <Label className="text-sm">{t("settings.environment.emailFrom")}</Label>
                  <div></div>
                </div>
                <div className="grid grid-cols-[90px_1fr] items-center gap-3">
                  <Label className="text-sm">{t("settings.environment.emailSubject")}</Label>
                  <Input className="bg-gray-50" value="[WeBOOKS Co., Ltd.]" disabled />
                </div>
                <div className="grid grid-cols-[90px_1fr_auto] items-center gap-3">
                  <Label className="text-sm">{t("settings.environment.emailTo")}</Label>
                  <Input placeholder={t("settings.environment.employee")} onChange={markChanged} />
                  <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" size="sm" onClick={() => toast.info(t("settings.environment.recipientAdded"))}>{t("settings.environment.addRecipient")}</Button>
                </div>
                <div className="grid grid-cols-[90px_1fr] items-start gap-3">
                  <Label className="text-sm pt-2">{t("settings.environment.emailContents")}</Label>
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
              <p className="text-[13px] font-bold text-gray-800">
                {t("settings.environment.arBalanceForwarding")}{" "}
                <button
                  type="button"
                  onClick={() => openSetup("ar")}
                  className="text-[#0069B9] hover:underline"
                >
                  [ {t("settings.environment.setup")} ]
                </button>
              </p>
              <p className="text-[13px] text-gray-400 mt-2.5">{t("settings.environment.arBalanceForwardingDesc")}</p>
            </div>
            <Switch checked={arEnabled} onCheckedChange={(v) => { setArEnabled(v); markChanged() }} />
          </div>

          <div className="flex items-start justify-between py-2 mt-4">
            <div>
              <p className="text-[13px] font-bold text-gray-800">
                {t("settings.environment.apBalanceForwarding")}{" "}
                <button
                  type="button"
                  onClick={() => openSetup("ap")}
                  className="text-[#0069B9] hover:underline"
                >
                  [ {t("settings.environment.setup")} ]
                </button>
              </p>
              <p className="text-[13px] text-gray-400 mt-2.5">{t("settings.environment.apBalanceForwardingDesc")}</p>
            </div>
            <Switch checked={apEnabled} onCheckedChange={(v) => { setApEnabled(v); markChanged() }} />
          </div>

          <Dialog open={setupDialog !== null} onOpenChange={(o) => { if (!o) cancelSetup() }}>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <div className="flex items-center justify-between gap-3 pr-8">
                  <DialogTitle>
                    {setupDialog === "ar" ? t("settings.environment.arSetupTitle") : t("settings.environment.apSetupTitle")}
                  </DialogTitle>
                  <div className="relative w-56">
                    <Input
                      placeholder={t("settings.environment.searchNameTaxId")}
                      value={balanceSearch}
                      onChange={(e) => setBalanceSearch(e.target.value)}
                      className="h-[30px] text-xs pr-8"
                    />
                    <Search className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  </div>
                </div>
                <DialogDescription className="sr-only">
                  {setupDialog === "ar" ? t("settings.environment.arSetupDesc") : t("settings.environment.apSetupDesc")}
                </DialogDescription>
              </DialogHeader>

              {/* Forwarding date (left) + Excel actions (right) */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-[13px] text-gray-600">{t("settings.environment.balanceForwardingDate")}</label>
                  <DatePicker value={bfDate} onChange={setBfDate} className="h-[30px] text-xs w-40" />
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="h-[30px] text-xs gap-1.5" onClick={() => toast.info(t("settings.environment.excelComingSoon"))}>
                    <Upload className="h-3.5 w-3.5" /> {t("settings.environment.uploadExcel")}
                  </Button>
                  <Button variant="outline" size="sm" className="h-[30px] text-xs gap-1.5" onClick={() => toast.info(t("settings.environment.excelComingSoon"))}>
                    <FileSpreadsheet className="h-3.5 w-3.5" /> {t("settings.environment.downloadExcel")}
                  </Button>
                </div>
              </div>

              {/* Concept table — follows the Quotation line-items table: #EAEAEA header band,
                  semibold headers, border-t rows, round blue ＋ on the last row / red trash on
                  the rest. Fixed 270px scroll region with a sticky totals footer. */}
              <div className="rounded-md border border-gray-200 overflow-auto h-[270px]">
                <table
                  style={{
                    width: "100%",
                    color: "#494949",
                    fontSize: "13px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                    borderCollapse: "collapse",
                  }}
                >
                  <thead className="sticky top-0 z-10">
                    <tr style={{ backgroundColor: "#EAEAEA", color: "#494949" }}>
                      <th className="text-left font-semibold px-3 py-2.5 w-[40%]">{t("settings.environment.colName")}</th>
                      <th className="text-left font-semibold px-3 py-2.5 w-[22%]">{t("settings.environment.colTaxId")}</th>
                      <th className="text-left font-semibold px-3 py-2.5 w-[14%]">{t("settings.environment.colCurrency")}</th>
                      <th className="text-right font-semibold px-3 py-2.5 w-[18%]">{setupDialog === "ar" ? "AR" : "AP"}</th>
                      <th className="font-semibold px-3 py-2.5 w-[6%]" />
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const byId = Object.fromEntries(listContactsSync({ includeDeleted: false }).map((c) => [c.id, c]))
                      const q = balanceSearch.trim().toLowerCase()
                      const visible = bfRows.filter((r) => {
                        if (!q || !r.contactId) return true
                        const c = byId[r.contactId]
                        return !!c && (c.displayName.toLowerCase().includes(q) || (c.taxId ?? "").toLowerCase().includes(q))
                      })
                      const updateRow = (rowId: string, patch: Partial<BfRow>) =>
                        setBfRows((rows) => rows.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)))
                      const addRow = () =>
                        setBfRows((rows) => [...rows, { rowId: uid(), contactId: "", amount: "" }])
                      const removeRow = (rowId: string) =>
                        setBfRows((rows) => (rows.length > 1 ? rows.filter((r) => r.rowId !== rowId) : rows))
                      return visible.map((r, idx) => {
                        const c = r.contactId ? byId[r.contactId] : undefined
                        const isLast = idx === visible.length - 1
                        return (
                          <tr key={r.rowId} className="border-t border-gray-100">
                            <td className="px-2 py-2 min-w-[220px]">
                              <ContactCombobox
                                value={r.contactId || undefined}
                                onSelect={(ct) => updateRow(r.rowId, { contactId: ct.id })}
                                placeholder={t("settings.environment.selectContact")}
                                triggerClassName="h-[30px] text-[13px] bg-white"
                              />
                            </td>
                            <td className="px-2 py-2 text-gray-500">{c?.taxId ?? "—"}</td>
                            <td className="px-2 py-2 text-gray-500">{c?.currency ?? "—"}</td>
                            <td className="px-2 py-2">
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={r.amount}
                                onChange={(e) => updateRow(r.rowId, { amount: e.target.value })}
                                className="h-[30px] text-[13px] bg-white text-right"
                                min={0}
                                step="0.01"
                              />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <div className="flex justify-center">
                                {isLast ? (
                                  <Button
                                    size="icon"
                                    className="h-5 w-5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-xs p-0 [&_svg]:size-3"
                                    onClick={addRow}
                                    aria-label="Add row"
                                  >
                                    <Plus className="text-white" strokeWidth={3} />
                                  </Button>
                                ) : (
                                  <Button variant="ghost" size="icon" className="h-[30px] w-7 text-red-500" onClick={() => removeRow(r.rowId)} aria-label="Remove row">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    })()}
                  </tbody>
                  <tfoot className="sticky bottom-0">
                    {(() => {
                      const byId = Object.fromEntries(listContactsSync({ includeDeleted: false }).map((c) => [c.id, c]))
                      let usd = 0, khr = 0
                      for (const r of bfRows) {
                        const c = r.contactId ? byId[r.contactId] : undefined
                        const n = Number(r.amount)
                        if (!c || r.amount === "" || Number.isNaN(n)) continue
                        if (c.currency === "USD") usd += n
                        else if (c.currency === "KHR") khr += n
                      }
                      return (
                        <tr style={{ backgroundColor: "#EAEAEA", color: "#494949" }}>
                          <td colSpan={5} className="px-3 py-2">
                            <div className="flex items-center justify-end gap-6">
                              <span className="font-semibold">{t("settings.environment.total")}</span>
                              <span className="font-semibold">${usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                              <span className="font-semibold">R{khr.toLocaleString()}</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })()}
                  </tfoot>
                </table>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={cancelSetup}>{t("settings.actions.cancel")}</Button>
                <Button
                  className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
                  onClick={() => {
                    const type = setupDialog === "ar" ? "AR" : "AP"
                    // Map each row's amount by contact, then sync the SHARED opening-balance store
                    // (lib/utils/arApBalance) for EVERY contact: set when a valid amount is entered,
                    // clear otherwise. This is the same store the contact AR/AP modal, the contact
                    // badges, and the AR/AP reports read — so the change flows through everywhere.
                    const amountByContact: Record<string, string> = {}
                    for (const r of bfRows) {
                      if (!r.contactId || r.amount === "" || Number.isNaN(Number(r.amount))) continue
                      amountByContact[r.contactId] = r.amount
                    }
                    for (const c of listContactsSync({ includeDeleted: false })) {
                      const amt = amountByContact[c.id]
                      if (amt !== undefined) setOverride(type, c.id, c.currency, { date: bfDate, amount: Number(amt) })
                      else clearOverride(type, c.id, c.currency)
                    }
                    if (setupDialog === "ar") settings.set("arForwardingDate", bfDate)
                    else settings.set("apForwardingDate", bfDate)
                    toast.success(setupDialog === "ar" ? t("settings.environment.arBalancesSaved") : t("settings.environment.apBalancesSaved"))
                    setSetupDialog(null)
                  }}
                >
                  {t("settings.actions.save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </AccordionSection>

        {/* Section 5 */}
        <AccordionSection title={t("settings.environment.sections.reports")}>
          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.useApprovalTableReports")}</p>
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
                  {t("settings.environment.approvalDate")}
                </label>
              </div>
              <div className="mt-2">
                <Label className="text-xs text-gray-500">{t("settings.environment.columnNames")}</Label>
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
                      placeholder={t("settings.environment.blockN", { n: i + 1 })}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.displayCompanyLogo")}</p>
            <Switch checked={reportShowLogo} onCheckedChange={(v) => { setReportShowLogo(v); markChanged() }} />
          </div>

          <div className="flex items-center justify-between py-2">
            <p className="text-sm font-bold text-gray-800">{t("settings.environment.displayPrintDate")}</p>
            <Switch checked={reportShowPrintDate} onCheckedChange={(v) => { setReportShowPrintDate(v); markChanged() }} />
          </div>

          {/* Report preview */}
          <div className="border rounded-lg p-6 bg-white mt-3">
            {useReportApproval && (
              <div className="flex justify-end mb-6">
                <table className="border-collapse text-sm">
                  <thead>
                    <tr>
                      {Array.from({ length: Math.max(1, Math.min(5, Number(reportBlocks))) }, (_, i) => reportApprovalColumns[i] ?? '').map((c, i) => (
                        <th key={i} className="border p-2 px-4 text-center font-bold min-w-[90px] max-w-[120px] truncate">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {Array.from({ length: Math.max(1, Math.min(5, Number(reportBlocks))) }, (_, i) => reportApprovalColumns[i] ?? '').map((c, i) => (
                        <td key={i} className="border p-3 px-4 text-center h-16 truncate max-w-[120px]">{c}</td>
                      ))}
                    </tr>
                    {reportApprovalDate && (
                      <tr>
                        {Array.from({ length: Math.max(1, Math.min(5, Number(reportBlocks))) }).map((_, i) => (
                          <td key={i} className="border p-2 text-center">/</td>
                        ))}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-center text-2xl font-bold mb-2">{t("settings.environment.salesReport")}</p>
            <p className="text-right text-xs text-gray-500 mb-2">{t("settings.environment.lastUpdate")} : 23-04-2026 16:22:14</p>
            <div className="flex justify-between text-sm mb-2">
              <span>{t("settings.environment.inquiryPeriodSample")}</span>
              <span>{t("settings.environment.basedOnTransactionStatements")}</span>
            </div>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th rowSpan={2} className="border p-2 text-left align-bottom font-bold">{t("settings.environment.colName")}</th>
                  <th rowSpan={2} className="border p-2 text-left align-bottom font-bold">{t("settings.environment.colTaxId")}</th>
                  <th colSpan={4} className="border p-2 text-center font-bold">{t("settings.environment.colSales")}</th>
                </tr>
                <tr className="bg-gray-100">
                  <th className="border p-2 text-left font-bold">{t("settings.environment.colNoOfInvoices")}</th>
                  <th className="border p-2 text-right font-bold">{t("settings.environment.colAmount")}</th>
                  <th className="border p-2 text-right font-bold">{t("settings.environment.colTax")}</th>
                  <th className="border p-2 text-right font-bold">{t("settings.environment.colTotal")}</th>
                </tr>
              </thead>
              <tbody>
                <tr><td colSpan={6} className="border text-center text-gray-500"><div className="flex items-center justify-center h-[200px]">{t("settings.environment.noTransactionFound")}</div></td></tr>
              </tbody>
            </table>

            <div className="flex items-center justify-between mt-6 border rounded p-3">
              <div className="flex items-center gap-3">
                {reportShowLogo && (
                  companyLogoUrl ? (
                    <div className="relative h-8 w-12">
                      <Image src={companyLogoUrl} alt={t("settings.environment.altCompanyLogo")} fill sizes="48px" className="object-contain" unoptimized />
                    </div>
                  ) : (
                    <div className="text-3xl font-bold text-[#0069B9] italic">W</div>
                  )
                )}
                <span className="text-sm font-bold">WeBOOKS Co., Ltd.</span>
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
            <Button variant="outline" onClick={() => setEditTaxIndex(null)}>{t("settings.actions.cancel")}</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => {
                if (editTaxIndex === null) return
                if (!editTaxName.trim()) { toast.error(t("settings.environment.taxNameRequired")); return }
                setVatRows(vatRows.map((r, idx) => idx === editTaxIndex ? {
                  ...r,
                  name: editTaxName.trim(),
                  description: editTaxDesc.trim(),
                  rate: editTaxRate ? `${editTaxRate}%` : "0%",
                } : r))
                markChanged()
                toast.success(t("settings.environment.taxUpdated"))
                setEditTaxIndex(null)
              }}
            >
              {t("settings.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit WHT dialog */}
      <Dialog open={editWhtIndex !== null} onOpenChange={(o) => !o && setEditWhtIndex(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settings.environment.editWht")}</DialogTitle>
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
            <Button variant="outline" onClick={() => setEditWhtIndex(null)}>{t("settings.actions.cancel")}</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => {
                if (editWhtIndex === null) return
                if (!editWhtName.trim()) { toast.error(t("settings.environment.whtNameRequired")); return }
                setWhtRows(whtRows.map((r, idx) => idx === editWhtIndex ? {
                  ...r,
                  name: editWhtName.trim(),
                  description: editWhtDesc.trim(),
                  rate: editWhtRate ? `${editWhtRate}%` : "0%",
                } : r))
                markChanged()
                toast.success(t("settings.environment.whtUpdated"))
                setEditWhtIndex(null)
              }}
            >
              {t("settings.actions.save")}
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
                      className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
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
                            <TableCell colSpan={6} className="text-center text-sm text-gray-400">
                              <div className="flex items-center justify-center h-[200px]">{t("settings.environment.noMatchingRules")}</div>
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

      {/* Subtle hint: changes save on Enter (no Save button). */}
      {hasChanges && (
        <div className="fixed bottom-0 right-0 bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-end z-50" style={{ width: "calc(100% - 200px)" }}>
          <span className="text-sm text-gray-500">{t("settings.environment.pressEnterToSave")}</span>
        </div>
      )}
    </div>
  )
}
