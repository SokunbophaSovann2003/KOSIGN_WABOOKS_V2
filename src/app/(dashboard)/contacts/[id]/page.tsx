"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { DocumentsTab } from "@/components/contacts/DocumentsTab"
import { ActivitiesTab } from "@/components/contacts/ActivitiesTab"
import { EmployeeInfoTable, type EmployeeRow } from "@/components/contacts/EmployeeInfoTable"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Pencil,
  RotateCcw,
  AlertTriangle,
  Phone,
  Mail,
  Search,
  Info,
  ChevronUp,
  ChevronDown,
  User,
} from "lucide-react"
import { useConfirmStore } from "@/stores/confirmStore"
import { getContact, updateContact } from "@/lib/api/contacts"
import { useCategoryStore } from "@/stores/categoryStore"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { SUPPLIER_TYPES } from "@/constants/supplierTypes"
import { COUNTRY_CODES } from "@/constants/countryCodes"
import { CAMBODIA_BANKS } from "@/constants/cambodiaBanks"
import { BankCombobox } from "@/components/shared/BankCombobox"
import { CategoryBadges } from "@/components/contacts/CategoryBadge"
import { ArApHistoryModal } from "@/components/contacts/ArApHistoryModal"
import { ViewLocalCompanyModal } from "@/components/contacts/ViewLocalCompanyModal"
import { computeArBalance, computeApBalance } from "@/lib/utils/arApBalance"
import { toast } from "sonner"

const typeLabels: Record<string, string> = {
  taxable_person: "Taxable Person",
  non_taxable: "Non-Taxable Person",
  overseas_company: "Overseas Company",
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] gap-4 py-2">
      <div className="text-sm text-gray-500 pt-0.5">{label}</div>
      <div className="text-sm text-gray-800">{children || <span className="text-gray-400">—</span>}</div>
    </div>
  )
}

function EditRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] gap-4 py-2 items-center">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-sm">{children}</div>
    </div>
  )
}

