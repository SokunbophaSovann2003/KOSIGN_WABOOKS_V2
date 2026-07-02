"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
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
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { toast } from "@/lib/ui/app-toast"

const typeLabelKeys: Record<string, TranslationKey> = {
  taxable_person: "contacts.type.taxable",
  non_taxable: "contacts.type.nonTaxable",
  overseas_company: "contacts.type.overseas",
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
  clearLabel,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
  clearLabel?: string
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
          aria-label={clearLabel ?? "Clear"}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-gray-300 text-white inline-flex items-center justify-center hover:bg-gray-400"
        >
          <span className="text-[10px] leading-none">×</span>
        </button>
      )}
    </div>
  )
}

export default function ViewContactPage() {
  const { t } = useTranslation()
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
      toast.success(t("contactDetail.toastUpdated"))
      router.replace(`/contacts/${id}`)
    } catch {
      toast.error(t("contactDetail.toastUpdateFailed"))
    }
  }

  function handleCancel() {
    router.replace(`/contacts/${id}`)
  }

  async function handleRestore() {
    const confirmed = await showConfirm(t("contactDetail.confirmRestore"))
    if (!confirmed) return
    toast.success(t("contactDetail.toastRestored", { name: contact?.displayName ?? "" }))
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
    return <div className="text-center py-12 text-gray-500">{t("contactDetail.notFound")}</div>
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
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">{t("contactDetail.title")}</h1>
      </div>

      {/* Trashed banner */}
      {isTrashed && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded px-4 py-3 mb-4">
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            {t("contactDetail.trashBanner")}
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
              {t("contactDetail.tabGeneral")}
            </TabsTrigger>
            <TabsTrigger
              value="documents"
              className="px-4 py-2 text-sm rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#0069B9] data-[state=active]:text-[#0069B9] data-[state=active]:font-semibold text-gray-500"
            >
              {t("contactDetail.tabDocuments")}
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
                <Search className="h-3.5 w-3.5 mr-1" /> {t("contactDetail.mocBusinessInfo")}
              </Button>
            )}
            {isTrashed ? (
              <Button
                size="sm"
                className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
                onClick={handleRestore}
              >
                <RotateCcw className="h-4 w-4 mr-1" /> {t("common.restore")}
              </Button>
            ) : !isEditMode ? (
              <Button
                variant="outline"
                size="sm"
                className="h-[30px]"
                onClick={() => router.replace(`/contacts/${id}?edit=1`)}
              >
                <Pencil className="h-4 w-4 mr-1" /> {t("common.edit")}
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
                  placeholder={t("contactDetail.placeholderContact")}
                  clearLabel={t("contactDetail.clear")}
                />
                <ClearInput
                  value={formTaxId}
                  onChange={setFormTaxId}
                  placeholder={t("contactDetail.placeholderTaxId")}
                  clearLabel={t("contactDetail.clear")}
                />
                <div />
                <div />
              </div>
              {/* Row 2: Company Name (KH) + Company Name (EN) + TEL code + TEL number */}
              <div className="grid grid-cols-[1fr_1fr_80px_180px] gap-2">
                <ClearInput
                  value={formCompanyKh}
                  onChange={setFormCompanyKh}
                  placeholder={t("contactDetail.placeholderCompanyKh")}
                  className="font-khmer"
                  clearLabel={t("contactDetail.clear")}
                />
                <ClearInput
                  value={formCompanyEn}
                  onChange={setFormCompanyEn}
                  placeholder={t("contactDetail.placeholderCompanyEn")}
                  clearLabel={t("contactDetail.clear")}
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
                  <span className="font-medium text-primary">AR</span>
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
                  <span className="font-medium text-primary">AP</span>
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
                      <span className="font-medium text-primary">AR</span>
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
                      <span className="font-medium text-primary">AP</span>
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
                    {t("contactDetail.inTrash")}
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
                  {t("contactDetail.companyInformation")}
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
                  <EditRow label={t("contactDetail.companyNameEng")}>
                    <Input value={formCompanyEn} onChange={(e) => setFormCompanyEn(e.target.value)} className="max-w-md" />
                  </EditRow>
                  <EditRow label={t("contactDetail.displayName")}>
                    <Input value={formDisplayName} onChange={(e) => setFormDisplayName(e.target.value)} className="max-w-md" />
                  </EditRow>
                  <EditRow label={t("contactDetail.typeOfSupplier")}>
                    <Select value={formType} onValueChange={setFormType}>
                      <SelectTrigger className="max-w-md"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {SUPPLIER_TYPES.map((st) => (
                          <SelectItem key={st.value} value={st.value}>
                            {typeLabelKeys[st.value] ? t(typeLabelKeys[st.value]) : st.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </EditRow>
                  <EditRow label={t("contactDetail.address")}>
                    <div className="space-y-2 max-w-2xl">
                      <Input value={formAddress1} onChange={(e) => setFormAddress1(e.target.value)} placeholder={t("contactDetail.address1")} className="" />
                      <Input value={formAddress2} onChange={(e) => setFormAddress2(e.target.value)} placeholder={t("contactDetail.address2")} className="" />
                      <div className="grid grid-cols-2 gap-2">
                        <Input value={formCity} onChange={(e) => setFormCity(e.target.value)} placeholder={t("contactDetail.cityState")} className="" />
                        <Input value={formCountry} onChange={(e) => setFormCountry(e.target.value)} className="" />
                      </div>
                    </div>
                  </EditRow>
                  {useContactCategories && (
                    <EditRow label={t("contactDetail.category")}>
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
                  <EditRow label={t("contactDetail.accountInfo")}>
                    <div className="grid grid-cols-[1fr_1fr] gap-2 max-w-2xl">
                      <BankCombobox value={formAccountId} onChange={setFormAccountId} />
                      <Input value={formAccountNo} onChange={(e) => setFormAccountNo(e.target.value)} placeholder={t("contactDetail.accountNo")} className="" />
                    </div>
                  </EditRow>
                  <EditRow label={t("contactDetail.currency")}>
                    <RadioGroup value={formCurrency} onValueChange={(v) => setFormCurrency(v as "KHR" | "USD")} className="flex items-center gap-6">
                      <Label htmlFor="edit-currency-khr" className="flex items-center gap-2 cursor-pointer text-sm font-normal">
                        <RadioGroupItem value="KHR" id="edit-currency-khr" />
                        KHR
                      </Label>
                      <Label htmlFor="edit-currency-usd" className="flex items-center gap-2 cursor-pointer text-sm font-normal">
                        <RadioGroupItem value="USD" id="edit-currency-usd" />
                        USD
                      </Label>
                    </RadioGroup>
                  </EditRow>
                  <EditRow label={t("contactDetail.memo")}>
                    <Input value={formMemo} onChange={(e) => setFormMemo(e.target.value)} placeholder={t("contactDetail.memo")} className="max-w-2xl" />
                  </EditRow>

                  <div className="grid grid-cols-[180px_1fr] gap-4 pt-3 mt-2 border-t border-gray-100">
                    <div className="text-sm text-gray-500 pt-2">{t("contactDetail.employeeInfo")}</div>
                    <div>
                      <EmployeeInfoTable employees={formEmployees} onChange={setFormEmployees} />
                    </div>
                  </div>
                </div>
              ) : (
                /* VIEW MODE — read-only display */
                <div className="space-y-0">
                  <InfoRow label={t("contactDetail.companyNameEng")}>{contact.companyNameEn}</InfoRow>
                  <InfoRow label={t("contactDetail.displayName")}>{contact.displayName}</InfoRow>
                  <InfoRow label={t("contactDetail.typeOfSupplier")}>{typeLabelKeys[contact.typeOfSupplier] ? t(typeLabelKeys[contact.typeOfSupplier]) : contact.typeOfSupplier}</InfoRow>
                  <InfoRow label={t("contactDetail.address")}>{fullAddress}</InfoRow>
                  <InfoRow label={t("contactDetail.category")}>
                    {contact.categories.length > 0
                      ? contact.categories
                          .map((cid) => categories.find((c) => c.id === cid)?.name)
                          .filter(Boolean)
                          .join(", ")
                      : null}
                  </InfoRow>
                  <InfoRow label={t("contactDetail.accountInfo")}>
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
                  <InfoRow label={t("contactDetail.currency")}>{contact.currency}</InfoRow>
                  <InfoRow label={t("contactDetail.memo")}>{contact.memo}</InfoRow>

                  {/* Person in Charge Info — V1 nests this as last row inside Company Info */}
                  <div className="grid grid-cols-[180px_1fr] gap-4 pt-3 mt-2 border-t border-gray-100">
                    <div className="text-sm text-gray-500 pt-0.5">{t("contactDetail.personInChargeInfo")}</div>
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
                  {t("contactDetail.documents")}
                </div>
                {documentsOpen ? (
                  <ChevronUp className="h-4 w-4 text-gray-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                )}
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-2">
              <DocumentsTab mode={isEditMode ? "edit" : "view"} />
            </CollapsibleContent>
          </Collapsible>
        </TabsContent>

        {/* Cancel/Save — V1-style centered, only in edit mode */}
        {isEditMode && (
          <div className="flex justify-center gap-3 mt-6 mb-4">
            <Button variant="outline" size="sm" className="h-[30px] px-10" onClick={handleCancel}>
              {t("common.cancel")}
            </Button>
            <Button size="sm" className="h-[30px] px-12 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>
              {t("common.save")}
            </Button>
          </div>
        )}

        {/* Activities — shared across tabs (V1 shows it on both) */}
        <Collapsible open={activitiesOpen} onOpenChange={setActivitiesOpen} className="mt-5">
          <CollapsibleTrigger asChild>
            <button className="w-full flex items-center justify-between bg-gray-100 hover:bg-gray-200 px-4 py-2 transition-colors">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                <Info className="h-4 w-4 text-[#0069B9]" />
                {t("contactDetail.activities")}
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
          {t("contactDetail.registered")}: {contact.registeredDate}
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
