"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { useTranslation } from "@/hooks/useTranslation"
import { toast } from "sonner"
import { useNotificationStore, INITIAL_MOBILE_PREFS } from "@/stores/notificationStore"

interface NotificationSection {
  id: string
  titleKey: "invoice" | "bill" | "approval" | "banking" | "payroll"
  settings: { id: string; labelKey: string }[]
}

const SECTIONS: NotificationSection[] = [
  { id: "invoice", titleKey: "invoice", settings: [
    { id: "inv_new", labelKey: "newInvoice" },
    { id: "inv_payment", labelKey: "invoicePaid" },
    { id: "inv_overdue", labelKey: "invoiceOverdue" },
  ]},
  { id: "bill", titleKey: "bill", settings: [
    { id: "bill_new", labelKey: "newBill" },
    { id: "bill_due", labelKey: "billDue" },
    { id: "bill_overdue", labelKey: "billOverdue" },
  ]},
  { id: "approval", titleKey: "approval", settings: [
    { id: "appr_new", labelKey: "approvalRequest" },
    { id: "appr_approved", labelKey: "approvalApproved" },
    { id: "appr_rejected", labelKey: "approvalRejected" },
  ]},
  { id: "banking", titleKey: "banking", settings: [
    { id: "cash_large", labelKey: "largeTransaction" },
    { id: "cash_low", labelKey: "lowBalance" },
  ]},
  { id: "payroll", titleKey: "payroll", settings: [
    { id: "pay_processed", labelKey: "payrollProcessed" },
    { id: "pay_slip", labelKey: "payslipSent" },
  ]},
]

export default function MobileNotificationPage() {
  const { t } = useTranslation()
  const storedPrefs = useNotificationStore((s) => s.mobilePrefs)
  const saveMobilePrefs = useNotificationStore((s) => s.saveMobilePrefs)
  const [enabled, setEnabled] = useState<Record<string, boolean>>(INITIAL_MOBILE_PREFS)

  useEffect(() => {
    setEnabled({ ...INITIAL_MOBILE_PREFS, ...storedPrefs })
  }, [storedPrefs])

  function toggle(id: string) {
    setEnabled(prev => ({ ...prev, [id]: !prev[id] }))
  }

  function handleSave() {
    saveMobilePrefs(enabled)
    toast.success(t("settings.mobileNotif.toasts.saved"))
  }

  return (
    <div>
      <PageHeader title={t("settings.mobileNotif.title")} description={t("settings.mobileNotif.subtitle")} />
      <div className="space-y-4 max-w-2xl">
        {SECTIONS.map(section => (
          <Card key={section.id}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">{t(`settings.mobileNotif.sections.${section.titleKey}` as Parameters<typeof t>[0])}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {section.settings.map(setting => (
                <div key={setting.id} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{t(`settings.mobileNotif.items.${setting.labelKey}` as Parameters<typeof t>[0])}</span>
                  <Switch checked={enabled[setting.id] ?? false} onCheckedChange={() => toggle(setting.id)} />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
        <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>{t("settings.mobileNotif.saveButton")}</Button>
      </div>
    </div>
  )
}
