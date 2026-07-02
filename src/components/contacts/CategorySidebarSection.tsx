"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { useCategoryStore } from "@/stores/categoryStore"
import { AddCategoryInlineInput } from "./AddCategoryInlineInput"
import { RenameCategoryInlineInput } from "./RenameCategoryInlineInput"
import { DeleteCategoryDialog } from "./DeleteCategoryDialog"
import { Plus, MoreHorizontal, Pencil, Trash2, Folder, Briefcase, FileText } from "lucide-react"
import type { LucideIcon } from "lucide-react"

/**
 * Map a category ID to its icon. Only the 3 system defaults (sales/expenses/others)
 * get distinctive icons; any user-created category uses Folder.
 */
function getCategoryIcon(id: string): LucideIcon {
  if (id === "sales") return FileText
  if (id === "expenses") return Briefcase
  // "others" (default) + all user-created categories use Folder
  return Folder
}
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { useTranslation } from "@/hooks/useTranslation"

export function CategorySidebarSection() {
  const { t } = useTranslation()
  const { categories, isDefaultCategory } = useCategoryStore()
  const searchParams = useSearchParams()
  const activeCategoryId = searchParams.get("category")

  const [showAddInput, setShowAddInput] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    name: string
  } | null>(null)

  return (
    <div className="py-1">
      <div className="px-3 py-1.5">
        <span className="text-[11px] font-medium text-gray-400">
          {t("common.category")}
        </span>
      </div>

      <div className="space-y-0.5">
        {categories.map((cat) => {
          const isActive = activeCategoryId === cat.id
          const isDefault = isDefaultCategory(cat.id)

          if (renamingId === cat.id) {
            return (
              <RenameCategoryInlineInput
                key={cat.id}
                categoryId={cat.id}
                currentName={cat.name}
                onDone={() => setRenamingId(null)}
              />
            )
          }

          return (
            <div
              key={cat.id}
              className={cn(
                "group flex items-center gap-2 px-3 py-1.5 rounded-md mx-1 text-sm font-bold",
                isActive
                  ? "bg-blue-50 text-blue-600"
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              <Link
                href={isActive ? "/contacts" : `/contacts?category=${cat.id}`}
                className="flex-1 min-w-0 flex items-center gap-2"
              >
                {(() => {
                  const Icon = getCategoryIcon(cat.id)
                  return (
                    <Icon
                      className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-[#0069B9]" : "text-gray-500")}
                      strokeWidth={2}
                    />
                  )
                })()}
                <span className="truncate">{cat.name}</span>
              </Link>
              <span
                className={cn(
                  "ml-auto text-xs font-normal tabular-nums shrink-0 group-hover:hidden",
                  isActive ? "text-blue-500" : "text-gray-400"
                )}
              >
                {cat.contactCount}
              </span>

              {/* More menu - visible on hover, replaces the count */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ml-auto h-5 w-5 hidden group-hover:flex shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-32">
                  {!isDefault && (
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation()
                        setRenamingId(cat.id)
                      }}
                    >
                      <Pencil className="mr-2 h-3.5 w-3.5" />
                      Rename
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    disabled={isDefault}
                    className={isDefault ? "text-gray-400" : "text-red-600"}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (!isDefault) setDeleteTarget({ id: cat.id, name: cat.name })
                    }}
                  >
                    <Trash2 className="mr-2 h-3.5 w-3.5" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        })}
      </div>

      {/* Add Category */}
      {showAddInput ? (
        <AddCategoryInlineInput onDone={() => setShowAddInput(false)} />
      ) : (
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 mx-1 text-xs !text-primary hover:bg-primary/10 rounded-md w-[calc(100%-8px)]"
          onClick={() => setShowAddInput(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          {t("sidebar.addCategory")}
        </button>
      )}

      {/* Delete Dialog */}
      {deleteTarget && (
        <DeleteCategoryDialog
          categoryId={deleteTarget.id}
          categoryName={deleteTarget.name}
          open={!!deleteTarget}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
        />
      )}
    </div>
  )
}
