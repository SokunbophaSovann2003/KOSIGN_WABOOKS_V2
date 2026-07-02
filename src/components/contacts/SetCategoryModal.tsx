"use client"

import { useState, useEffect, type ReactNode } from "react"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { useCategoryStore } from "@/stores/categoryStore"
import type { Contact } from "@/types/contact.types"
import { toast } from "@/lib/ui/app-toast"

interface SetCategoryPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedContacts: Contact[]
  onApply: (contactIds: string[], categoryIds: string[]) => void
  /** The element that anchors the popover (e.g. the "Set Category" button). */
  trigger: ReactNode
}

type CheckState = "checked" | "unchecked" | "indeterminate"

/**
 * Set Category dropdown panel — anchored to its trigger (V1 parity).
 * Multi-select checkboxes + Save link, replaces existing categories.
 */
export function SetCategoryModal({
  open,
  onOpenChange,
  selectedContacts,
  onApply,
  trigger,
}: SetCategoryPanelProps) {
  const { categories } = useCategoryStore()
  const [checkStates, setCheckStates] = useState<Record<string, CheckState>>({})

  useEffect(() => {
    if (!open) return
    const states: Record<string, CheckState> = {}
    for (const cat of categories) {
      const count = selectedContacts.filter((c) =>
        c.categories.includes(cat.id)
      ).length
      if (count === 0) states[cat.id] = "unchecked"
      else if (count === selectedContacts.length) states[cat.id] = "checked"
      else states[cat.id] = "indeterminate"
    }
    setCheckStates(states)
  }, [open, categories, selectedContacts])

  function handleToggle(catId: string) {
    setCheckStates((prev) => ({
      ...prev,
      [catId]: prev[catId] === "checked" ? "unchecked" : "checked",
    }))
  }

  function handleSave() {
    const selectedCategoryIds = Object.entries(checkStates)
      .filter(([, state]) => state === "checked")
      .map(([id]) => id)
    onApply(
      selectedContacts.map((c) => c.id),
      selectedCategoryIds
    )
    toast.success(`Categories updated for ${selectedContacts.length} contact(s)`)
    onOpenChange(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="border-b px-3 py-2">
          <p className="text-xs font-medium text-gray-700">Set Category</p>
          <p className="text-[11px] text-gray-500">
            {selectedContacts.length} contact(s) selected
          </p>
        </div>

        <div className="max-h-64 overflow-y-auto py-1">
          {categories.length === 0 && (
            <p className="px-3 py-4 text-xs text-gray-400 text-center">No categories</p>
          )}
          {categories.map((cat) => {
            const state = checkStates[cat.id] || "unchecked"
            return (
              <div
                key={cat.id}
                role="button"
                tabIndex={0}
                className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-gray-50 cursor-pointer"
                onClick={() => handleToggle(cat.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    handleToggle(cat.id)
                  }
                }}
              >
                <Checkbox
                  checked={state === "checked" ? true : state === "indeterminate" ? "indeterminate" : false}
                  onCheckedChange={() => handleToggle(cat.id)}
                />
                <span className="text-sm text-gray-700">{cat.name}</span>
              </div>
            )
          })}
        </div>

        <div className="border-t px-3 py-2 text-right">
          <button
            type="button"
            onClick={handleSave}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Save
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
