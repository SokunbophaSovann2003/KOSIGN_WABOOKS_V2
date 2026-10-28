"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

/**
 * Column meta for sticky positioning and sizing.
 * Attach to ColumnDef.meta to control layout.
 */
export interface ContactColumnMeta {
  minWidth?: string       // e.g. "220px"
  sticky?: "left" | "right"
  stickyOffset?: string   // e.g. "0px", "40px"
  noWrap?: boolean        // whitespace-nowrap (default true)
}

interface ContactsDataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  onRowClick?: (row: TData) => void
  pageSize?: number
  searchKey?: string
  searchValue?: string
  rowSelection?: Record<string, boolean>
  onRowSelectionChange?: (selection: Record<string, boolean>) => void
  /** External column visibility state (used by ViewSetting) */
  columnVisibility?: VisibilityState
  onColumnVisibilityChange?: (visibility: VisibilityState) => void
  /** External sorting state (so it persists across re-renders / localStorage) */
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  /** Skip the outer rounded border/bg (parent handles it, e.g. wraps with pagination) */
  borderless?: boolean
  /** Empty state override — defaults to V1 "No contacts found" message */
  emptyState?: React.ReactNode
  /** Optional <tfoot> content rendered inside the same <table> so cells align with columns */
  tableFooter?: React.ReactNode
}

export function ContactsDataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  onRowClick,
  pageSize = 15,
  searchKey,
  searchValue,
  rowSelection: externalRowSelection,
  onRowSelectionChange,
  columnVisibility: externalColumnVisibility,
  onColumnVisibilityChange,
  sorting: externalSorting,
  onSortingChange,
  borderless = false,
  emptyState,
  tableFooter,
}: ContactsDataTableProps<TData, TValue>) {
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({})
  const [internalRowSelection, setInternalRowSelection] = useState<Record<string, boolean>>({})

  const sorting = externalSorting ?? internalSorting
  const columnVisibility = externalColumnVisibility ?? internalColumnVisibility
  const rowSelection = externalRowSelection ?? internalRowSelection

  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const hasMore = el.scrollWidth > el.clientWidth && el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    setCanScrollRight(hasMore)
  }, [])

  useEffect(() => {
    checkScroll()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener("scroll", checkScroll, { passive: true })
    const ro = new ResizeObserver(checkScroll)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", checkScroll)
      ro.disconnect()
    }
  }, [checkScroll, columns, data])

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater
      if (onSortingChange) onSortingChange(next)
      else setInternalSorting(next)
    },
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: (updater) => {
      const next = typeof updater === "function" ? updater(columnVisibility) : updater
      if (onColumnVisibilityChange) onColumnVisibilityChange(next)
      else setInternalColumnVisibility(next)
    },
    onRowSelectionChange: (updater) => {
      const newSelection = typeof updater === "function" ? updater(rowSelection) : updater
      if (onRowSelectionChange) onRowSelectionChange(newSelection)
      else setInternalRowSelection(newSelection)
    },
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
    initialState: {
      pagination: { pageSize },
    },
  })

  if (searchKey && searchValue) {
    table.getColumn(searchKey)?.setFilterValue(searchValue)
  }

  /** Get sticky + sizing styles for a column */
  function getCellStyle(colDef: ColumnDef<TData, TValue>): React.CSSProperties {
    const meta = (colDef.meta as ContactColumnMeta) || {}
    const style: React.CSSProperties = {}
    if (meta.minWidth) {
      style.minWidth = meta.minWidth
      style.width = meta.minWidth
    }
    if (meta.sticky === "left") {
      style.position = "sticky"
      style.left = meta.stickyOffset || "0px"
      style.zIndex = 20
    }
    if (meta.sticky === "right") {
      style.position = "sticky"
      style.right = meta.stickyOffset || "0px"
      style.zIndex = 20
    }
    return style
  }

  function getHeaderStyle(colDef: ColumnDef<TData, TValue>): React.CSSProperties {
    const base = getCellStyle(colDef)
    // All headers are sticky top
    base.position = "sticky"
    base.top = 0
    const meta = (colDef.meta as ContactColumnMeta) || {}
    if (meta.sticky) {
      // Intersection of sticky-top and sticky-left/right → higher z-index
      base.zIndex = 40
      if (meta.sticky === "left") base.left = meta.stickyOffset || "0px"
      if (meta.sticky === "right") base.right = meta.stickyOffset || "0px"
    } else {
      base.zIndex = 30
    }
    return base
  }

  function getWrapClass(colDef: ColumnDef<TData, TValue>): string {
    const meta = (colDef.meta as ContactColumnMeta) || {}
    // Default to nowrap unless explicitly set to false
    return meta.noWrap !== false ? "whitespace-nowrap" : ""
  }

  function getStickyBgClass(colDef: ColumnDef<TData, TValue>): string {
    const meta = (colDef.meta as ContactColumnMeta) || {}
    return meta.sticky ? "bg-white" : ""
  }

  if (isLoading) {
    return (
      <div className="rounded-md border bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              {columns.map((_, i) => (
                <th key={i} className="h-10 px-2">
                  <Skeleton className="h-4 w-24" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="border-b">
                {columns.map((_, j) => (
                  <td key={j} className="p-2">
                    <Skeleton className="h-4 w-full" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className={cn("relative bg-white overflow-hidden flex flex-col min-h-0 flex-1", !borderless && "rounded-md border")}>
      {/* Scroll shadow hint on right edge */}
      {canScrollRight && (
        <div
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-5 z-50"
          style={{
            background: "linear-gradient(to right, transparent, rgba(0,0,0,0.03))",
          }}
        />
      )}

      {/* Scrollable table container — V1 scrolls inside the table (sticky header) */}
      <div
        ref={scrollRef}
        className="overflow-auto contacts-table-scroll flex-1 min-h-0"
        style={{
          WebkitOverflowScrolling: "touch",
        }}
      >
        <table className="w-full caption-bottom text-sm h-full" style={{ minWidth: "max-content" }}>
          <thead className="[&_tr]:border-b">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b transition-colors"
              >
                {headerGroup.headers.map((header) => {
                  const colDef = header.column.columnDef
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef]",
                        "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                        getWrapClass(colDef)
                      )}
                      style={getHeaderStyle(colDef)}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className={cn(
                    "group border-b border-gray-100 transition-colors hover:bg-[#f2f9ff] data-[state=selected]:bg-[#EBF7FF]",
                    onRowClick && "cursor-pointer"
                  )}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map((cell) => {
                    const colDef = cell.column.columnDef
                    const meta = (colDef.meta as ContactColumnMeta) || {}
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          "px-2 py-3 align-middle text-xs text-gray-700",
                          "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                          getWrapClass(colDef),
                          meta.sticky && "bg-white group-hover:bg-[#f2f9ff] group-data-[state=selected]:bg-[#EBF7FF]"
                        )}
                        style={getCellStyle(colDef)}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="h-48 text-center text-sm text-gray-500"
                >
                  {emptyState ?? (
                    <div className="leading-relaxed">
                      No contacts found.
                      <br />
                      Click <span className="text-[#0069B9]">Add</span> button in the upper right and register your contacts.
                    </div>
                  )}
                </td>
              </tr>
            )}
            {tableFooter && (
              <tr aria-hidden="true" className="h-full">
                <td colSpan={999} className="p-0 border-0" style={{ background: "transparent" }} />
              </tr>
            )}
          </tbody>
          {tableFooter && <tfoot>{tableFooter}</tfoot>}
        </table>
      </div>
    </div>
  )
}
