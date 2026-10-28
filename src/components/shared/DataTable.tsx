"use client"

import { useState } from "react"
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
import { ResponsiveTable } from "@/components/ui/responsive-table"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"

/**
 * Column meta for sticky positioning and sizing.
 * Attach to ColumnDef.meta to control layout in all DataTable instances.
 */
export interface TableColumnMeta {
  minWidth?: string       // e.g. "220px"
  sticky?: "left" | "right"
  stickyOffset?: string   // e.g. "0px", "40px"
  noWrap?: boolean        // whitespace-nowrap (default true)
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  onRowClick?: (row: TData) => void
  pageSize?: number
  searchKey?: string
  searchValue?: string
  columnVisibility?: VisibilityState
  onColumnVisibilityChange?: (visibility: VisibilityState) => void
  rowSelection?: Record<string, boolean>
  onRowSelectionChange?: (selection: Record<string, boolean>) => void
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  getRowClassName?: (row: TData) => string | undefined
  className?: string
  tableFooter?: React.ReactNode
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  onRowClick,
  pageSize = 15,
  searchKey,
  searchValue,
  columnVisibility: externalColumnVisibility,
  onColumnVisibilityChange,
  rowSelection: externalRowSelection,
  onRowSelectionChange,
  sorting: externalSorting,
  onSortingChange,
  getRowClassName,
  className,
  tableFooter,
}: DataTableProps<TData, TValue>) {
  const { t } = useTranslation()
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({})
  const [internalRowSelection, setInternalRowSelection] = useState<Record<string, boolean>>({})

  const sorting = externalSorting ?? internalSorting
  const columnVisibility = externalColumnVisibility ?? internalColumnVisibility
  const rowSelection = externalRowSelection ?? internalRowSelection

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: (updater) => {
      const newSorting = typeof updater === 'function' ? updater(sorting) : updater
      if (onSortingChange) onSortingChange(newSorting)
      else setInternalSorting(newSorting)
    },
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: (updater) => {
      const newVisibility = typeof updater === 'function' ? updater(columnVisibility) : updater
      if (onColumnVisibilityChange) onColumnVisibilityChange(newVisibility)
      else setInternalColumnVisibility(newVisibility)
    },
    onRowSelectionChange: (updater) => {
      const newSelection = typeof updater === 'function' ? updater(rowSelection) : updater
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

  // Apply search filter
  if (searchKey && searchValue) {
    table.getColumn(searchKey)?.setFilterValue(searchValue)
  }

  /** Get sticky + sizing styles for a column cell */
  function getCellStyle(colDef: ColumnDef<TData, TValue>): React.CSSProperties {
    const meta = (colDef.meta as TableColumnMeta) || {}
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

  /** Get sticky + sizing styles for a column header */
  function getHeaderStyle(colDef: ColumnDef<TData, TValue>): React.CSSProperties {
    const base = getCellStyle(colDef)
    base.position = "sticky"
    base.top = 0
    const meta = (colDef.meta as TableColumnMeta) || {}
    if (meta.sticky) {
      base.zIndex = 40
      if (meta.sticky === "left") base.left = meta.stickyOffset || "0px"
      if (meta.sticky === "right") base.right = meta.stickyOffset || "0px"
    } else {
      base.zIndex = 30
    }
    return base
  }

  function getWrapClass(colDef: ColumnDef<TData, TValue>): string {
    const meta = (colDef.meta as TableColumnMeta) || {}
    return meta.noWrap !== false ? "whitespace-nowrap" : ""
  }

  function getStickyBgClass(colDef: ColumnDef<TData, TValue>, isHeader: boolean): string {
    const meta = (colDef.meta as TableColumnMeta) || {}
    if (meta.sticky) return isHeader ? "!bg-[#ecedef]" : "bg-white"
    return ""
  }

  if (isLoading) {
    return (
      <ResponsiveTable className={className}>
        <table className="w-full text-sm" style={{ minWidth: "max-content" }}>
          <thead className="[&_tr]:border-b">
            <tr className="border-b">
              {columns.map((_, i) => (
                <th key={i} className="h-11 px-2 text-left bg-[#ecedef]" style={{ position: "sticky", top: 0, zIndex: 30 }}>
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
      </ResponsiveTable>
    )
  }

  return (
    <ResponsiveTable className={className}>
      <table className="w-full caption-bottom text-sm h-full" style={{ minWidth: "max-content" }}>
        <thead className="[&_tr]:border-b">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} className="border-b transition-colors">
              {headerGroup.headers.map((header) => {
                const colDef = header.column.columnDef
                return (
                  <th
                    key={header.id}
                    className={cn(
                      "h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef]",
                      "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                      getWrapClass(colDef),
                      getStickyBgClass(colDef, true)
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
                  "group border-b transition-colors hover:bg-gray-50 data-[state=selected]:bg-muted",
                  onRowClick && "cursor-pointer",
                  getRowClassName?.(row.original)
                )}
                onClick={() => onRowClick?.(row.original)}
              >
                {row.getVisibleCells().map((cell) => {
                  const colDef = cell.column.columnDef
                  const meta = (colDef.meta as TableColumnMeta) || {}
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        "p-2 align-middle text-sm text-gray-700",
                        "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                        getWrapClass(colDef),
                        meta.sticky && "bg-white group-hover:bg-gray-50 group-data-[state=selected]:bg-muted"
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
                className="h-24 text-center text-gray-500"
              >
                {t("common.noResults")}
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
    </ResponsiveTable>
  )
}

export { type DataTableProps }
