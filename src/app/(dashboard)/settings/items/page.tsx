"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { usePersistedState } from "@/hooks/usePersistedState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { SearchInput } from "@/components/shared/SearchInput"
import { UploadModal } from "@/components/ui/upload-modal"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useConfirmStore } from "@/stores/confirmStore"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Pencil, Trash2, Upload, Download } from "lucide-react"
import { mockItems, saveItems, type Item } from "@/lib/mockData/items.mock"
import { parseItemsFile, downloadItemsTemplate } from "@/lib/utils/parse-items-file"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/useTranslation"

function FieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] items-start gap-4">
      <div className="pt-2 text-sm font-medium text-gray-700">
        {label}{required && <span className="text-red-500 ml-1">•</span>}
      </div>
      <div>{children}</div>
    </div>
  )
}

export default function ItemsPage() {
  const { t } = useTranslation()
  const showConfirm = useConfirmStore((s) => s.show)
  const [items, setItemsRaw] = useState<Item[]>([])
  useEffect(() => {
    setItemsRaw([...mockItems])
  }, [])
  const setItems = useCallback((updater: React.SetStateAction<Item[]>) => {
    setItemsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Item[]) => Item[])(prev) : updater
      mockItems.length = 0
      mockItems.push(...next)
      saveItems()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_items_filter_search", "")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Item | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [form, setForm] = useState({ code: "", name: "", specification: "", uom: "", unitPrice: 0, currency: "KHR" as "USD" | "KHR", type: "Service" as "Service" | "Product", description: "", autoCode: false, taxation: "", purchaseCost: 0, salesPrice: 0, properStock: 0 })
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const TAXATIONS = ["VAT 10%", "VAT 0%(VAT0)", "Exclusive of VAT", "VAT State Charge 10%", "VAT 15%", "VAT 25%", "VAT 6%"]

  const handleUpload = useCallback(async (file: File) => {
    const result = await parseItemsFile(file)
    if (result.items.length === 0) {
      toast.error(`No valid rows found in ${file.name}`)
      throw new Error("No valid rows")
    }
    setItems(prev => [...prev, ...result.items])
    if (result.skipped > 0) {
      toast.success(`Imported ${result.items.length} item(s); skipped ${result.skipped}`)
    } else {
      toast.success(`Imported ${result.items.length} item(s)`)
    }
  }, [setItems])

  const filtered = useMemo(() => {
    let result = [...items]
    if (search) { const q = search.toLowerCase(); result = result.filter(i => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)) }
    return result
  }, [items, search])

  function openAdd() {
    setEditTarget(null)
    setForm({ code: "", name: "", specification: "", uom: "", unitPrice: 0, currency: "KHR", type: "Service", description: "", autoCode: false, taxation: "", purchaseCost: 0, salesPrice: 0, properStock: 0 })
    setIsModalOpen(true)
  }

  function openEdit(item: Item) {
    setEditTarget(item)
    setForm({
      code: item.code, name: item.name, specification: item.specification, uom: item.uom,
      unitPrice: item.unitPrice, currency: item.currency, type: item.type,
      description: item.description, autoCode: false,
      taxation: item.taxation ?? "",
      purchaseCost: item.purchaseCost ?? 0,
      salesPrice: item.salesPrice ?? item.unitPrice,
      properStock: item.properStock ?? 0,
    })
    setIsModalOpen(true)
  }

  function handleSave() {
    const codeFinal = form.autoCode && !form.code.trim() ? `AUTO-${Date.now()}` : form.code
    if (!codeFinal.trim()) { toast.error("Item Code is required."); return }
    if (!form.name.trim()) { toast.error(t("settings.items.toasts.nameRequired")); return }
    if (!form.taxation) { toast.error("Taxation is required."); return }
    const payload = { ...form, code: codeFinal, unitPrice: form.salesPrice || form.unitPrice }
    if (editTarget) {
      setItems(prev => prev.map(i => i.id === editTarget.id ? { ...i, ...payload } : i))
      toast.success(t("settings.items.toasts.updated"))
    } else {
      setItems(prev => [...prev, { id: `i${Date.now()}`, ...payload }])
      toast.success(t("settings.items.toasts.created"))
    }
    setIsModalOpen(false)
  }

  return (
    <div>
      <PageHeader title={t("settings.items.title")} description={t("settings.items.subtitle")} />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="text-sm text-gray-600 mr-2">Total: {items.length}</div>
          {selected.size === 1 && (
            <Button
              variant="outline"
              size="sm"
              className="text-[#0069B9] border-blue-200 hover:bg-blue-50"
              onClick={() => {
                const id = Array.from(selected)[0]
                const it = items.find(x => x.id === id)
                if (it) openEdit(it)
              }}
            >
              <Pencil className="h-4 w-4 mr-1" /> Edit
            </Button>
          )}
          {selected.size > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="text-red-600 border-red-200 hover:bg-red-50"
              onClick={async () => {
                const confirmed = await showConfirm("Would you like to delete the selected item(s)?")
                if (!confirmed) return
                setItems(prev => prev.filter(x => !selected.has(x.id)))
                toast.success(`${selected.size} item(s) deleted`)
                setSelected(new Set())
              }}
            >
              <Trash2 className="h-4 w-4 mr-1" /> Delete ({selected.size})
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("settings.items.search")} onSearch={setSearch} initialValue={search} className="w-56" />
          <Button variant="outline" size="sm" onClick={() => downloadItemsTemplate()}><Download className="h-4 w-4 mr-1" /> Template</Button>
          <Button variant="outline" size="sm" onClick={() => setShowUpload(true)}><Upload className="h-4 w-4 mr-1" /> {t("settings.actions.upload")}</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={openAdd}><Plus className="h-4 w-4 mr-1" /> {t("settings.items.addButton")}</Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={filtered.length > 0 && filtered.every(it => selected.has(it.id))}
                  onCheckedChange={(v) => {
                    if (v) setSelected(new Set(filtered.map(it => it.id)))
                    else setSelected(new Set())
                  }}
                />
              </TableHead>
              <TableHead>Item Code</TableHead>
              <TableHead>Item Name</TableHead>
              <TableHead>Specifications</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Taxation</TableHead>
              <TableHead>Currency</TableHead>
              <TableHead className="text-right">Purchase Cost</TableHead>
              <TableHead className="text-right">Sales Price</TableHead>
              <TableHead className="text-right">Proper Stock</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((item) => {
              const prefix = item.currency === "USD" ? "$" : "R"
              const fmt = (n?: number) => n == null ? "" : prefix + n.toLocaleString(undefined, { minimumFractionDigits: item.currency === "USD" ? 2 : 0, maximumFractionDigits: item.currency === "USD" ? 2 : 0 })
              return (
                <TableRow key={item.id}>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selected.has(item.id)}
                      onCheckedChange={(v) => {
                        setSelected(prev => {
                          const next = new Set(prev)
                          if (v) next.add(item.id); else next.delete(item.id)
                          return next
                        })
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-sm font-mono text-[#0069B9]">{item.code}</TableCell>
                  <TableCell className="text-sm font-medium">{item.name}</TableCell>
                  <TableCell className="text-sm text-gray-500">{item.specification}</TableCell>
                  <TableCell className="text-sm">{item.uom}</TableCell>
                  <TableCell className="text-sm text-gray-500">{item.taxation ?? ""}</TableCell>
                  <TableCell className="text-sm">{item.currency}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums">{fmt(item.purchaseCost)}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums font-medium">{fmt(item.salesPrice ?? item.unitPrice)}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums">{item.properStock ?? 0}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? t("settings.items.dialog.editTitle") : "New Item"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <FieldRow label="Item Code" required>
              <div className="flex items-center gap-3">
                <Input
                  value={form.code}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  disabled={form.autoCode}
                />
                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                  <Checkbox
                    checked={form.autoCode}
                    onCheckedChange={v => setForm(f => ({ ...f, autoCode: !!v, code: v ? "" : f.code }))}
                  />
                  Auto
                </label>
              </div>
            </FieldRow>

            <FieldRow label="Item Name" required>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </FieldRow>

            <FieldRow label="Specifications">
              <Input value={form.specification} onChange={e => setForm(f => ({ ...f, specification: e.target.value }))} />
            </FieldRow>

            <FieldRow label="Unit">
              <Input value={form.uom} onChange={e => setForm(f => ({ ...f, uom: e.target.value }))} />
            </FieldRow>

            <FieldRow label="Taxation" required>
              <Select value={form.taxation} onValueChange={(v) => setForm(f => ({ ...f, taxation: v }))}>
                <SelectTrigger><SelectValue placeholder="Please select" /></SelectTrigger>
                <SelectContent>
                  {TAXATIONS.map(tx => <SelectItem key={tx} value={tx}>{tx}</SelectItem>)}
                </SelectContent>
              </Select>
            </FieldRow>

            <FieldRow label="Currency" required>
              <RadioGroup value={form.currency} onValueChange={v => setForm(f => ({ ...f, currency: v as "USD" | "KHR" }))} className="flex gap-6">
                <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="usd" /><Label htmlFor="usd">USD</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="khr" /><Label htmlFor="khr">KHR</Label></div>
              </RadioGroup>
            </FieldRow>

            <FieldRow label="Purchase Cost">
              <Input
                type="number"
                value={form.purchaseCost || ""}
                onChange={e => setForm(f => ({ ...f, purchaseCost: Number(e.target.value) }))}
              />
            </FieldRow>

            <FieldRow label="Sales Price">
              <Input
                type="number"
                value={form.salesPrice || ""}
                onChange={e => setForm(f => ({ ...f, salesPrice: Number(e.target.value) }))}
              />
            </FieldRow>

            <FieldRow label="Proper Stock">
              <Input
                type="number"
                value={form.properStock || ""}
                onChange={e => setForm(f => ({ ...f, properStock: Number(e.target.value) }))}
              />
            </FieldRow>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>{t("settings.actions.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UploadModal
        open={showUpload}
        onOpenChange={setShowUpload}
        title={t("settings.items.uploadTitle")}
        acceptedTypes={[".xlsx", ".csv"]}
        onUpload={handleUpload}
      />

    </div>
  )
}
