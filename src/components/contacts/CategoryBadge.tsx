"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useCategoryStore } from "@/stores/categoryStore"

const colorMap: Record<string, string> = {
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  orange: "bg-orange-50 text-orange-700 border-orange-200",
  gray: "bg-gray-50 text-gray-600 border-gray-200",
  purple: "bg-purple-50 text-purple-700 border-purple-200",
}

interface CategoryBadgeProps {
  categoryId: string
  className?: string
}

export function CategoryBadge({ categoryId, className }: CategoryBadgeProps) {
  const { getCategoryById } = useCategoryStore()
  const category = getCategoryById(categoryId)
  if (!category) return null
  const colorClass = colorMap[category.color || "purple"] || colorMap.purple

  return (
    <Badge variant="outline" className={cn("text-xs font-normal", colorClass, className)}>
      {category.name}
    </Badge>
  )
}

interface CategoryBadgesProps {
  categoryIds: string[]
  max?: number
}

export function CategoryBadges({ categoryIds, max = 2 }: CategoryBadgesProps) {
  if (!categoryIds || categoryIds.length === 0) {
    return <span className="text-sm text-gray-400">—</span>
  }

  const visible = categoryIds.slice(0, max)
  const remaining = categoryIds.length - max

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {visible.map((id) => (
        <CategoryBadge key={id} categoryId={id} />
      ))}
      {remaining > 0 && (
        <span className="text-xs text-gray-400">+{remaining} more</span>
      )}
    </div>
  )
}
