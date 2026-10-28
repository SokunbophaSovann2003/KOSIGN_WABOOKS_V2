"use client"

import { useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useTranslation } from "@/hooks/useTranslation"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { mockTaxAccountants, saveTaxAccountants, type TaxAccountant } from "@/lib/mockData/taxAccountants.mock"
import { toast } from "sonner"

export default function TaxAccountantPage() {
  const { t } = useTranslation()
  const [accountants, setAccountants] = useState<TaxAccountant[]>([...mockTaxAccountants])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<TaxAccountant | null>(null)
  const [form, setForm] = useState({ name: "", taxAccountantId: "", email: "", phone: "", status: "Active" as "Active" | "Inactive" })

  function openAdd() {
    setEditTarget(null)
    setForm({ name: "", taxAccountantId: "", email: "", phone: "", status: "Active" })
    setIsModalOpen(true)
  }

  function openEdit(ta: TaxAccountant) {
    setEditTarget(ta)
    setForm({ name: ta.name, taxAccountantId: ta.taxAccountantId, email: ta.email, phone: ta.phone, status: ta.status })
    setIsModalOpen(true)
  }

  function persist(next: TaxAccountant[]) {
    mockTaxAccountants.length = 0
    mockTaxAccountants.push(...next)
    saveTaxAccountants()
  }

  function handleSave() {
    if (!form.name.trim()) { toast.error(t("settings.taxAccountant.toasts.nameRequired")); return }
    let next: TaxAccountant[]
    if (editTarget) {
      next = accountants.map(a => a.id === editTarget.id ? { ...a, ...form } : a)
      toast.success(t("settings.taxAccountant.toasts.updated"))
    } else {
      next = [...accountants, { id: `ta${Date.now()}`, ...form }]
      toast.success(t("settings.taxAccountant.toasts.added"))
    }
    setAccountants(next)
    persist(next)
    setIsModalOpen(false)
  }

  return (
    <div>
      <PageHeader title={t("settings.taxAccountant.title")} description={t("settings.taxAccountant.subtitle")} />

      {accountants.length === 0 ? (
        <div className="bg-white rounded-lg border flex flex-col items-center justify-center py-20">
          <p className="text-gray-500 font-medium">{t("settings.taxAccountant.emptyTitle")}</p>
          <p className="text-sm text-gray-400 mt-1">{t("settings.taxAccountant.emptyDesc")}</p>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0] mt-4" onClick={openAdd}><Plus className="h-4 w-4 mr-1" /> {t("settings.taxAccountant.addButton")}</Button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border">
          <div className="flex items-center justify-end gap-2 mb-4">
            <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={openAdd}><Plus className="h-4 w-4 mr-1" /> {t("settings.taxAccountant.addButton")}</Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>{t("settings.taxAccountant.columns.name")}</TableHead>
                <TableHead>{t("settings.taxAccountant.columns.licenseNo")}</TableHead>
                <TableHead>{t("settings.taxAccountant.dialog.email")}</TableHead>
                <TableHead>{t("settings.taxAccountant.dialog.phone")}</TableHead>
                <TableHead>{t("settings.taxAccountant.columns.status")}</TableHead>
                <TableHead className="w-20">{t("settings.taxAccountant.columns.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accountants.map((ta, i) => (
                <TableRow key={ta.id}>
                  <TableCell className="text-sm text-gray-500">{i + 1}</TableCell>
                  <TableCell className="text-sm font-medium">{ta.name}</TableCell>
                  <TableCell className="text-sm font-mono text-[#0069B9]">{ta.taxAccountantId}</TableCell>
                  <TableCell className="text-sm text-gray-500">{ta.email}</TableCell>
                  <TableCell className="text-sm text-gray-500">{ta.phone}</TableCell>
                  <TableCell><Badge variant="outline" className={ta.status === "Active" ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-500"}>{ta.status === "Active" ? t("settings.taxAccountant.dialog.active") : t("settings.taxAccountant.dialog.inactive")}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => openEdit(ta)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-[30px] w-7 text-red-500" onClick={() => { const next = accountants.filter(a => a.id !== ta.id); setAccountants(next); persist(next); toast.success(t("settings.taxAccountant.toasts.deleted")) }}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editTarget ? t("settings.taxAccountant.dialog.editTitle") : t("settings.taxAccountant.dialog.addTitle")}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>{t("settings.taxAccountant.dialog.name")} *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1" /></div>
            <div><Label>{t("settings.taxAccountant.dialog.licenseNo")} *</Label><Input value={form.taxAccountantId} onChange={e => setForm(f => ({ ...f, taxAccountantId: e.target.value }))} className="mt-1" placeholder="TA-XXX" /></div>
            <div><Label>{t("settings.taxAccountant.dialog.email")}</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="mt-1" /></div>
            <div><Label>{t("settings.taxAccountant.dialog.phone")}</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1" placeholder="+855" /></div>
            <div><Label>{t("settings.taxAccountant.dialog.status")}</Label><RadioGroup value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as "Active" | "Inactive" }))} className="flex gap-4 mt-1"><div className="flex items-center gap-2"><RadioGroupItem value="Active" id="a" /><Label htmlFor="a">{t("settings.taxAccountant.dialog.active")}</Label></div><div className="flex items-center gap-2"><RadioGroupItem value="Inactive" id="i" /><Label htmlFor="i">{t("settings.taxAccountant.dialog.inactive")}</Label></div></RadioGroup></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>{t("settings.actions.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
