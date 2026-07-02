"use client"

import { Pencil, Trash2, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"

interface BulkActionBarProps {
  selectedCount: number
  onCopy?: () => void
  onDelete?: () => void
  onSetCategory?: () => void
  onDownload?: () => void
  downloadLabelKey?: TranslationKey
  /** Optional slot that replaces the default Set Category button (for popover-anchored triggers). */
  setCategorySlot?: React.ReactNode
  className?: string
}

const OUTLINE_GRAY = "h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800"
const OUTLINE_RED  = "h-8 px-3 text-sm font-semibold border-[#CB0D0D] !text-[#CB0D0D] hover:bg-red-50 hover:!text-[#CB0D0D]"

export function BulkActionBar({
  selectedCount,
  onCopy,
  onDelete,
  onSetCategory,
  onDownload,
  downloadLabelKey,
  setCategorySlot,
  className,
}: BulkActionBarProps) {
  const { t } = useTranslation()

  if (selectedCount === 0) return null

  return (
    <div className={cn("flex items-center gap-2 mb-4 py-1", className)}>
      {onCopy && selectedCount === 1 && (
        <Button variant="outline" size="sm" onClick={onCopy} className={OUTLINE_GRAY}>
          {t("invoice.copy")}
        </Button>
      )}
      {setCategorySlot ? setCategorySlot : (onSetCategory && (
        <Button variant="outline" size="sm" onClick={onSetCategory} className={OUTLINE_GRAY}>
          <Pencil className="h-3.5 w-3.5 mr-1.5" /> {t("contacts.columns.category")}
        </Button>
      ))}
      {onDownload && (
        <Button variant="outline" size="sm" onClick={onDownload} className={OUTLINE_GRAY}>
          <Download className="h-3.5 w-3.5 mr-1.5" /> {t(downloadLabelKey ?? "contacts.download")}
        </Button>
      )}
      {onDelete && (
        <Button variant="outline" size="sm" onClick={onDelete} className={OUTLINE_RED}>
          <Trash2 className="h-3.5 w-3.5 mr-1.5" /> {t("common.delete")}
        </Button>
      )}
      <span className="ml-1 text-[15px] font-bold text-gray-800">
        {selectedCount} {t("common.selected")}
      </span>
    </div>
  )
}
