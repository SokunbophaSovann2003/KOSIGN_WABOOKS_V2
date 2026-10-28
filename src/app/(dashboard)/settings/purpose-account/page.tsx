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
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ChevronUp, ChevronDown, Minus, Info, Pencil, Trash2, Plus, Maximize2 } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/useTranslation"
import { usePurposeStore, usePurposesByDirection, type PurposeDirection, type PurposeItem } from "@/stores/purposeAccountStore"

function AccordionSection({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(defaultOpen ?? false)
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <button className="w-full flex items-center justify-between bg-gray-50 border rounded-lg px-4 py-3 text-left hover:bg-gray-100">
          <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
            <Info className="h-4 w-4 text-gray-400" />
            {title}
          </span>
          {isOpen ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="bg-white border border-t-0 rounded-b-lg px-6 py-5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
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
            {items.map((item, i) => (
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
                    className="h-[30px] w-7 rounded-full bg-gray-700 text-white hover:bg-gray-800 hover:text-white"
                    onClick={() => handleRemove(item.id)}
                  >
                    <Minus className="h-3.5 w-3.5" />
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
          className="text-sm text-[#0069B9] hover:underline"
          onClick={openDialog}
        >
          [{t("settings.purpose.addPurpose")}]
        </button>
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader className="flex-row items-center justify-between pr-8">
            <DialogTitle>{t("settings.purpose.dialog.title")}</DialogTitle>
            <button type="button" className="text-gray-400 hover:text-gray-600" aria-label="Expand">
              <Maximize2 className="h-4 w-4" />
            </button>
          </DialogHeader>
          <p className="text-sm text-gray-500 -mt-2">Please select a Purpose to use.</p>

          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-100 hover:bg-gray-100">
                  <TableHead className="w-[35%]">Purpose</TableHead>
                  <TableHead>Please input the details.</TableHead>
                  <TableHead className="w-20"></TableHead>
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
                        <div className="flex items-center gap-1 justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-[30px] w-7 text-[#0069B9]"
                            onClick={() => setEditingId(isEditing ? null : row.id)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-[30px] w-7 text-gray-500 hover:text-red-600"
                            onClick={() => removeDraft(row.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
                <TableRow>
                  <TableCell>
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
                  <TableCell>
                    <div className="flex items-center gap-1 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-[30px] w-7 rounded-full bg-[#0069B9] text-white hover:bg-[#0057A0] hover:text-white"
                        onClick={addNewRow}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-[30px] w-7 rounded-full border border-red-500 text-red-500 hover:bg-red-50"
                        onClick={() => setNewRow({ name: "", description: "" })}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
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
      <PageHeader title={t("settings.purpose.title")} description={t("settings.purpose.subtitle")} />
      <div className="space-y-3">
        <AccordionSection title="Please set Purpose/Account for Sales" defaultOpen={true}>
          <PurposeTable direction="credit" />
        </AccordionSection>
        <AccordionSection title="Please set Purpose/Account for Expense/Bill">
          <PurposeTable direction="debit" />
        </AccordionSection>
      </div>
    </div>
  )
}