/** V1-style input with an X clear button on the right (visible only when value is non-empty). */
function ClearInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className="relative">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${value ? "pr-7" : ""} ${className ?? ""}`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-gray-300 text-white inline-flex items-center justify-center hover:bg-gray-400"
        >
          <span className="text-[10px] leading-none">×</span>
        </button>
      )}
    </div>
  )
}

export default function ViewContactPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const showConfirm = useConfirmStore((s) => s.show)
  const { categories } = useCategoryStore()
  const useContactCategories = useInvoiceSettingsStore((s) => s.useContactCategories)
  const id = params.id as string
  const isEditMode = searchParams.get("edit") === "1"
  const [showArHistory, setShowArHistory] = useState(false)
  const [showApHistory, setShowApHistory] = useState(false)
  const [showMoCModal, setShowMoCModal] = useState(false)
  const [companyInfoOpen, setCompanyInfoOpen] = useState(true)
  const [activitiesOpen, setActivitiesOpen] = useState(true)
  const [documentsOpen, setDocumentsOpen] = useState(true)

  const { data: contact, isLoading } = useQuery({
    queryKey: ["contact", id],
    queryFn: () => getContact(id),
  })

  // --- Edit-mode form state (V1 inline edit) ---
  const [formCompanyEn, setFormCompanyEn] = useState("")
  const [formCompanyKh, setFormCompanyKh] = useState("")
  const [formDisplayName, setFormDisplayName] = useState("")
  const [formType, setFormType] = useState<string>("taxable_person")
  const [formTaxId, setFormTaxId] = useState("")
  const [formRepEn, setFormRepEn] = useState("")
  const [formRepKh, setFormRepKh] = useState("")
  const [formTelCode, setFormTelCode] = useState("+855")
  const [formTelNumber, setFormTelNumber] = useState("")
  const [formAddress1, setFormAddress1] = useState("")
  const [formAddress2, setFormAddress2] = useState("")
  const [formCity, setFormCity] = useState("")
  const [formCountry, setFormCountry] = useState("Cambodia")
  const [formCategories, setFormCategories] = useState<string[]>([])
  const [formAccountId, setFormAccountId] = useState("")
  const [formAccountNo, setFormAccountNo] = useState("")
  const [formCurrency, setFormCurrency] = useState<"KHR" | "USD">("KHR")
  const [formMemo, setFormMemo] = useState("")
  const [formEmployees, setFormEmployees] = useState<EmployeeRow[]>([])

  // Hydrate form state when entering edit mode
  useEffect(() => {
    if (!contact || !isEditMode) return
    setFormCompanyEn(contact.companyNameEn || "")
    setFormCompanyKh(contact.companyNameKh || "")
    setFormDisplayName(contact.displayName || "")
    setFormType(contact.typeOfSupplier)
    setFormTaxId(contact.taxId || "")
    setFormRepEn(contact.representative?.nameEn || "")
    setFormRepKh(contact.representative?.nameKh || "")
    setFormTelCode(contact.tel?.code || "+855")
    setFormTelNumber(contact.tel?.number || "")
    setFormAddress1(contact.address?.line1 || "")
    setFormAddress2(contact.address?.line2 || "")
    setFormCity(contact.address?.city || "")
    setFormCountry(contact.address?.country || "Cambodia")
    setFormCategories(contact.categories || [])
    setFormAccountId(contact.accountInfo?.accountId || "")
    setFormAccountNo(contact.accountInfo?.accountNo || "")
    setFormCurrency(contact.currency)
    setFormMemo(contact.memo || "")
    setFormEmployees(
      contact.employeeInfo && contact.employeeInfo.length > 0
        ? contact.employeeInfo.map((e) => ({ ...e }))
        : [{ name: "", phone: { code: "+855", number: "" }, email: "", remarks: "", inChargeOfBilling: false }]
    )
  }, [contact, isEditMode])

  function toggleCategory(catId: string) {
    setFormCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    )
  }

  async function handleSave() {
    if (!contact) return
    try {
      await updateContact(contact.id, {
        companyNameEn: formCompanyEn,
        companyNameKh: formCompanyKh,
        displayName: formDisplayName,
        typeOfSupplier: formType as Parameters<typeof updateContact>[1]["typeOfSupplier"],
        taxId: formTaxId,
        representative: { nameEn: formRepEn, nameKh: formRepKh },
        tel: { code: formTelCode, number: formTelNumber },
        address: { line1: formAddress1, line2: formAddress2, city: formCity, country: formCountry },
        categories: formCategories,
        accountInfo: { accountId: formAccountId, accountNo: formAccountNo },
        currency: formCurrency,
        memo: formMemo,
        employeeInfo: formEmployees.filter((e) => e.name?.trim() || e.phone?.number?.trim() || e.email?.trim()),
      })
      await queryClient.invalidateQueries({ queryKey: ["contact", id] })
      await queryClient.invalidateQueries({ queryKey: ["contacts"] })
      toast.success("Contact updated successfully")
      router.replace(`/contacts/${id}`)
    } catch {
      toast.error("Failed to update contact")
    }
  }

  function handleCancel() {
    router.replace(`/contacts/${id}`)
  }

  async function handleRestore() {
    const confirmed = await showConfirm("Would you like to restore this contact?")
    if (!confirmed) return
    toast.success(`${contact?.displayName} restored to Contacts Inquiry`)
    router.push("/contacts")
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (!contact) {
    return <div className="text-center py-12 text-gray-500">Contact not found</div>
  }

  const isTrashed = contact.isDeleted === true
  const currencySymbol = contact.currency === "USD" ? "$" : "R"
  const fullAddress = [
    contact.address.line1,
    contact.address.line2,
    contact.address.city,
    contact.address.country,
  ]
    .filter(Boolean)
    .join(", ")

  const hasMocInfo = Boolean(contact.mocBusinessInfo)
  const telDisplay = contact.tel?.number
    ? `${contact.tel.code || ""} ${contact.tel.number}`.trim()
    : ""

  return (
    <div className="bg-white -m-6 p-6 min-h-[calc(100vh-48px)]">
      {/* Top row: title only */}
      <div className="border-b border-gray-200 pb-3 mb-3">
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">Contact Details</h1>
      </div>

      {/* Trashed banner */}
      {isTrashed && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded px-4 py-3 mb-4">
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            This contact is in Trash. It is excluded from all transactions until restored.
          </p>
        </div>
      )}

      <Tabs defaultValue="general" className="w-full">
        {/* Tab strip with action cluster on the right */}
        <div className="flex items-end justify-between border-b border-gray-200 mb-4">
          <TabsList className="bg-transparent p-0 h-auto rounded-none gap-0">
            <TabsTrigger
              value="general"
              className="px-4 py-2 text-sm rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#0069B9] data-[state=active]:text-[#0069B9] data-[state=active]:font-semibold text-gray-500"
            >
              General Info
            </TabsTrigger>
            <TabsTrigger
              value="documents"
              className="px-4 py-2 text-sm rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#0069B9] data-[state=active]:text-[#0069B9] data-[state=active]:font-semibold text-gray-500"
            >
              Documents
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2 pb-3">
            {!isTrashed && (
              <Button
                variant="outline"
                size="sm"
                className="h-[30px]"
                onClick={() => setShowMoCModal(true)}
                disabled={!hasMocInfo}
              >
                <Search className="h-3.5 w-3.5 mr-1" /> MoC Business Info
              </Button>
            )}
            {isTrashed ? (
              <Button
                size="sm"
                className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0]"
                onClick={handleRestore}
              >
                <RotateCcw className="h-4 w-4 mr-1" /> Restore
              </Button>
            ) : !isEditMode ? (
              <Button
                variant="outline"
                size="sm"
                className="h-[30px]"
                onClick={() => router.replace(`/contacts/${id}?edit=1`)}
              >
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
            ) : null}
          </div>
        </div>

        {/* Contact name + Tax ID + representative + AR/AP — shared across tabs */}
        {isEditMode ? (
          /* V1 edit header: 2 rows of inputs + AR/AP on the right */
          <div className="flex items-start gap-6 flex-wrap mb-5">
            <div className="flex-1 min-w-[600px] space-y-2">
              {/* Row 1: Contact + Tax ID — aligned to row 2's first two columns */}
              <div className="grid grid-cols-[1fr_1fr_80px_180px] gap-2">
                <ClearInput
                  value={formDisplayName}
                  onChange={setFormDisplayName}
                  placeholder="Please Enter a Contact"
                />
                <ClearInput
                  value={formTaxId}
                  onChange={setFormTaxId}
                  placeholder="Please Enter a Tax ID"
                />
                <div />
                <div />
              </div>
              {/* Row 2: Company Name (KH) + Company Name (EN) + TEL code + TEL number */}
              <div className="grid grid-cols-[1fr_1fr_80px_180px] gap-2">
                <ClearInput
                  value={formCompanyKh}
                  onChange={setFormCompanyKh}
                  placeholder="Please Enter Company Name in Khmer"
                  className="font-khmer"
                />
                <ClearInput
                  value={formCompanyEn}
                  onChange={setFormCompanyEn}
                  placeholder="Please Enter Company Name in English"
                />
                <Select value={formTelCode} onValueChange={setFormTelCode}>
                  <SelectTrigger className="px-2">
                    <SelectValue>
                      <span className="font-medium">{formTelCode}</span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-sm">
                        <span className="font-medium">{c.value}</span>
                        <span className="ml-3 text-gray-500">{c.country}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={formTelNumber}
                  onChange={(e) => setFormTelNumber(e.target.value)}
                  placeholder="12 888 9999"
                />
              </div>
            </div>
            {/* AR/AP on the right */}
            {!isTrashed && (
              <div className="flex flex-col gap-1 pt-2">
                <button
                  onClick={() => setShowArHistory(true)}
                  className="inline-flex items-center gap-1 text-sm text-[#0069B9] hover:underline"
                >
                  <span className="font-medium text-gray-600">AR</span>
                  <span className="font-semibold">
                    {currencySymbol}
                    {computeArBalance(contact.id, contact.currency).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <Search className="h-3 w-3 text-[#0069B9]" />
                </button>
                <button
                  onClick={() => setShowApHistory(true)}
                  className="inline-flex items-center gap-1 text-sm text-[#0069B9] hover:underline"
                >
                  <span className="font-medium text-gray-600">AP</span>
                  <span className="font-semibold">
                    {currencySymbol}
                    {computeApBalance(contact.id, contact.currency).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <Search className="h-3 w-3 text-[#0069B9]" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* VIEW header (V1): big display name row, then dot-separated meta with AR/AP right-aligned */
          <div className="mb-5">
            {/* Row 1: large company display name */}
            <h2 className="text-[24px] font-bold text-gray-900 leading-tight mb-3">
              {contact.companyNameKh || contact.displayName}
            </h2>

            {/* Row 2: code · english name · representative · tel  ·····  AR  AP */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm text-gray-600">
                {contact.taxId && (
                  <span className="font-mono text-gray-700">{contact.taxId}</span>
                )}
                {contact.companyNameEn && (
                  <>
                    <span className="text-gray-400 text-lg leading-none">•</span>
                    <span className="text-gray-700">{contact.companyNameEn}</span>
                  </>
                )}
                {contact.representative?.nameEn && (
                  <>
                    <span className="text-gray-400 text-lg leading-none">•</span>
                    <span>{contact.representative.nameEn}</span>
                  </>
                )}
                {telDisplay && (
                  <>
                    <span className="text-gray-400 text-lg leading-none">•</span>
                    <span>{telDisplay}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3">
                {!isTrashed && (
                  <>
                    <button
                      onClick={() => setShowArHistory(true)}
                      className="inline-flex items-center gap-1 text-sm text-[#0069B9] hover:underline"
                    >
                      <span className="font-medium text-gray-600">AR</span>
                      <span className="font-semibold">
                        {currencySymbol}
                        {computeArBalance(contact.id, contact.currency).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <Search className="h-3 w-3 text-[#0069B9]" />
                    </button>

                    <button
                      onClick={() => setShowApHistory(true)}
                      className="inline-flex items-center gap-1 text-sm text-[#0069B9] hover:underline"
                    >
                      <span className="font-medium text-gray-600">AP</span>
                      <span className="font-semibold">
                        {currencySymbol}
                        {computeApBalance(contact.id, contact.currency).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <Search className="h-3 w-3 text-[#0069B9]" />
                    </button>
                  </>
                )}

                {isTrashed && (
                  <Badge variant="outline" className="text-xs bg-red-50 text-red-600 border-red-200">
                    In Trash
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}

        <TabsContent value="general" className="mt-0 space-y-5">
          {/* Company Information — collapsible with V1 gray bar */}
          <Collapsible open={companyInfoOpen} onOpenChange={setCompanyInfoOpen}>
            <CollapsibleTrigger asChild>
              <button className="w-full flex items-center justify-between bg-gray-100 hover:bg-gray-200 px-4 py-2 transition-colors">
                <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Info className="h-4 w-4 text-[#0069B9]" />
                  Company Information
                </div>
                {companyInfoOpen ? (
                  <ChevronUp className="h-4 w-4 text-gray-500" strokeWidth={1.5} />
                ) : (
                  <ChevronDown className="h-4 w-4 text-gray-500" strokeWidth={1.5} />
                )}
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3 px-2">
              {isEditMode ? (
                /* EDIT MODE — inline editable fields */
                <div className="space-y-0">
                  <EditRow label="Company Name (ENG)">
                    <Input value={formCompanyEn} onChange={(e) => setFormCompanyEn(e.target.value)} className="max-w-md" />
                  </EditRow>
                  <EditRow label="Display Name">
                    <Input value={formDisplayName} onChange={(e) => setFormDisplayName(e.target.value)} className="max-w-md" />
                  </EditRow>
                  <EditRow label="Type of Supplier">
                    <Select value={formType} onValueChange={setFormType}>
                      <SelectTrigger className="max-w-md"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {SUPPLIER_TYPES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </EditRow>
                  <EditRow label="Address">
                    <div className="space-y-2 max-w-2xl">
                      <Input value={formAddress1} onChange={(e) => setFormAddress1(e.target.value)} placeholder="Address 1" className="" />
                      <Input value={formAddress2} onChange={(e) => setFormAddress2(e.target.value)} placeholder="Address 2 (Optional)" className="" />
                      <div className="grid grid-cols-2 gap-2">
                        <Input value={formCity} onChange={(e) => setFormCity(e.target.value)} placeholder="City/State" className="" />
                        <Input value={formCountry} onChange={(e) => setFormCountry(e.target.value)} className="" />
                      </div>
                    </div>
                  </EditRow>
                  {useContactCategories && (
                    <EditRow label="Category">
                      <div className="grid grid-cols-3 gap-y-2 gap-x-4 max-w-md">
                        {categories.map((cat) => (
                          <div key={cat.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`edit-cat-${cat.id}`}
                              checked={formCategories.includes(cat.id)}
                              onCheckedChange={() => toggleCategory(cat.id)}
                            />
                            <label htmlFor={`edit-cat-${cat.id}`} className="text-sm cursor-pointer">{cat.name}</label>
                          </div>
                        ))}
                      </div>
                    </EditRow>
                  )}
                  <EditRow label="Account Info">
                    <div className="grid grid-cols-[1fr_1fr] gap-2 max-w-2xl">
                      <BankCombobox value={formAccountId} onChange={setFormAccountId} />
                      <Input value={formAccountNo} onChange={(e) => setFormAccountNo(e.target.value)} placeholder="Account No" className="" />
                    </div>
                  </EditRow>
                  <EditRow label="Currency">
                    <div className="flex items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="edit-currency" value="KHR" checked={formCurrency === "KHR"} onChange={() => setFormCurrency("KHR")} className="h-4 w-4" />
                        <span className="text-sm">KHR</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="edit-currency" value="USD" checked={formCurrency === "USD"} onChange={() => setFormCurrency("USD")} className="h-4 w-4" />
                        <span className="text-sm">USD</span>
                      </label>
                    </div>
                  </EditRow>
                  <EditRow label="Memo">
                    <Input value={formMemo} onChange={(e) => setFormMemo(e.target.value)} placeholder="Memo" className="max-w-2xl" />
                  </EditRow>

                  <div className="grid grid-cols-[180px_1fr] gap-4 pt-3 mt-2 border-t border-gray-100">
                    <div className="text-sm text-gray-500 pt-2">Employee Info</div>
                    <div>
                      <EmployeeInfoTable employees={formEmployees} onChange={setFormEmployees} />
                    </div>
                  </div>
                </div>
              ) : (
                /* VIEW MODE — read-only display */
                <div className="space-y-0">
                  <InfoRow label="Company Name (ENG)">{contact.companyNameEn}</InfoRow>
                  <InfoRow label="Display Name">{contact.displayName}</InfoRow>
                  <InfoRow label="Type of Supplier">{typeLabels[contact.typeOfSupplier]}</InfoRow>
                  <InfoRow label="Address">{fullAddress}</InfoRow>
                  <InfoRow label="Category">
                    {contact.categories.length > 0
                      ? contact.categories
                          .map((cid) => categories.find((c) => c.id === cid)?.name)
                          .filter(Boolean)
                          .join(", ")
                      : null}
                  </InfoRow>
                  <InfoRow label="Account Info">
                    {contact.accountInfo.accountId ? (
                      <span>
                        {(() => {
                          const known = CAMBODIA_BANKS.find((b) => b.code === contact.accountInfo.accountId)
                          return known ? `${known.code} | ${known.name}` : contact.accountInfo.accountId
                        })()}
                        {contact.accountInfo.accountNo && (
                          <span className="ml-2 text-gray-500 font-mono">{contact.accountInfo.accountNo}</span>
                        )}
                      </span>
                    ) : null}
                  </InfoRow>
                  <InfoRow label="Currency">{contact.currency}</InfoRow>
                  <InfoRow label="Memo">{contact.memo}</InfoRow>

                  {/* Person in Charge Info — V1 nests this as last row inside Company Info */}
                  <div className="grid grid-cols-[180px_1fr] gap-4 pt-3 mt-2 border-t border-gray-100">
                    <div className="text-sm text-gray-500 pt-0.5">Person in Charge Info</div>
                    <div className="text-sm text-gray-800">
                      {contact.employeeInfo.length > 0 && (
                        <div className="space-y-2">
                          {contact.employeeInfo.map((emp, i) => (
                            <div key={i} className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                              <span className="text-gray-800 min-w-[100px]">{emp.name || ""}</span>
                              {emp.phone?.number && (
                                <span className="inline-flex items-center gap-1 text-gray-700">
                                  <Phone className="h-3 w-3 text-gray-400" />
                                  {emp.phone.code} {emp.phone.number}
                                </span>
                              )}
                              {emp.email && (
                                <span className="inline-flex items-center gap-1 text-gray-700">
                                  <Mail className="h-3 w-3 text-gray-400" />
                                  {emp.email}
                                </span>
                              )}
                              {emp.remarks && (
                                <span className="text-gray-600">{emp.remarks}</span>
                              )}
                              {emp.inChargeOfBilling && (
                                <span className="inline-flex items-center gap-1 text-xs text-gray-700">
                                  <User className="h-3 w-3 text-gray-400" />
                                  <span className="font-semibold">TAX</span>
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>

        </TabsContent>

        <TabsContent value="documents" className="mt-0">
          {/* V1-style gray bar Documents header — collapsible */}
          <Collapsible open={documentsOpen} onOpenChange={setDocumentsOpen}>
            <CollapsibleTrigger asChild>
              <button className="w-full flex items-center justify-between bg-gray-100 hover:bg-gray-200 px-4 py-2 mb-3 transition-colors">
                <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Info className="h-4 w-4 text-[#0069B9]" />
                  Documents
                </div>
                {documentsOpen ? (
                  <ChevronUp className="h-4 w-4 text-gray-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                )}
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-2">
              <DocumentsTab mode="view" />
            </CollapsibleContent>
          </Collapsible>
        </TabsContent>

        {/* Cancel/Save — V1-style centered, only in edit mode */}
        {isEditMode && (
          <div className="flex justify-center gap-3 mt-6 mb-4">
            <Button variant="outline" size="sm" className="h-[30px] px-10" onClick={handleCancel}>
              Cancel
            </Button>
            <Button size="sm" className="h-[30px] px-12 bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>
              Save
            </Button>
          </div>
        )}

        {/* Activities — shared across tabs (V1 shows it on both) */}
        <Collapsible open={activitiesOpen} onOpenChange={setActivitiesOpen} className="mt-5">
          <CollapsibleTrigger asChild>
            <button className="w-full flex items-center justify-between bg-gray-100 hover:bg-gray-200 px-4 py-2 transition-colors">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                <Info className="h-4 w-4 text-[#0069B9]" />
                Activities
              </div>
              {activitiesOpen ? (
                <ChevronUp className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              )}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 px-2">
            <ActivitiesTab contactId={id} readOnly={isTrashed} />
          </CollapsibleContent>
        </Collapsible>

        <div className="text-xs text-gray-400 pt-4 mt-4 border-t">
          Registered: {contact.registeredDate}
        </div>
      </Tabs>

      {/* MoC Business Info — view stored MoC data (read-only) */}
      {contact.mocBusinessInfo && (
        <ViewLocalCompanyModal
          open={showMoCModal}
          onOpenChange={setShowMoCModal}
          company={contact.mocBusinessInfo}
          readOnly
        />
      )}

      {/* AR / AP History Modals */}
      <ArApHistoryModal
        open={showArHistory}
        onOpenChange={setShowArHistory}
        type="AR"
        contactId={contact.id}
        contactName={contact.displayName}
        currency={contact.currency}
      />
      <ArApHistoryModal
        open={showApHistory}
        onOpenChange={setShowApHistory}
        type="AP"
        contactId={contact.id}
        contactName={contact.displayName}
        currency={contact.currency}
      />
    </div>
  )
}
