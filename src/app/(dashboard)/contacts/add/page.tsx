"use client"

import { Suspense, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { contactSchema, type ContactFormValues } from "@/lib/validations/contact.schema"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SUPPLIER_TYPES } from "@/constants/supplierTypes"
import { useCategoryStore } from "@/stores/categoryStore"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { SearchEntityModal } from "@/components/contacts/SearchEntityModal"
import { ViewLocalCompanyModal } from "@/components/contacts/ViewLocalCompanyModal"

import { EmployeeInfoTable, type EmployeeRow } from "@/components/contacts/EmployeeInfoTable"
import { DocumentsTab } from "@/components/contacts/DocumentsTab"
import { ROUTES } from "@/constants/routes"
import { toast } from "@/lib/ui/app-toast"
import { useQueryClient } from "@tanstack/react-query"
import { createContact, getContact, updateContact } from "@/lib/api/contacts"
import { ArrowLeft, Search, X, Info, RotateCcw, Check } from "lucide-react"
import type { MoCCompany } from "@/types/moc.types"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { CAMBODIA_BANKS } from "@/constants/cambodiaBanks"
import { COUNTRY_CODES } from "@/constants/countryCodes"
import { BankCombobox } from "@/components/shared/BankCombobox"

export default function AddContactPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AddContactPageInner />
    </Suspense>
  )
}

function LoadingFallback() {
  const { t } = useTranslation()
  return <div className="p-6 text-sm text-gray-500">{t("common.loading")}</div>
}

function AddContactPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const copyFromId = searchParams.get("copyFrom")
  const editFromId = searchParams.get("editFrom")
  const isEditMode = !!editFromId
  const { categories } = useCategoryStore()
  const requireTaxId = useInvoiceSettingsStore((s) => s.requireTaxId)
  const useContactCategories = useInvoiceSettingsStore((s) => s.useContactCategories)
  const settingsDefaultCurrency = useInvoiceSettingsStore((s) => s.contactDefaultCurrency)
  const { t } = useTranslation()
  const [isMoCModalOpen, setIsMoCModalOpen] = useState(false)
  const [mocViewCompany, setMocViewCompany] = useState<MoCCompany | null>(null)
  const [appliedMoC, setAppliedMoC] = useState<MoCCompany | null>(null)
  const [mocBanner, setMocBanner] = useState(false)
  const [highlightFields, setHighlightFields] = useState<string[]>([])
  const [employees, setEmployees] = useState<EmployeeRow[]>([
    { name: "", phone: { code: "+855", number: "" }, email: "", remarks: "", inChargeOfBilling: false },
  ])
  const [docsResetKey, setDocsResetKey] = useState(0)

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      companyNameEn: "",
      companyNameKh: "",
      displayName: "",
      typeOfSupplier: "taxable_person",
      representative: { nameKh: "", nameEn: "" },
      tel: { code: "+855", number: "" },
      fax: { code: "+855", number: "" },
      website: "",
      address: { line1: "", line2: "", city: "Phnom Penh", country: "Cambodia" },
      categories: [],
      currency: settingsDefaultCurrency,
      taxId: "",
      email: "",
      memo: "",
      accountId: "",
      accountNo: "",
      employees: [],
    },
  })

  const watchedValues = form.watch()

  useEffect(() => {
    if (!copyFromId) return
    let cancelled = false
    ;(async () => {
      let c
      try {
        c = await getContact(copyFromId)
      } catch {
        if (!cancelled) toast.error(t("addContact.failedLoadCopy"))
        return
      }
      if (cancelled) return
      if (!c) {
        toast.error(t("addContact.contactNotFound"))
        return
      }
      setEmployees(
        c.employeeInfo && c.employeeInfo.length > 0
          ? c.employeeInfo.map((e) => ({ ...e }))
          : [{ name: "", phone: { code: "+855", number: "" }, email: "", remarks: "", inChargeOfBilling: false }]
      )
      form.reset({
        companyNameEn: `${c.companyNameEn} ${t("addContact.copySuffix")}`,
        companyNameKh: c.companyNameKh ?? "",
        displayName: `${c.displayName} ${t("addContact.copySuffix")}`,
        typeOfSupplier: c.typeOfSupplier,
        representative: {
          nameEn: c.representative?.nameEn ?? "",
          nameKh: c.representative?.nameKh ?? "",
        },
        tel: { code: c.tel?.code ?? "+855", number: c.tel?.number ?? "" },
        fax: { code: "+855", number: "" },
        website: "",
        address: {
          line1: c.address?.line1 ?? "",
          line2: c.address?.line2 ?? "",
          city: c.address?.city ?? "Phnom Penh",
          country: c.address?.country ?? "Cambodia",
        },
        categories: c.categories ?? [],
        currency: c.currency,
        taxId: c.taxId ?? "",
        email: c.email ?? "",
        memo: c.memo ?? "",
        accountId: c.accountInfo?.accountId ?? "",
        accountNo: c.accountInfo?.accountNo ?? "",
        employees: [],
      })
      toast.info(t("addContact.copiedFrom", { name: c.displayName }))
    })()
    return () => { cancelled = true }
  }, [copyFromId, form])

  // Prefill for Edit mode
  useEffect(() => {
    if (!editFromId) return
    let cancelled = false
    ;(async () => {
      let c
      try {
        c = await getContact(editFromId)
      } catch {
        if (!cancelled) toast.error(t("addContact.failedLoadEdit"))
        return
      }
      if (cancelled) return
      if (!c) {
        toast.error(t("addContact.contactNotFound"))
        return
      }
      setEmployees(
        c.employeeInfo && c.employeeInfo.length > 0
          ? c.employeeInfo.map((e) => ({ ...e }))
          : [{ name: "", phone: { code: "+855", number: "" }, email: "", remarks: "", inChargeOfBilling: false }]
      )
      if (c.mocBusinessInfo) setAppliedMoC(c.mocBusinessInfo)
      form.reset({
        companyNameEn: c.companyNameEn,
        companyNameKh: c.companyNameKh ?? "",
        displayName: c.displayName,
        typeOfSupplier: c.typeOfSupplier,
        representative: {
          nameEn: c.representative?.nameEn ?? "",
          nameKh: c.representative?.nameKh ?? "",
        },
        tel: { code: c.tel?.code ?? "+855", number: c.tel?.number ?? "" },
        fax: { code: "+855", number: "" },
        website: "",
        address: {
          line1: c.address?.line1 ?? "",
          line2: c.address?.line2 ?? "",
          city: c.address?.city ?? "Phnom Penh",
          country: c.address?.country ?? "Cambodia",
        },
        categories: c.categories ?? [],
        currency: c.currency,
        taxId: c.taxId ?? "",
        email: c.email ?? "",
        memo: c.memo ?? "",
        accountId: c.accountInfo?.accountId ?? "",
        accountNo: c.accountInfo?.accountNo ?? "",
        employees: [],
      })
    })()
    return () => { cancelled = true }
  }, [editFromId, form])


  function handleMoCConfirm(company: MoCCompany) {
    // Open View Local Company Details modal before applying
    setIsMoCModalOpen(false)
    setMocViewCompany(company)
  }

  function handleMoCApply(company: MoCCompany) {
    form.setValue("companyNameKh", company.businessNameKh)
    form.setValue("companyNameEn", company.businessNameEn)
    form.setValue("displayName", company.businessNameEn)
    form.setValue("taxId", company.taxId ?? "")
    form.setValue("address.line1", company.address)
    form.setValue("typeOfSupplier", "taxable_person")
    if (company.representative) {
      form.setValue("representative.nameEn", company.representative)
    }
    setHighlightFields(["companyNameEn", "companyNameKh", "displayName", "taxId", "address.line1", "representative.nameEn"])
    setTimeout(() => setHighlightFields([]), 1500)
    setMocBanner(true)
    setAppliedMoC(company)
    setMocViewCompany(null)
  }

  const queryClient = useQueryClient()

  function handleReset() {
    form.reset()
    setEmployees([{ name: "", phone: { code: "+855", number: "" }, email: "", remarks: "", inChargeOfBilling: false }])
    setDocsResetKey((k) => k + 1)
    setHighlightFields([])
    setAppliedMoC(null)
    setMocBanner(false)
  }

  async function onSubmit(data: ContactFormValues) {
    if (requireTaxId && data.typeOfSupplier === "taxable_person" && !data.taxId?.trim()) {
      form.setError("taxId", { type: "manual", message: t("addContact.taxIdRequired") })
      setHighlightFields(["taxId"])
      return
    }
    try {
      const employeeInfo = employees
        .filter((e) => e.name.trim() !== "" || e.phone.number.trim() !== "" || e.email.trim() !== "")
        .map((e) => ({
          name: e.name.trim(),
          phone: { code: e.phone.code, number: e.phone.number.trim() },
          email: e.email.trim(),
          remarks: e.remarks.trim(),
          inChargeOfBilling: e.inChargeOfBilling,
        }))
      const payload = {
        companyNameEn: data.companyNameEn,
        companyNameKh: data.companyNameKh || "",
        displayName: data.displayName,
        typeOfSupplier: data.typeOfSupplier,
        representative: {
          nameKh: data.representative.nameKh || "",
          nameEn: data.representative.nameEn,
        },
        tel: data.tel,
        address: {
          line1: data.address.line1,
          line2: data.address.line2 || "",
          city: data.address.city || "",
          country: data.address.country,
        },
        categories: data.categories,
        currency: data.currency,
        taxId: data.taxId,
        email: data.email,
        memo: data.memo,
        employeeInfo,
        mocBusinessInfo: appliedMoC ?? undefined,
      }
      if (isEditMode && editFromId) {
        await updateContact(editFromId, payload)
        await queryClient.invalidateQueries({ queryKey: ["contacts"] })
        await queryClient.invalidateQueries({ queryKey: ["contact", editFromId] })
        toast.success(t("addContact.updateSuccess"))
        router.push(`/contacts/${editFromId}`)
      } else {
        await createContact(payload)
        await queryClient.invalidateQueries({ queryKey: ["contacts"] })
        toast.success(t("addContact.createSuccess"))
        router.push(ROUTES.CONTACTS)
      }
    } catch {
      toast.error(isEditMode ? t("addContact.updateFailed") : t("addContact.createFailed"))
    }
  }

  function hlClass(fieldName: string) {
    return highlightFields.includes(fieldName) ? "animate-highlight-fill" : ""
  }

  function toggleCategory(catId: string) {
    const current = form.getValues("categories") || []
    if (current.includes(catId)) {
      form.setValue("categories", current.filter((id: string) => id !== catId))
    } else {
      form.setValue("categories", [...current, catId])
    }
  }

  const selectedCategories = watchedValues.categories || []

  return (
    <div className="pb-24 bg-white -m-6 p-6 min-h-[calc(100vh-48px)]">
      {/* Page Header */}
      <div className="border-b border-gray-200 pb-3">
        <Link
          href={ROUTES.CONTACTS}
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 mb-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t("addContact.back")}
        </Link>
        <h1 className="text-[20px] font-bold text-gray-800 leading-tight">
          {isEditMode ? t("addContact.editTitle") : t("addContact.title")}
        </h1>
      </div>

      {/* MoC Banner */}
      {mocBanner && (
        <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 mb-4">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-500" />
            <span className="text-sm text-blue-700">
              {t("addContact.mocBanner")}
            </span>
          </div>
          <button onClick={() => setMocBanner(false)} className="text-blue-400 hover:text-blue-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="[&_input]:bg-white [&_textarea]:bg-white [&_[role=combobox]]:bg-white">
          <Tabs defaultValue="general" className="w-full">
            <div className="flex items-center justify-between border-b border-gray-200 mb-4">
              <TabsList className="bg-transparent p-0 h-auto rounded-none gap-0">
                <TabsTrigger
                  value="general"
                  className="px-4 py-2 text-sm rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#0069B9] data-[state=active]:text-[#0069B9] data-[state=active]:font-semibold text-gray-500"
                >
                  {t("addContact.generalInfo")}
                </TabsTrigger>
                <TabsTrigger
                  value="documents"
                  className="px-4 py-2 text-sm rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#0069B9] data-[state=active]:text-[#0069B9] data-[state=active]:font-semibold text-gray-500"
                >
                  {t("addContact.documents")}
                </TabsTrigger>
              </TabsList>
              <button
                type="button"
                onClick={() => setIsMoCModalOpen(true)}
                className="inline-flex items-center gap-1 text-sm text-[#0069B9] hover:underline py-2"
              >
                <Search className="h-3.5 w-3.5" /> {t("addContact.mocBusiness")}
              </button>
            </div>

            <TabsContent value="general" className="mt-0">
              <div className="[&>div]:py-2">
                  {/* Company Name — Khmer | English */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.companyName")} <span className="text-red-500">•</span></label>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField control={form.control} name="companyNameKh" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.enterKhmer")} className={cn("font-khmer", hlClass("companyNameKh"))} {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="companyNameEn" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.enterEnglish")} {...field} className={hlClass("companyNameEn")} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Display Name */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.displayName")} <span className="text-red-500">•</span></label>
                    <div>
                      <FormField control={form.control} name="displayName" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder="" {...field} className={hlClass("displayName")} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Type of Supplier */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.typeOfSupplier")} <span className="text-red-500">•</span></label>
                    <div>
                      <FormField control={form.control} name="typeOfSupplier" render={({ field }) => (
                        <FormItem><Select onValueChange={(v) => { field.onChange(v); if (v === "non_taxable") form.setValue("taxId", "") }} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder={t("addContact.selectType")} /></SelectTrigger></FormControl>
                          <SelectContent>{SUPPLIER_TYPES.map((t) => (<SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>))}</SelectContent>
                        </Select><FormMessage /></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Tax ID — V1 captures via MoC Business Info, no separate field */}

                  {/* Representative — Khmer | English */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.representative")}</label>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField control={form.control} name="representative.nameKh" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.khmerName")} className="font-khmer" {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="representative.nameEn" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.englishName")} {...field} className={hlClass("representative.nameEn")} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* TEL */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.tel")}</label>
                    <div className="flex gap-2">
                      <FormField control={form.control} name="tel.code" render={({ field }) => (
                        <FormItem className="w-24">
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                              {COUNTRY_CODES.map((c) => (
                                <SelectItem key={c.value} value={c.value} className="text-sm">
                                  <span className="font-medium">{c.value}</span>
                                  <span className="ml-3 text-gray-500">{c.country}</span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="tel.number" render={({ field }) => (
                        <FormItem className="w-[200px]"><FormControl><Input placeholder="12 888 9999" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Address (stacked rows under one label) */}
                  <div className="grid grid-cols-[125px_525px] items-start gap-x-4">
                    <label className="text-sm font-semibold text-gray-800 pt-1">{t("addContact.address")} <span className="text-red-500">•</span></label>
                    <div className="space-y-1">
                      <FormField control={form.control} name="address.line1" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.address1")} {...field} className={hlClass("address.line1")} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="address.line2" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.address2")} {...field} /></FormControl></FormItem>
                      )} />
                      <div className="grid grid-cols-2 gap-3">
                        <FormField control={form.control} name="address.city" render={({ field }) => (
                          <FormItem><FormControl><Input placeholder={t("addContact.cityState")} {...field} /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name="address.country" render={({ field }) => (
                          <FormItem>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl><SelectTrigger><SelectValue placeholder={t("addContact.country")} /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Cambodia">Cambodia</SelectItem>
                                <SelectItem value="Vietnam">Vietnam</SelectItem>
                                <SelectItem value="Laos">Laos</SelectItem>
                                <SelectItem value="Thailand">Thailand</SelectItem>
                                <SelectItem value="Singapore">Singapore</SelectItem>
                                <SelectItem value="Korea">Korea</SelectItem>
                                <SelectItem value="Japan">Japan</SelectItem>
                                <SelectItem value="China">China</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                      </div>
                    </div>
                  </div>

                  {/* Category — 3 per row (V1) */}
                  {useContactCategories && (
                    <div className="grid grid-cols-[125px_525px] items-start gap-x-4">
                      <label className="text-sm font-semibold text-gray-800 pt-1">{t("addContact.category")}</label>
                      <div className="grid grid-cols-3 gap-y-2 gap-x-4 max-w-md">
                        {categories.map((cat) => (
                          <div key={cat.id} className="flex items-center space-x-2">
                            <Checkbox id={`cat-${cat.id}`} checked={selectedCategories.includes(cat.id)} onCheckedChange={() => toggleCategory(cat.id)} />
                            <label htmlFor={`cat-${cat.id}`} className="text-sm cursor-pointer">{cat.name}</label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Account Info */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.accountInfo")}</label>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField control={form.control} name="accountId" render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <BankCombobox value={field.value ?? ""} onChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="accountNo" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.enterAccountNo")} {...field} /></FormControl></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Currency */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.currency")} <span className="text-red-500">•</span></label>
                    <div>
                      <FormField control={form.control} name="currency" render={({ field }) => (
                        <FormItem>
                          <RadioGroup value={field.value} onValueChange={field.onChange} className="flex items-center gap-6">
                            <Label htmlFor="add-currency-khr" className="flex items-center gap-2 cursor-pointer text-sm font-normal">
                              <RadioGroupItem value="KHR" id="add-currency-khr" />
                              KHR
                            </Label>
                            <Label htmlFor="add-currency-usd" className="flex items-center gap-2 cursor-pointer text-sm font-normal">
                              <RadioGroupItem value="USD" id="add-currency-usd" />
                              USD
                            </Label>
                          </RadioGroup>
                        </FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Memo — single-line input (V1) */}
                  <div className="grid grid-cols-[125px_525px] items-center gap-x-4">
                    <label className="text-sm font-semibold text-gray-800">{t("addContact.memo")}</label>
                    <div>
                      <FormField control={form.control} name="memo" render={({ field }) => (
                        <FormItem><FormControl><Input placeholder={t("addContact.memo")} {...field} /></FormControl></FormItem>
                      )} />
                    </div>
                  </div>

                  {/* Employee Info — full width (V1: spans full content) */}
                  <div className="grid grid-cols-[125px_1fr] items-start gap-x-4">
                    <label className="text-sm font-semibold text-gray-800 pt-2">{t("addContact.employeeInfo")}</label>
                    <div>
                      <EmployeeInfoTable employees={employees} onChange={setEmployees} />
                    </div>
                  </div>
                </div>
            </TabsContent>

            <TabsContent value="documents" className="mt-0">
              <DocumentsTab key={docsResetKey} mode="add" />
            </TabsContent>
          </Tabs>
        </form>
      </Form>

      {/* Sticky Footer — centered to match V1 (Cancel + Save only) */}
      <div className="fixed bottom-0 right-0 bg-white border-t border-gray-200 px-6 py-3 flex justify-center gap-3 z-50" style={{ width: "calc(100% - 220px)" }}>
        <Button
          variant="outline"
          size="sm"
          className="h-[30px] px-8"
          onClick={() => router.push(isEditMode && editFromId ? `/contacts/${editFromId}` : ROUTES.CONTACTS)}
        >
          {t("addContact.cancel")}
        </Button>
        <Button
          size="sm"
          className="h-[30px] px-10 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
          onClick={form.handleSubmit(onSubmit)}
        >
          {isEditMode ? t("addContact.update") : t("addContact.save")}
        </Button>
      </div>

      {/* MoC Search → View flow */}
      <SearchEntityModal
        isOpen={isMoCModalOpen}
        onClose={() => setIsMoCModalOpen(false)}
        onConfirm={handleMoCConfirm}
      />
      {mocViewCompany && (
        <ViewLocalCompanyModal
          open={!!mocViewCompany}
          onOpenChange={(open) => { if (!open) setMocViewCompany(null) }}
          company={mocViewCompany}
          onApply={handleMoCApply}
        />
      )}
    </div>
  )
}

