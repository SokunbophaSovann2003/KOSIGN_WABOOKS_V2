"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ArrowDownToLine, ArrowUpToLine, ChevronDown, ChevronUp, List } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"

export interface ViewSettingColumn {
  id: string
  label: string
  visible: boolean
}

export const DEFAULT_VIEW_COLUMNS: ViewSettingColumn[] = [
  { id: "companyName", label: "Company Name", visible: true },
  { id: "displayName", label: "Name", visible: true },
  { id: "taxId", label: "Tax ID", visible: true },
  { id: "representative", label: "Representative", visible: true },
  { id: "tel", label: "TEL", visible: true },
  { id: "picInfo", label: "PIC Info", visible: true },
  { id: "lastUpdate", label: "Last Update", visible: true },
  { id: "registerDate", label: "Register Date", visible: true },
  { id: "typeOfSupplier", label: "Type of Supplier", visible: true },
  { id: "email", label: "Email", visible: true },
]

const LS_KEY = "wabooks_contacts_view_setting"

export function loadViewSetting(): ViewSettingColumn[] {
  if (typeof window === "undefined") return DEFAULT_VIEW_COLUMNS
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return DEFAULT_VIEW_COLUMNS
    const parsed = JSON.parse(raw) as ViewSettingColumn[]
    // Validate: ensure all default columns exist
    const defaultIds = DEFAULT_VIEW_COLUMNS.map((c) => c.id)
    const parsedIds = parsed.map((c) => c.id)
    if (!defaultIds.every((id) => parsedIds.includes(id))) return DEFAULT_VIEW_COLUMNS
    return parsed
  } catch {
    return DEFAULT_VIEW_COLUMNS
  }
}

export function saveViewSetting(columns: ViewSettingColumn[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(columns))
}

export function clearViewSetting() {
  localStorage.removeItem(LS_KEY)
}

interface ViewSettingPanelProps {
  columns: ViewSettingColumn[]
  onApply: (columns: ViewSettingColumn[]) => void
}

export function ViewSettingPanel({ columns, onApply }: ViewSettingPanelProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ViewSettingColumn[]>(columns)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  function handleOpen(isOpen: boolean) {
    if (isOpen) {
      setDraft(columns.map((c) => ({ ...c })))
      setSelectedId(null)
    }
    setOpen(isOpen)
  }

  function toggleVisibility(id: string) {
    setDraft((prev) =>
      prev.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c))
    )
  }

  function moveToTop() {
    if (!selectedId) return
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedId)
      if (idx <= 0) return prev
      const item = prev[idx]
      const rest = prev.filter((_, i) => i !== idx)
      return [item, ...rest]
    })
  }

  function moveUp() {
    if (!selectedId) return
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedId)
      if (idx <= 0) return prev
      const copy = [...prev]
      ;[copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]]
      return copy
    })
  }

  function moveDown() {
    if (!selectedId) return
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedId)
      if (idx < 0 || idx >= prev.length - 1) return prev
      const copy = [...prev]
      ;[copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]]
      return copy
    })
  }

  function moveToBottom() {
    if (!selectedId) return
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedId)
      if (idx < 0 || idx >= prev.length - 1) return prev
      const item = prev[idx]
      const rest = prev.filter((_, i) => i !== idx)
      return [...rest, item]
    })
  }

  function handleReset() {
    clearViewSetting()
    const defaults = DEFAULT_VIEW_COLUMNS.map((c) => ({ ...c }))
    setDraft(defaults)
    onApply(defaults)
    setOpen(false)
  }

  function handleSave() {
    saveViewSetting(draft)
    onApply(draft)
    setOpen(false)
  }

  function handleCancel() {
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-[30px] w-8 text-[#494949] hover:text-[#0069B9] hover:bg-transparent" title={t("common.viewSetting")}>
          <List className="h-5 w-5" strokeWidth={2.5} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0" sideOffset={4}>
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2.5 border-b bg-gray-50">
          <span className="text-sm font-semibold text-gray-700">{t("common.viewSetting")}</span>
          <div className="flex items-center gap-0.5">
            <button
              onClick={moveToBottom}
              disabled={!selectedId}
              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move to bottom"
            >
              <ArrowDownToLine className="h-3.5 w-3.5 text-gray-600" />
            </button>
            <button
              onClick={moveDown}
              disabled={!selectedId}
              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move down"
            >
              <ChevronDown className="h-3.5 w-3.5 text-gray-600" />
            </button>
            <button
              onClick={moveUp}
              disabled={!selectedId}
              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move up"
            >
              <ChevronUp className="h-3.5 w-3.5 text-gray-600" />
            </button>
            <button
              onClick={moveToTop}
              disabled={!selectedId}
              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move to top"
            >
              <ArrowUpToLine className="h-3.5 w-3.5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Column List */}
        <div className="max-h-[300px] overflow-y-auto py-1">
          {draft.map((col) => (
            <div
              key={col.id}
              onClick={() => setSelectedId(col.id)}
              className={cn(
                "flex items-center gap-2.5 px-3 py-1.5 cursor-pointer transition-colors",
                selectedId === col.id
                  ? "bg-blue-50"
                  : "hover:bg-gray-50"
              )}
            >
              <Checkbox
                checked={col.visible}
                onCheckedChange={() => toggleVisibility(col.id)}
                onClick={(e) => e.stopPropagation()}
                className="data-[state=checked]:bg-[#0069B9] data-[state=checked]:border-[#0069B9] !text-white hover:!text-white"
              />
              <span className="text-sm text-gray-700">{col.label}</span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-3 py-2.5 border-t bg-gray-50">
          <Button variant="ghost" size="sm" className="h-[30px] text-xs" onClick={handleReset}>
            {t("common.reset")}
          </Button>
          <Button variant="outline" size="sm" className="h-[30px] text-xs" onClick={handleCancel}>
            {t("common.cancel")}
          </Button>
          <Button size="sm" className="h-[30px] text-xs bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>
            {t("common.save")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
