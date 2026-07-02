"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface V1PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (p: number) => void
  onPageSizeChange: (s: number) => void
}

/** V1-style pagination: page size dropdown left, numbered pages centered with first/prev/next/last arrows. */
export function V1Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: V1PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const maxVisible = 9
  let startPage = Math.max(1, page - Math.floor(maxVisible / 2))
  const endPage = Math.min(totalPages, startPage + maxVisible - 1)
  startPage = Math.max(1, endPage - maxVisible + 1)
  const pages: number[] = []
  for (let p = startPage; p <= endPage; p++) pages.push(p)

  return (
    <div className="flex items-center justify-between py-2">
      <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
        <SelectTrigger className="w-[70px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[10, 15, 20, 50, 100].map((s) => (
            <SelectItem key={s} value={String(s)} className="text-[13px]">
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={page <= 1}
          className="h-[30px] w-7 inline-flex items-center justify-center rounded text-[13px] text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="h-[30px] w-7 inline-flex items-center justify-center rounded text-[13px] text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              "h-[30px] min-w-[28px] px-2 inline-flex items-center justify-center rounded text-[13px] transition-colors",
              p === page
                ? "bg-[#0069B9] !text-white font-bold"
                : "text-gray-700 hover:bg-gray-100"
            )}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="h-7 w-7 inline-flex items-center justify-center rounded text-[13px] text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={page >= totalPages}
          className="h-7 w-7 inline-flex items-center justify-center rounded text-[13px] text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="w-[60px]" />
    </div>
  )
}
