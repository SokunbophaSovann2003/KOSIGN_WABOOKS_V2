"use client"

import { useEffect, useState, useRef } from "react"
import Image from "next/image"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Pencil, Check, Info, Trash2, Plus } from "lucide-react"
import { toast } from "sonner"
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
      toast.error("File too large (max 2MB)")
      return
    }
    if (!["image/png", "image/jpeg", "image/gif"].includes(file.type)) {
      toast.error("Only PNG, JPG, GIF allowed")
      return
    }
    const dataUrl = await fileToDataUrl(file)
    setter(dataUrl)
    toast.success("Uploaded")
  }

  const startEdit = () => { setDraft(form); setIsEditing(true) }
  const cancelEdit = () => { setDraft(form); setIsEditing(false) }
  const handleSave = () => {
    const required: Array<[keyof CompanyForm, string]> = [
      ["nameKh", "Khmer Name"], ["nameEn", "English Name"], ["vatTin", "VAT TIN"],
      ["representative", "Representative"], ["telNumber", "TEL"],
      ["emailUser", "E-mail"], ["emailDomain", "E-mail"], ["addressLine1", "Address"],
    ]
    for (const [key, label] of required) {
      if (!String(draft[key]).trim()) { toast.error(`${label} is required`); return }
    }
    setForm(draft)
    setIsEditing(false)
    toast.success("Company profile saved")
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
          description={t("settings.company.subtitle")}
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
        description={t("settings.company.subtitle")}
      />

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">{t("settings.company.tabs.profile")}</TabsTrigger>
          <TabsTrigger value="billing">{t("settings.company.tabs.billing")}</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center"><Info className="h-3.5 w-3.5" /></span>
                Basic Information
              </CardTitle>
              {isEditing ? (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={cancelEdit}>Cancel</Button>
                  <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={startEdit} className="text-[#0069B9]">
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <ProfileRow label="Khmer Name" required editing={isEditing} value={form.nameKh}>
                <Input value={draft.nameKh} onChange={e => updateDraft("nameKh", e.target.value)} className="font-khmer" />
              </ProfileRow>
              <ProfileRow label="English Name" required editing={isEditing} value={form.nameEn}>
                <Input value={draft.nameEn} onChange={e => updateDraft("nameEn", e.target.value)} />
              </ProfileRow>
              <ProfileRow label="VAT TIN" required editing={isEditing} value={form.vatTin}>
                <Input value={draft.vatTin} onChange={e => updateDraft("vatTin", e.target.value)} />
              </ProfileRow>
              <ProfileRow label="Representative" required editing={isEditing} value={form.representative}>
                <Input value={draft.representative} onChange={e => updateDraft("representative", e.target.value)} />
              </ProfileRow>
              <ProfileRow label="TEL" required editing={isEditing} value={`${form.telCode} ${form.telNumber}`}>
                <div className="flex gap-2">
                  <Select value={draft.telCode} onValueChange={v => updateDraft("telCode", v)}>
                    <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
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
              <ProfileRow label="FAX" editing={isEditing} value={form.faxNumber ? `${form.faxCode} ${form.faxNumber}` : "—"}>
                <div className="flex gap-2">
                  <Select value={draft.faxCode} onValueChange={v => updateDraft("faxCode", v)}>
                    <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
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
              <ProfileRow label="Representative E-mail" required editing={isEditing} value={`${form.emailUser}@${form.emailDomain}`}>
                <div className="flex items-center gap-2">
                  <Input value={draft.emailUser} onChange={e => updateDraft("emailUser", e.target.value)} className="flex-1" />
                  <span className="text-gray-400">@</span>
                  <Input value={draft.emailDomain} onChange={e => updateDraft("emailDomain", e.target.value)} className="flex-1" />
                </div>
              </ProfileRow>
              <ProfileRow label="Address" required editing={isEditing} value={[form.addressLine1, form.addressLine2, form.city, form.country].filter(Boolean).join(", ")}>
                <div className="space-y-2">
                  <Input value={draft.addressLine1} onChange={e => updateDraft("addressLine1", e.target.value)} />
                  <Input value={draft.addressLine2} onChange={e => updateDraft("addressLine2", e.target.value)} placeholder="Address 2 (Optional)" />
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={draft.city} onChange={e => updateDraft("city", e.target.value)} placeholder="City" />
                    <Select value={draft.country} onValueChange={v => updateDraft("country", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </ProfileRow>

              <ImageRow
                label="Logo"
                hint="200 x 100 px size, (JPG, PNG , GIF file)"
                url={logoUrl}
                editing={isEditing}
                onPick={() => logoInputRef.current?.click()}
                onClear={() => setLogoUrl(null)}
                boxClass="w-56 h-28"
              />
              <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={e => handleImageUpload(e, setLogoUrl)} />

              <ImageRow
                label="Company Seal"
                hint="300 x 300 px size, (JPG, PNG, GIF file)"
                url={sealUrl}
                editing={isEditing}
                onPick={() => sealInputRef.current?.click()}
                onClear={() => setSealUrl(null)}
                boxClass="w-56 h-40"
              />
              <input ref={sealInputRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={e => handleImageUpload(e, setSealUrl)} />

              <ImageRow
                label="Invoice QR Code"
                hint={<>300x440 px (JPG, PNG, GIF)<br /><span className="text-gray-400">Recommend QR Code to scan.</span></>}
                url={qrUrl}
                editing={isEditing}
                onPick={() => qrInputRef.current?.click()}
                onClear={() => setQrUrl(null)}
                placeholderLabel="Add QR Code"
                boxClass="w-40 h-48"
                last
              />
              <input ref={qrInputRef} type="file" accept="image/png,image/jpeg,image/gif" className="hidden" onChange={e => handleImageUpload(e, setQrUrl)} />
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center"><Info className="h-3.5 w-3.5" /></span>
                Administrator
              </CardTitle>
              <Button variant="outline" size="sm" className="text-[#0069B9]" onClick={() => setShowAdminDialog(true)}>
                <Pencil className="h-3.5 w-3.5 mr-1" /> Manage
              </Button>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center"><Info className="h-3.5 w-3.5" /></span>
                Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-4 bg-gray-50 rounded-md p-4">
                <DocumentTile
                  label="Business License"
                  thumbnail={businessLicense}
                  placeholder="Add Business License"
                  onAdd={() => businessLicenseInputRef.current?.click()}
                  onRemove={() => setBusinessLicense(null)}
                />
                {documents.map(d => (
                  <DocumentTile
                    key={d.id}
                    label={d.name}
                    thumbnail={d.url}
                    onRemove={() => setDocuments(prev => prev.filter(x => x.id !== d.id))}
                  />
                ))}
                <DocumentTile
                  label="New Document"
                  placeholder="Add Other Documents"
                  onAdd={() => otherDocsInputRef.current?.click()}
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
                  if (file.size > 5 * 1024 * 1024) { toast.error("File too large (max 5MB)"); return }
                  const dataUrl = await fileToDataUrl(file)
                  setBusinessLicense(dataUrl)
                  toast.success("Business License uploaded")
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
                  if (tooLarge) { toast.error(`${tooLarge.name} is too large (max 5MB)`); return }
                  const additions: CompanyDoc[] = await Promise.all(files.map(async f => ({
                    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    name: f.name.replace(/\.[^.]+$/, "") || "Untitled",
                    url: await fileToDataUrl(f),
                  })))
                  setDocuments(prev => [...prev, ...additions])
                  toast.success(`${files.length} document${files.length > 1 ? "s" : ""} added`)
                  e.target.value = ""
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="mt-4">
          <div className="divide-y border-t border-b">
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">Subscription Date</div>
              <div className="text-sm text-gray-600">04-03-2022</div>
            </div>
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">Subscriber</div>
              <div className="text-sm text-gray-600">Tonle Basaak</div>
            </div>
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">Subscribed Plan</div>
              <div className="text-sm text-gray-600">{activePlan.name}</div>
            </div>
            <div className="grid grid-cols-[200px_1fr] items-center py-4 px-2">
              <div className="text-sm text-gray-700">Payment Information</div>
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
                  Change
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
              <DialogTitle className="text-[#0069B9]">Change Payment Information</DialogTitle>
              <DialogDescription className="m-0">Please enter your payment information to continue</DialogDescription>
            </div>
          </DialogHeader>

          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-[130px_1fr] items-center gap-3">
              <div className="text-sm font-semibold text-gray-800">Bank</div>
              <Select value={paymentDraft.bank} onValueChange={(v) => setPaymentDraft(d => ({ ...d, bank: v }))}>
                <SelectTrigger className="w-32 bg-white"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {BANKS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[130px_1fr] items-center gap-3">
              <div className="text-sm font-semibold text-gray-800">Account Number</div>
              <Input
                value={paymentDraft.accountNumber}
                onChange={(e) => setPaymentDraft(d => ({ ...d, accountNumber: e.target.value }))}
                className="bg-white"
              />
            </div>
            <div className="grid grid-cols-[130px_1fr] items-center gap-3">
              <div className="text-sm font-semibold text-gray-800">Account Holder</div>
              <Input
                value={paymentDraft.accountHolder}
                onChange={(e) => setPaymentDraft(d => ({ ...d, accountHolder: e.target.value }))}
                className="bg-white"
              />
            </div>
          </div>

          <DialogFooter className="sm:justify-center">
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] px-8"
              onClick={() => {
                if (!paymentDraft.accountNumber.trim() || !paymentDraft.accountHolder.trim()) {
                  toast.error("Please fill all payment fields")
                  return
                }
                setPaymentInfo(paymentDraft)
                setShowPaymentDialog(false)
                toast.success("Payment information updated")
              }}
            >
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAdminDialog} onOpenChange={setShowAdminDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Administrator</DialogTitle>
          </DialogHeader>
          <div>
            <p className="text-sm text-gray-500 mb-3">
              Admin <span className="font-semibold text-gray-800">{admins.length}</span>
            </p>
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {admins.map(a => (
                <div key={a.id} className="flex items-center justify-between py-1">
                  <p className="text-sm text-gray-800">
                    {a.name} <span className="text-gray-500">({a.email})</span>
                  </p>
                  <Button
                    size="sm"
                    className="bg-red-500 hover:bg-red-600 h-[30px]"
                    onClick={() => {
                      setRole(a.id, "User")
                      toast.success(`${a.name} removed from Administrator`)
                    }}
                  >
                    Delete
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <p className="text-sm text-gray-500 mb-2">Add Administrator</p>
              <div className="flex gap-2">
                <Input
                  value={adminSearch}
                  onChange={e => setAdminSearch(e.target.value)}
                  placeholder="Enter a Name or ID."
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  className="text-[#0069B9] hover:text-[#0069B9]"
                  onClick={() => {
                    if (!searchQuery) { toast.error("Enter a name or ID"); return }
                    if (candidateUsers.length === 0) { toast.error("No matching user"); return }
                    toast.info(`${candidateUsers.length} match${candidateUsers.length > 1 ? "es" : ""}`)
                  }}
                >
                  Search
                </Button>
              </div>
              {searchQuery && (
                <div className="mt-2 border rounded-md divide-y max-h-48 overflow-y-auto">
                  {candidateUsers.length === 0 ? (
                    <p className="text-sm text-gray-400 p-3">No matching user in User Management</p>
                  ) : (
                    candidateUsers.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        className="w-full flex items-center justify-between p-2 text-left hover:bg-gray-50"
                        onClick={() => {
                          setRole(u.id, "Administrator")
                          setAdminSearch("")
                          toast.success(`${u.name} promoted to Administrator`)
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
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={confirmPlanChange} disabled={selectedPlan === currentPlan}>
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
    <div className="grid grid-cols-[200px_1fr] items-start gap-4 py-3 border-b last:border-b-0">
      <div className="text-sm text-gray-500 flex items-center gap-1 pt-2">
        {label}
        {required && <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" />}
      </div>
      <div className="text-sm text-gray-800">
        {editing ? children : <span className="whitespace-pre-line">{value || "—"}</span>}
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

interface DocumentTileProps {
  label: string
  thumbnail?: string | null
  placeholder?: string
  onAdd?: () => void
  onRemove?: () => void
}

function DocumentTile({ label, thumbnail, placeholder, onAdd, onRemove }: DocumentTileProps) {
  const hasContent = !!thumbnail
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="w-full aspect-square rounded-md border bg-white overflow-hidden flex items-center justify-center relative">
        {hasContent ? (
          <>
            <Image src={thumbnail!} alt={label} fill sizes="120px" className="object-cover" unoptimized />
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="absolute bottom-1 right-1 h-6 w-6 rounded-full bg-white border border-red-200 text-red-500 flex items-center justify-center hover:bg-red-50"
                aria-label={`Remove ${label}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            className="flex flex-col items-center justify-center gap-1 h-full w-full text-[#0069B9] text-xs"
          >
            <Plus className="h-5 w-5" />
            <span className="text-center px-1 leading-tight">{placeholder ?? "Add"}</span>
          </button>
        )}
      </div>
      <p className="text-xs text-gray-600 text-center truncate max-w-full">{label}</p>
    </div>
  )
}

function ImageRow({ label, hint, url, editing, onPick, onClear, placeholderLabel, boxClass, last }: ImageRowProps) {
  return (
    <div className={cn("grid grid-cols-[200px_1fr] items-start gap-4 py-4", !last && "border-b")}>
      <div className="text-sm text-gray-500 pt-2">{label}</div>
      <div className="flex items-start gap-4">
        <div className={cn("rounded-lg border bg-gray-50 overflow-hidden flex items-center justify-center relative", boxClass)}>
          {url ? (
            <>
              <Image src={url} alt={label} fill sizes="240px" className="object-contain p-2" unoptimized />
              {editing && (
                <button
                  type="button"
                  onClick={onClear}
                  className="absolute bottom-1 right-1 h-6 w-6 rounded-full bg-white border border-red-200 text-red-500 flex items-center justify-center hover:bg-red-50"
                  aria-label={`Remove ${label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={editing ? onPick : undefined}
              disabled={!editing}
              className="flex flex-col items-center justify-center text-gray-400 text-xs gap-1 h-full w-full disabled:cursor-default"
            >
              <Plus className="h-5 w-5" />
              {placeholderLabel ?? "Upload"}
            </button>
          )}
        </div>
        <div className="text-xs text-gray-400 pt-2">{hint}</div>
      </div>
    </div>
  )
}
