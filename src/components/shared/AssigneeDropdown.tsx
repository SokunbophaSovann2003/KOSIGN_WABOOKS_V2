"use client"

import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface AssigneeDropdownProps {
  assignees: string[]
  size?: "sm" | "md"
  /** When inside a parent <Link>, prevent the trigger click from navigating. */
  preventParentClick?: boolean
}

export function AssigneeDropdown({ assignees, size = "md", preventParentClick = false }: AssigneeDropdownProps) {
  if (assignees.length === 0) return null

  const isSm = size === "sm"
  const triggerCls = cn(
    "inline-flex items-center gap-1 rounded transition-colors",
    isSm ? "text-xs text-gray-600 hover:text-gray-800 px-2 py-1 hover:bg-gray-50"
         : "text-sm text-gray-700 hover:text-gray-900 px-2 py-1 hover:bg-gray-100"
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={preventParentClick ? (e) => e.preventDefault() : undefined}>
        <button
          type="button"
          onClick={preventParentClick ? (e) => e.preventDefault() : undefined}
          className={triggerCls}
        >
          <span className="font-medium">{assignees[0]}</span>
          {assignees.length > 1 && (
            <span className="text-gray-400">+{assignees.length - 1}</span>
          )}
          <ChevronDown className={cn(isSm ? "h-3 w-3" : "h-3.5 w-3.5", "text-gray-400")} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
        {assignees.map((a, i) => (
          <DropdownMenuItem key={i} onSelect={(e) => e.preventDefault()}>
            {a}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
