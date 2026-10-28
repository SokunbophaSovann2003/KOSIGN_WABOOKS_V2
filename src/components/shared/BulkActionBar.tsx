"use client"

import { Copy, Trash2, Tag, Download } from "lucide-react"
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
    <div
      className={cn(
        "flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 mb-4",
        className
      )}
    >
      <span className="text-sm font-medium text-blue-700">
        {selectedCount} {t("common.selected")}
      </span>
      <div className="flex items-center gap-1 ml-4">
        {onCopy && selectedCount === 1 && (
          <Button variant="ghost" size="sm" onClick={onCopy} className="text-blue-700 hover:text-blue-800">
            <Copy className="h-4 w-4 mr-1" /> {t("invoice.copy")}
          </Button>
        )}
        {setCategorySlot ? setCategorySlot : (onSetCategory && (
          <Button variant="ghost" size="sm" onClick={onSetCategory} className="text-blue-700 hover:text-blue-800">
            <Tag className="h-4 w-4 mr-1" /> {t("contacts.columns.category")}
          </Button>
        ))}
        {onDownload && (
          <Button variant="ghost" size="sm" onClick={onDownload} className="text-blue-700 hover:text-blue-800">
            <Download className="h-4 w-4 mr-1" /> {t(downloadLabelKey ?? "contacts.download")}
          </Button>
        )}
        {onDelete && (
          <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700">
            <Trash2 className="h-4 w-4 mr-1" /> {t("common.delete")}
          </Button>
        )}
      </div>
    </div>
  )
}
