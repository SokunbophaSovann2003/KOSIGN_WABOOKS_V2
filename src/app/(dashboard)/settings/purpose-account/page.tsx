"use client"

import { useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"

import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ChevronUp, ChevronDown, Minus, Pencil, Trash2, Plus, Info } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { useTranslation } from "@/hooks/useTranslation"
import { usePurposeStore, usePurposesByDirection, type PurposeDirection, type PurposeItem } from "@/stores/purposeAccountStore"

function Section({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(defaultOpen ?? true)
  return (
    <div className="border-b border-gray-200">
      <button
        type="button"
        aria-label={isOpen ? t("settings.purpose.collapse") : t("settings.purpose.expand")}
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
      {isOpen && <div className="pb-4">{children}</div>}
    </div>
  )
}

function PurposeTable({ direction }: { direction: PurposeDirection }) {
  const { t } = useTranslation()
  const items = usePurposesByDirection(direction)
  const removeItem = usePurposeStore((s) => s.removeItem)
  const toggleActive = usePurposeStore((s) => s.toggleActive)
  const moveItem = usePurposeStore((s) => s.moveItem)
  const setItems = usePurposeStore((s) => s.setItems)

  const [isAddOpen, setIsAddOpen] = useState(false)
  const [draft, setDraft] = useState<PurposeItem[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [newRow, setNewRow] = useState({ name: "", description: "" })

  function openDialog() {
    setDraft(items.map((i) => ({ ...i })))
    setNewRow({ name: "", description: "" })
    setEditingId(null)
    setIsAddOpen(true)
  }

  function updateDraft(id: string, patch: Partial<PurposeItem>) {
    setDraft((d) => d.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  function removeDraft(id: string) {
    setDraft((d) => d.filter((r) => r.id !== id))
    if (editingId === id) setEditingId(null)
  }

  function addNewRow() {
    if (!newRow.name.trim()) {
      toast.error(t("settings.purpose.toasts.nameRequired"))
      return
    }
    const id = `${direction[0]}${Date.now()}`
    setDraft((d) => [...d, { id, name: newRow.name.trim(), description: newRow.description.trim(), active: true, direction }])
    setNewRow({ name: "", description: "" })
  }

  function handleSave() {
    setItems(direction, draft)
    setIsAddOpen(false)
    toast.success(t("settings.purpose.toasts.added"))
  }

  function handleRemove(id: string) {
    removeItem(id)
    toast.success(t("settings.purpose.toasts.removed"))
  }

  return (
    <div>
      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-100 hover:bg-gray-100">
              <TableHead className="w-[30%]">{t("settings.purpose.columns.purposeAccount")}</TableHead>
              <TableHead>{t("settings.purpose.columns.description")}</TableHead>
              <TableHead className="w-14"></TableHead>
              <TableHead className="w-10"></TableHead>
              <TableHead className="w-10"></TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400">
                  <div className="flex items-center justify-center h-[350px]">
                    <div className="leading-relaxed">
                      {t("settings.purpose.empty.title")}
                      <br />
                      {t("settings.purpose.empty.before")} <span className="text-[#0069B9]">{t("settings.purpose.empty.action")}</span> {t("settings.purpose.empty.after")}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : items.map((item, i) => (
              <TableRow key={item.id}>
                <TableCell className="text-sm">{item.name}</TableCell>
                <TableCell className="text-sm text-gray-600">{item.description}</TableCell>
                <TableCell><Switch checked={item.active} onCheckedChange={() => toggleActive(item.id)} /></TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => moveItem(item.id, "down")} disabled={i === items.length - 1}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-[30px] w-7" onClick={() => moveItem(item.id, "up")} disabled={i === 0}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 rounded-full bg-gray-600 !text-white hover:bg-gray-700 hover:!text-white"
                    onClick={() => handleRemove(item.id)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex justify-end mt-3">
        <button
          type="button"
          className="text-sm !text-primary hover:underline"
          onClick={openDialog}
        >
          [{t("settings.purpose.addPurpose")}]
        </button>
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="w-[1000px] max-w-[1000px] h-[600px] flex flex-col">
          <DialogHeader>
            <DialogTitle>{t("settings.purpose.dialog.title")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500 -mt-2">{t("settings.purpose.dialog.selectPrompt")}</p>

          <div className="rounded-lg border flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 [&>div]:h-full [&>div]:overflow-y-auto">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow className="bg-gray-100 hover:bg-gray-100 [&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:bg-gray-100">
                  <TableHead className="w-[35%]">{t("settings.purpose.dialog.colPurpose")}</TableHead>
                  <TableHead>{t("settings.purpose.dialog.colDetails")}</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {draft.map((row) => {
                  const isEditing = editingId === row.id
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="text-sm">
                        {isEditing ? (
                          <Input
                            value={row.name}
                            onChange={(e) => updateDraft(row.id, { name: e.target.value })}
                            className="h-[30px]"
                            autoFocus
                          />
                        ) : (
                          row.name
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {isEditing ? (
                          <Input
                            value={row.description}
                            onChange={(e) => updateDraft(row.id, { description: e.target.value })}
                            className="h-[30px]"
                          />
                        ) : (
                          row.description
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3 justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-[30px] w-7 !text-[#0069B9]"
                            onClick={() => setEditingId(isEditing ? null : row.id)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-[30px] w-7 !text-red-500 hover:!text-red-600"
                            onClick={() => removeDraft(row.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            </div>
            <Table className="table-fixed border-t bg-white">
              <TableBody>
                <TableRow className="hover:bg-white">
                  <TableCell className="w-[35%]">
                    <Input
                      value={newRow.name}
                      onChange={(e) => setNewRow((r) => ({ ...r, name: e.target.value }))}
                      placeholder={t("settings.purpose.dialog.namePlaceholder")}
                      className="h-[30px]"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      value={newRow.description}
                      onChange={(e) => setNewRow((r) => ({ ...r, description: e.target.value }))}
                      placeholder={t("settings.purpose.dialog.descPlaceholder")}
                      className="h-[30px]"
                    />
                  </TableCell>
                  <TableCell className="w-24">
                    <div className="flex items-center gap-1 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-full bg-[#0069B9] !text-white hover:bg-[#0057A0] hover:!text-white"
                        onClick={addNewRow}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("settings.actions.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function PurposeAccountPage() {
  const { t } = useTranslation()
  return (
    <div>
      <PageHeader title={t("settings.purpose.title")} className="border-b border-gray-200 pb-4 mb-0" />
      <div>
        <Section title={t("settings.purpose.sectionSales")}>
          <PurposeTable direction="credit" />
        </Section>
        <Section title={t("settings.purpose.sectionExpense")}>
          <PurposeTable direction="debit" />
        </Section>
      </div>
    </div>
  )
}
