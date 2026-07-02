"use client"

import { useEffect, useState, useRef } from "react"
import Image from "next/image"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Pencil, Check, Info, Trash2, Plus, FileText, Download, ImagePlus } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import { type SystemUser } from "@/lib/mockData/users.mock"
import { useUsersStore } from "@/stores/usersStore"
import { useCompanyProfileStore, type CompanyForm, type CompanyDoc } from "@/stores/companyProfileStore"
import { COUNTRY_CODES } from "@/constants/countryCodes"

const COUNTRIES = ["Cambodia", "Thailand", "Vietnam", "Laos", "Singapore", "Malaysia", "United States", "United Kingdom"]

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

export default function CompanySettingsPage() {
  const { t } = useTranslation()
  const hasHydrated = useCompanyProfileStore((s) => s._hasHydrated)
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
    if (useCompanyProfileStore.persist.hasHydrated()) {
      useCompanyProfileStore.getState().setHasHydrated(true)
    }
  }, [])
  const form = useCompanyProfileStore((s) => s.form)
  const setForm = useCompanyProfileStore((s) => s.setForm)
  const logoUrl = useCompanyProfileStore((s) => s.logoUrl)
  const setLogoUrl = useCompanyProfileStore((s) => s.setLogoUrl)
  const sealUrl = useCompanyProfileStore((s) => s.sealUrl)
  const setSealUrl = useCompanyProfileStore((s) => s.setSealUrl)
  const qrUrl = useCompanyProfileStore((s) => s.qrUrl)
  const setQrUrl = useCompanyProfileStore((s) => s.setQrUrl)
  const businessLicense = useCompanyProfileStore((s) => s.businessLicense)
  const setBusinessLicense = useCompanyProfileStore((s) => s.setBusinessLicense)
  const documents = useCompanyProfileStore((s) => s.documents)
  const setDocuments = useCompanyProfileStore((s) => s.setDocuments)
  const currentPlan = useCompanyProfileStore((s) => s.currentPlan)
  const setCurrentPlan = useCompanyProfileStore((s) => s.setCurrentPlan)
  const paymentInfo = useCompanyProfileStore((s) => s.paymentInfo)
  const setPaymentInfo = useCompanyProfileStore((s) => s.setPaymentInfo)

  const [draft, setDraft] = useState<CompanyForm>(form)
  const [isEditing, setIsEditing] = useState(false)
  const businessLicenseInputRef = useRef<HTMLInputElement>(null)
  const otherDocsInputRef = useRef<HTMLInputElement>(null)
  const [showPlanDialog, setShowPlanDialog] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(currentPlan)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [paymentDraft, setPaymentDraft] = useState(paymentInfo)
  const BANKS = ["ACLEDA", "ABA", "Canadia", "Wing", "Sathapana", "Prince Bank", "Chip Mong", "Kookmin"]
  const storeUsers = useUsersStore((s) => s.users)
  const setRole = useUsersStore((s) => s.setRole)
  const [showAdminDialog, setShowAdminDialog] = useState(false)
  const [adminSearch, setAdminSearch] = useState("")

  const admins: SystemUser[] = storeUsers.filter(u => u.role === "Administrator")
  const searchQuery = adminSearch.trim().toLowerCase()
  const candidateUsers: SystemUser[] = searchQuery
    ? storeUsers.filter(u => u.role !== "Administrator" && (
        u.name.toLowerCase().includes(searchQuery) ||
        u.email.toLowerCase().includes(searchQuery) ||
        u.id.toLowerCase().includes(searchQuery)
      ))
    : []
  const logoInputRef = useRef<HTMLInputElement>(null)
  const sealInputRef = useRef<HTMLInputElement>(null)
  const qrInputRef = useRef<HTMLInputElement>(null)

  const PLANS = [
    { id: "starter", name: t("settings.company.billing.starter"), price: "$19", desc: t("settings.company.billing.starterDesc") },
    { id: "professional", name: t("settings.company.billing.professional"), price: "$49", desc: t("settings.company.billing.professionalDesc") },
    { id: "enterprise", name: t("settings.company.billing.enterprise"), price: "$99", desc: t("settings.company.billing.enterpriseDesc") },
  ]

  const updateDraft = <K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) =>
    setDraft(prev => ({ ...prev, [key]: value }))

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string | null) => void,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("settings.company.toasts.imageTooLarge"))
      return
    }
    if (!["image/png", "image/jpeg", "image/gif"].includes(file.type)) {
      toast.error(t("settings.company.toasts.onlyImageTypes"))
      return
    }
    const dataUrl = await fileToDataUrl(file)
    setter(dataUrl)
    toast.success(t("settings.company.toasts.uploaded"))
  }

  const startEdit = () => { setDraft(form); setIsEditing(true) }
  const cancelEdit = () => { setDraft(form); setIsEditing(false) }
  const handleSave = () => {
    const required: Array<[keyof CompanyForm, string]> = [
      ["nameKh", t("settings.company.fields.khmerName")], ["nameEn", t("settings.company.fields.englishName")], ["vatTin", t("settings.company.fields.vatTin")],
      ["representative", t("settings.company.fields.representative")], ["telNumber", t("settings.company.fields.tel")],
      ["emailUser", t("settings.company.fields.email")], ["emailDomain", t("settings.company.fields.email")], ["addressLine1", t("settings.company.fields.address")],
    ]
    for (const [key, label] of required) {
      if (!String(draft[key]).trim()) { toast.error(t("settings.company.toasts.fieldRequired", { field: label })); return }
    }
    setForm(draft)
    setIsEditing(false)
    toast.success(t("settings.company.toasts.saved"))
  }

  const handleChangePlan = () => {
    setSelectedPlan(currentPlan)
    setShowPlanDialog(true)
  }

  const confirmPlanChange = () => {
    setCurrentPlan(selectedPlan)
    setShowPlanDialog(false)
    const plan = PLANS.find(p => p.id === selectedPlan)
    toast.success(`${t("settings.company.toasts.planChanged")}: ${plan?.name ?? selectedPlan}`)
  }

  const activePlan = PLANS.find(p => p.id === currentPlan) ?? PLANS[1]

  if (!mounted || !hasHydrated) {
    return (
      <div>
        <PageHeader
          title={t("settings.company.title")}
          className="border-b border-gray-200 pb-4 mb-4"
        />
        <div className="mt-4 space-y-4">
          <div className="h-10 w-64 bg-gray-100 rounded animate-pulse" />
          <div className="h-72 bg-gray-100 rounded-lg animate-pulse" />
          <div className="h-40 bg-gray-100 rounded-lg animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t("settings.company.title")}
        className="border-b border-gray-200 pb-4 mb-4"
      />

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">{t("settings.company.tabs.profile")}</TabsTrigger>
          <TabsTrigger value="billing">{t("settings.company.tabs.billing")}</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <div>
            <div className="flex flex-row items-center justify-between pb-4">
              <div className="text-base font-semibold flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center"><Info className="h-3.5 w-3.5" /></span>
                {t("settings.company.basicInformation")}
              </div>
              {isEditing ? (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={cancelEdit}>{t("common.cancel")}</Button>
                  <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={startEdit} className="text-[#0069B9]">
                  <Pencil className="h-3.5 w-3.5 mr-1" /> {t("common.edit")}
                </Button>
              )}
            </div>
            <div className="pl-8">
              <ProfileRow label={t("settings.company.fields.khmerName")} required editing={isEditing} value={form.nameKh}>
                <Input value={draft.nameKh} onChange={e => updateDraft("nameKh", e.target.value)} className="font-khmer" />
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.englishName")} required editing={isEditing} value={form.nameEn}>
                <Input value={draft.nameEn} onChange={e => updateDraft("nameEn", e.target.value)} />
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.vatTin")} required editing={isEditing} value={form.vatTin}>
                <Input value={draft.vatTin} onChange={e => updateDraft("vatTin", e.target.value)} />
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.representative")} required editing={isEditing} value={form.representative}>
                <Input value={draft.representative} onChange={e => updateDraft("representative", e.target.value)} />
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.tel")} required editing={isEditing} value={`${form.telCode} ${form.telNumber}`}>
                <div className="flex gap-2">
                  <Select value={draft.telCode} onValueChange={v => updateDraft("telCode", v)}>
                    <SelectTrigger className="w-20"><span className="font-medium">{draft.telCode}</span></SelectTrigger>
                    <SelectContent>{COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-sm">
                        <span className="font-medium">{c.value}</span>
                        <span className="ml-3 text-gray-500">{c.country}</span>
                      </SelectItem>
                    ))}</SelectContent>
                  </Select>
                  <Input value={draft.telNumber} onChange={e => updateDraft("telNumber", e.target.value)} className="flex-1" />
                </div>
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.fax")} editing={isEditing} value={form.faxNumber ? `${form.faxCode} ${form.faxNumber}` : "—"}>
                <div className="flex gap-2">
                  <Select value={draft.faxCode} onValueChange={v => updateDraft("faxCode", v)}>
                    <SelectTrigger className="w-20"><span className="font-medium">{draft.faxCode}</span></SelectTrigger>
                    <SelectContent>{COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-sm">
                        <span className="font-medium">{c.value}</span>
                        <span className="ml-3 text-gray-500">{c.country}</span>
                      </SelectItem>
                    ))}</SelectContent>
                  </Select>
                  <Input value={draft.faxNumber} onChange={e => updateDraft("faxNumber", e.target.value)} className="flex-1" />
                </div>
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.representativeEmail")} required editing={isEditing} value={`${form.emailUser}@${form.emailDomain}`}>
                <div className="flex items-center gap-2">
                  <Input value={draft.emailUser} onChange={e => updateDraft("emailUser", e.target.value)} className="flex-1" />
                  <span className="text-gray-400">@</span>
                  <Input value={draft.emailDomain} onChange={e => updateDraft("emailDomain", e.target.value)} className="flex-1" />
                </div>
              </ProfileRow>
              <ProfileRow label={t("settings.company.fields.address")} required editing={isEditing} value={[form.addressLine1, form.addressLine2, form.city, form.country].filter(Boolean).join(", ")}>
                <div className="space-y-2">
                  <Input value={draft.addressLine1} onChange={e => updateDraft("addressLine1", e.target.value)} />
                  <Input value={draft.addressLine2} onChange={e => updateDraft("addressLine2", e.target.value)} placeholder={t("settings.company.fields.address2Optional")} />
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={draft.city} onChange={e => updateDraft("city", e.target.value)} placeholder={t("settings.company.fields.city")} />
                    <Select value={draft.country} onValueChange={v => updateDraft("country", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </ProfileRow>

              <ImageRow
                label={t("settings.company.fields.logo")}
                hint={t("settings.company.fields.logoHint")}
                url={logoUrl}
                editing={isEditing}
                onPick={() => logoInputRef.current?.click()}
                onClear={() => setLogoUrl(null)}
                placeholderLabel={t("settings.company.fields.addLogo")}
                boxClass="w-[202px] h-[102px]"
              />
              <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={e => handleImageUpload(e, setLogoUrl)} />

              <ImageRow
                label={t("settings.company.fields.companySeal")}
                hint={t("settings.company.fields.companySealHint")}
                url={sealUrl}
                editing={isEditing}
                onPick={() => sealInputRef.current?.click()}
                onClear={() => setSealUrl(null)}
                placeholderLabel={t("settings.company.fields.addCompanySeal")}
                boxClass="w-[202px] h-[152px]"
              />
              <input ref={sealInputRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={e => handleImageUpload(e, setSealUrl)} />

              <ImageRow
                label={t("settings.company.fields.invoiceQrCode")}
                hint={<>{t("settings.company.fields.qrHintSize")}<br /><span className="text-gray-400">{t("settings.company.fields.qrHintRecommend")}</span></>}
                url={qrUrl}
                editing={isEditing}
                onPick={() => qrInputRef.current?.click()}
                onClear={() => setQrUrl(null)}
                placeholderLabel={t("settings.company.fields.addQrCode")}
                boxClass="w-[202px] h-[152px]"
                last
              />
              <input ref={qrInputRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={e => handleImageUpload(e, setQrUrl)} />
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex flex-row items-center justify-between pb-4">
              <div className="text-base font-semibold flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center"><Info className="h-3.5 w-3.5" /></span>
                {t("settings.company.administrator")}
              </div>
              <Button variant="outline" size="sm" className="text-[#0069B9]" onClick={() => setShowAdminDialog(true)}>
                <Pencil className="h-3.5 w-3.5 mr-1" /> {t("settings.company.manage")}
              </Button>
            </div>
            <div className="pl-8">
              <div className="flex gap-4 overflow-x-auto pb-2">
                {admins.map(a => (
                  <div key={a.id} className="flex flex-col items-center gap-1.5 min-w-[72px]">
                    <div className="h-14 w-14 rounded-lg bg-gray-100 overflow-hidden flex items-center justify-center">
                      {a.avatar ? (
                        <Image src={a.avatar} alt={a.name} width={56} height={56} className="object-cover h-full w-full" unoptimized />
                      ) : (
                        <span className="text-gray-300 text-2xl">👤</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-700 text-center truncate max-w-[72px]">{a.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="pb-4">
              <div className="text-base font-semibold flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center"><Info className="h-3.5 w-3.5" /></span>
                {t("settings.company.documents")}
              </div>
            </div>
            <div className="pl-8">
              <div className="grid grid-cols-[repeat(auto-fill,150px)] gap-2.5">
                {businessLicense ? (
                  <DocCard caption={t("settings.company.businessLicense")} onRemove={() => setBusinessLicense(null)} />
                ) : (
                  <AddCard
                    label={t("settings.company.addBusinessLicense")}
                    subtitle={t("settings.company.businessLicense")}
                    onClick={() => businessLicenseInputRef.current?.click()}
                  />
                )}
                {documents.map(d => (
                  <DocCard
                    key={d.id}
                    caption={d.name}
                    onRemove={() => setDocuments(prev => prev.filter(x => x.id !== d.id))}
                    onCaptionChange={(next) => setDocuments(prev => prev.map(x => x.id === d.id ? { ...x, name: next } : x))}
                  />
                ))}
                <AddCard
                  label={t("settings.company.addOtherDocuments")}
                  subtitle={t("settings.company.newDocument")}
                  onClick={() => otherDocsInputRef.current?.click()}
                />
              </div>
              <input
                ref={businessLicenseInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,application/pdf"
                className="hidden"
                onChange={async e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  if (file.size > 5 * 1024 * 1024) { toast.error(t("settings.company.toasts.fileTooLarge5mb")); return }
                  const dataUrl = await fileToDataUrl(file)
                  setBusinessLicense(dataUrl)
                  toast.success(t("settings.company.toasts.businessLicenseUploaded"))
                  e.target.value = ""
                }}
              />
              <input
                ref={otherDocsInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,application/pdf"
                multiple
                className="hidden"
                onChange={async e => {
                  const files = Array.from(e.target.files ?? [])
                  if (!files.length) return
                  const tooLarge = files.find(f => f.size > 5 * 1024 * 1024)
                  if (tooLarge) { toast.error(t("settings.company.toasts.fileTooLargeNamed", { name: tooLarge.name })); return }
                  const additions: CompanyDoc[] = await Promise.all(files.map(async f => ({
                    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    name: f.name.replace(/\.[^.]+$/, "") || t("settings.company.untitled"),
                    url: await fileToDataUrl(f),
                  })))
                  setDocuments(prev => [...prev, ...additions])
                  toast.success(t("settings.company.toasts.documentsAdded", { count: files.length }))
                  e.target.value = ""
                }}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="mt-4">
          <div className="divide-y border-t border-b">
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">{t("settings.company.billing.subscriptionDate")}</div>
              <div className="text-sm text-gray-600">04-03-2022</div>
            </div>
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">{t("settings.company.billing.subscriber")}</div>
              <div className="text-sm text-gray-600">Tonle Basaak</div>
            </div>
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">{t("settings.company.billing.subscribedPlan")}</div>
              <div className="text-sm text-gray-600">{activePlan.name}</div>
            </div>
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">{t("settings.company.billing.paymentInformation")}</div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-600">
                  {paymentInfo.bank} {paymentInfo.accountNumber} ({paymentInfo.accountHolder})
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#0069B9] border-blue-200 hover:bg-blue-50"
                  onClick={() => { setPaymentDraft(paymentInfo); setShowPaymentDialog(true) }}
                >
                  {t("settings.company.billing.change")}
                </Button>
              </div>
            </div>
          </div>

          <Button variant="outline" className="mt-6" onClick={handleChangePlan}>
            {t("settings.company.billing.changePlan")}
          </Button>
        </TabsContent>
      </Tabs>

      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-baseline gap-3">
              <DialogTitle className="text-[#0069B9]">{t("settings.company.payment.title")}</DialogTitle>
              <DialogDescription className="m-0">{t("settings.company.payment.description")}</DialogDescription>
            </div>
          </DialogHeader>

          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-[130px_1fr] items-center gap-3">
              <div className="text-sm font-semibold text-gray-800">{t("settings.company.payment.bank")}</div>
              <Select value={paymentDraft.bank} onValueChange={(v) => setPaymentDraft(d => ({ ...d, bank: v }))}>
                <SelectTrigger className="w-32 bg-white"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {BANKS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[130px_1fr] items-center gap-3">
              <div className="text-sm font-semibold text-gray-800">{t("settings.company.payment.accountNumber")}</div>
              <Input
                value={paymentDraft.accountNumber}
                onChange={(e) => setPaymentDraft(d => ({ ...d, accountNumber: e.target.value }))}
                className="bg-white"
              />
            </div>
            <div className="grid grid-cols-[130px_1fr] items-center gap-3">
              <div className="text-sm font-semibold text-gray-800">{t("settings.company.payment.accountHolder")}</div>
              <Input
                value={paymentDraft.accountHolder}
                onChange={(e) => setPaymentDraft(d => ({ ...d, accountHolder: e.target.value }))}
                className="bg-white"
              />
            </div>
          </div>

          <DialogFooter className="sm:justify-center">
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] px-8 !text-white hover:!text-white"
              onClick={() => {
                if (!paymentDraft.accountNumber.trim() || !paymentDraft.accountHolder.trim()) {
                  toast.error(t("settings.company.toasts.fillPaymentFields"))
                  return
                }
                setPaymentInfo(paymentDraft)
                setShowPaymentDialog(false)
                toast.success(t("settings.company.toasts.paymentUpdated"))
              }}
            >
              {t("settings.company.payment.ok")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAdminDialog} onOpenChange={setShowAdminDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("settings.company.admin.manageTitle")}</DialogTitle>
          </DialogHeader>
          <div>
            <p className="text-sm font-semibold text-gray-300 mb-3">
              {t("settings.company.admin.adminLabel")} <span className="font-semibold text-gray-800">{admins.length}</span>
            </p>
            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 pr-1">
              {admins.map(a => (
                <div key={a.id} className="flex items-center justify-between py-2">
                  <p className="text-sm text-gray-800">
                    {a.name} <span className="text-gray-500">({a.email})</span>
                  </p>
                  <Button
                    size="sm"
                    className="bg-red-500 hover:bg-red-600 h-[30px] !text-white hover:!text-white !text-[13px]"
                    onClick={() => {
                      setRole(a.id, "User")
                      toast.success(t("settings.company.toasts.adminRemoved", { name: a.name }))
                    }}
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <p className="text-sm font-semibold text-gray-300 mb-2">{t("settings.company.admin.addAdministrator")}</p>
              <div className="flex gap-2">
                <Input
                  value={adminSearch}
                  onChange={e => setAdminSearch(e.target.value)}
                  placeholder={t("settings.company.admin.searchPlaceholder")}
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#0069B9]"
                  onClick={() => {
                    if (!searchQuery) { toast.error(t("settings.company.toasts.enterNameOrId")); return }
                    if (candidateUsers.length === 0) { toast.error(t("settings.company.toasts.noMatchingUser")); return }
                    toast.info(t("settings.company.toasts.matchCount", { count: candidateUsers.length }))
                  }}
                >
                  {t("settings.company.admin.search")}
                </Button>
              </div>
              {searchQuery && (
                <div className="mt-2 border rounded-md divide-y max-h-48 overflow-y-auto">
                  {candidateUsers.length === 0 ? (
                    <p className="text-sm text-gray-400 p-3">{t("settings.company.admin.noMatchInUserManagement")}</p>
                  ) : (
                    candidateUsers.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        className="w-full flex items-center justify-between p-2 text-left hover:bg-gray-50"
                        onClick={() => {
                          setRole(u.id, "Administrator")
                          setAdminSearch("")
                          toast.success(t("settings.company.toasts.adminPromoted", { name: u.name }))
                        }}
                      >
                        <div>
                          <p className="text-sm text-gray-800">{u.name}</p>
                          <p className="text-xs text-gray-500">{u.email} · {u.role}</p>
                        </div>
                        <Plus className="h-4 w-4 text-[#0069B9]" />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showPlanDialog} onOpenChange={setShowPlanDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settings.company.billing.changePlan")}</DialogTitle>
            <DialogDescription>{t("settings.company.billing.choosePlan")}</DialogDescription>
          </DialogHeader>
          <RadioGroup value={selectedPlan} onValueChange={setSelectedPlan} className="space-y-2">
            {PLANS.map(p => (
              <label
                key={p.id}
                className={cn(
                  "flex items-start gap-3 p-3 rounded-lg border cursor-pointer",
                  selectedPlan === p.id ? "border-blue-400 bg-blue-50" : "border-gray-200 hover:border-gray-300"
                )}
              >
                <RadioGroupItem value={p.id} className="mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="text-sm font-bold">{p.price}<span className="text-xs font-normal text-gray-500">/mo</span></p>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{p.desc}</p>
                  {p.id === currentPlan && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-green-600 mt-1"><Check className="h-3 w-3" /> {t("settings.company.billing.current")}</span>
                  )}
                </div>
              </label>
            ))}
          </RadioGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPlanDialog(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={confirmPlanChange} disabled={selectedPlan === currentPlan}>
              {t("settings.actions.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ProfileRowProps {
  label: string
  required?: boolean
  editing: boolean
  value: string
  children: React.ReactNode
}

function ProfileRow({ label, required, editing, value, children }: ProfileRowProps) {
  return (
    <div className="grid grid-cols-[200px_1fr] items-start gap-4 py-1.5">
      <div className="text-sm text-[#8a929d] flex items-center gap-1">
        {label}
        {required && editing && <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" />}
      </div>
      <div className="text-sm text-gray-800 max-w-[478px]">
        {editing ? children : <span className="whitespace-pre-line font-medium">{value || "—"}</span>}
      </div>
    </div>
  )
}

interface ImageRowProps {
  label: string
  hint: React.ReactNode
  url: string | null
  editing: boolean
  onPick: () => void
  onClear: () => void
  placeholderLabel?: string
  boxClass: string
  last?: boolean
}

function DocCard({ caption, onRemove, onCaptionChange }: { caption: string; onRemove: () => void; onCaptionChange?: (next: string) => void }) {
  const { t } = useTranslation()
  const editable = !!onCaptionChange
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(caption)
  return (
    <div className="group w-full border border-gray-200 rounded-md bg-white overflow-hidden">
      <div className="aspect-square bg-gray-50 flex items-center justify-center relative">
        <FileText className="h-12 w-12 text-blue-400" strokeWidth={1.25} />
        <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            className="h-5 w-5 flex items-center justify-center hover:bg-blue-50 rounded group/dl"
            aria-label={t("settings.company.doc.download")}
          >
            <Download className="h-3.5 w-3.5 text-gray-500 group-hover/dl:text-blue-600" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="h-5 w-5 flex items-center justify-center hover:bg-red-50 rounded"
            aria-label={t("settings.company.doc.remove")}
          >
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </button>
        </div>
      </div>
      <div className="border-t border-gray-100 px-2 py-1.5 bg-white">
        {editable && editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              const next = draft.trim() || caption
              setDraft(next)
              onCaptionChange?.(next)
              setEditing(false)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur()
              if (e.key === "Escape") { setDraft(caption); setEditing(false) }
            }}
            className="w-full text-xs font-medium text-center text-gray-700 outline-none border border-[#0069B9] rounded px-1"
          />
        ) : (
          <div
            className={cn("flex items-center justify-center gap-1 group/caption", editable && "cursor-text")}
            onClick={() => editable && setEditing(true)}
          >
            <p
              className={cn("text-xs font-medium text-center truncate text-gray-700", editable && "group-hover/caption:text-[#0069B9]")}
              title={editable ? t("settings.company.doc.clickToRename") : caption}
            >
              {caption}
            </p>
            {editable && <Pencil className="h-3 w-3 text-[#0069B9] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />}
          </div>
        )}
      </div>
    </div>
  )
}

function AddCard({ label, subtitle, onClick }: { label: string; subtitle: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full border border-gray-200 rounded-md flex flex-col bg-white transition-colors cursor-pointer overflow-hidden hover:border-[#0069B9]"
    >
      <div className="aspect-square bg-white flex flex-col items-center justify-center text-center px-2">
        <ImagePlus className="h-7 w-7 text-[#0069B9] mb-2" strokeWidth={1.5} />
        <p className="text-sm font-medium text-[#0069B9] leading-tight">{label}</p>
      </div>
      <div className="border-t border-gray-100 px-2 py-1.5 bg-white">
        <p className="text-xs text-gray-400 text-center">{subtitle}</p>
      </div>
    </button>
  )
}

function ImageRow({ label, hint, url, editing, onPick, onClear, placeholderLabel, boxClass, last }: ImageRowProps) {
  const { t } = useTranslation()
  return (
    <div className="grid grid-cols-[200px_1fr] items-start gap-4 py-1.5">
      <div className="text-sm text-[#8a929d] pt-2">{label}</div>
      <div className="flex items-start gap-4">
        <div className={cn("rounded-lg border bg-gray-50 overflow-hidden flex items-center justify-center relative", !url && "hover:border-[#0069B9] hover:bg-blue-50 transition-colors cursor-pointer", boxClass)}>
          {url ? (
            <>
              <Image src={url} alt={label} fill sizes="240px" className="object-contain p-2" unoptimized />
              {editing && (
                <button
                  type="button"
                  onClick={onClear}
                  className="absolute bottom-1 right-1 h-6 w-6 rounded-full bg-white border border-red-200 text-red-500 flex items-center justify-center hover:bg-red-50"
                  aria-label={t("settings.company.removeImage", { label })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onPick}
              className="flex flex-col items-center justify-center gap-1.5 text-center px-2 !text-[#0069B9] text-[13px] font-normal h-full w-full cursor-pointer"
            >
              <ImagePlus className="h-7 w-7" strokeWidth={1.5} />
              {placeholderLabel ?? t("common.upload")}
            </button>
          )}
        </div>
        <div className="text-xs text-gray-400 pt-2">{hint}</div>
      </div>
    </div>
  )
}
