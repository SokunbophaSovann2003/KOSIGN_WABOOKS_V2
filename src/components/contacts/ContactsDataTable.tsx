"use client"

import React, { useState, useRef, useEffect, useCallback } from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  Row,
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
import { type ListTableFooterData } from "@/components/shared/DataTable"

/**
 * Column meta for sticky positioning and sizing.
 * Attach to ColumnDef.meta to control layout.
 */
export interface ContactColumnMeta {
  minWidth?: string       // e.g. "220px" — applied as both minWidth and width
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
  /** Currency footer rows rendered in <tfoot>, aligned with the table's column grid. */
  footerData?: ListTableFooterData
  /** Gate which rows can be selected. When it returns false for a row, both that
   *  row's checkbox and the header "select all" skip it. */
  enableRowSelection?: boolean | ((row: Row<TData>) => boolean)
  /** When false, only one row can be selected at a time (radio-like). Defaults to true. */
  enableMultiRowSelection?: boolean
  /** Per-row className (e.g. a status tint). */
  getRowClassName?: (row: TData) => string | undefined
}

function buildFooterRows(
  footerData: ListTableFooterData,
  visibleCols: Array<{ id: string; columnDef: { meta?: unknown } }>
): React.ReactElement[] {
  const firstAmountIdx = visibleCols.findIndex(c => c.id === footerData.firstAmountColId)
  if (firstAmountIdx === -1) return []

  let isFirstRow = true
  const splitMode = footerData.labelColId !== undefined || footerData.countColId !== undefined

  const makeRow = (currency: string, currData: ListTableFooterData['khr']): React.ReactElement | null => {
    if (!currData) return null
    const cellMap = new Map(currData.cells.map(c => [c.colId, c.value]))
    const label = footerData.label ?? (currency === 'KHR' ? 'Total (KHR)' : 'Total (USD)')
    const unit = footerData.countUnit ?? 'transaction'
    const trClass = isFirstRow ? 'border-t border-gray-200' : ''
    isFirstRow = false
    return (
      <tr key={currency} className={trClass}>
        {splitMode ? (
          visibleCols.slice(0, firstAmountIdx).map(col => {
            const isLabel = col.id === footerData.labelColId
            const isCount = col.id === footerData.countColId
            const stickyStyle = footerData.labelSticky !== false && isLabel
              ? { position: 'sticky' as const, left: 0, zIndex: 20, backgroundColor: '#f9fafb' }
              : { backgroundColor: '#f9fafb' }
            return (
              <td key={col.id} className="py-3 px-2 text-sm whitespace-nowrap" style={stickyStyle}>
                {isLabel && <span className="font-medium text-gray-500">{label}</span>}
                {isCount && <span className="text-gray-500">{currData.count} {unit}(s)</span>}
              </td>
            )
          })
        ) : (
          <td
            colSpan={firstAmountIdx}
            className="py-3 px-2 text-sm whitespace-nowrap"
            style={footerData.labelSticky !== false
              ? { position: 'sticky', left: 0, zIndex: 20, backgroundColor: '#f9fafb' }
              : { backgroundColor: '#f9fafb' }}
          >
            <span className="font-medium text-gray-500">{label}</span>
            {' '}
            <span className="text-gray-500">{currData.count} {unit}(s)</span>
          </td>
        )}
        {visibleCols.slice(firstAmountIdx).map(col => {
          const val = cellMap.get(col.id)
          const meta = (col.columnDef.meta as ContactColumnMeta) || {}
          const style: React.CSSProperties = { backgroundColor: '#f9fafb' }
          if (meta.sticky === 'right') {
            style.position = 'sticky'
            style.right = meta.stickyOffset ?? '0px'
            style.zIndex = 20
          }
          const alignClass = val
            ? (footerData.amountAlign === 'left'
                ? 'py-3 px-2 text-sm whitespace-nowrap font-semibold text-gray-900 font-mono'
                : 'py-3 px-2 text-sm whitespace-nowrap text-right font-semibold text-gray-900 font-mono')
            : 'py-3 px-2 text-sm whitespace-nowrap'
          return <td key={col.id} className={alignClass} style={style}>{val ?? ''}</td>
        })}
      </tr>
    )
  }

  return [makeRow('KHR', footerData.khr), makeRow('USD', footerData.usd)].filter(Boolean) as React.ReactElement[]
}

function buildListTableFooter(
  footerData: ListTableFooterData | undefined,
  visibleCols: Array<{ id: string; columnDef: { meta?: unknown } }>
): React.ReactNode {
  if (!footerData) return null
  const rows = buildFooterRows(footerData, visibleCols)
  if (rows.length === 0) return null
  // zIndex above the body's sticky-left/right cells (20) so the opaque footer
  // covers them at the bottom — otherwise the select checkboxes bleed through.
  const tfootStyle = footerData.stickyBottom
    ? { position: 'sticky' as const, bottom: 0, zIndex: 30 }
    : undefined
  return <tfoot style={tfootStyle}>{rows}</tfoot>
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
  footerData,
  enableRowSelection,
  enableMultiRowSelection,
  getRowClassName,
}: ContactsDataTableProps<TData, TValue>) {
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({})
  const [internalRowSelection, setInternalRowSelection] = useState<Record<string, boolean>>({})
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null)

  const sorting = externalSorting ?? internalSorting
  const columnVisibility = externalColumnVisibility ?? internalColumnVisibility
  const rowSelection = externalRowSelection ?? internalRowSelection

  const scrollRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollRight(el.scrollWidth > el.clientWidth && el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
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

  // spacerRef: a zero-content <tr> at the bottom of <tbody> whose height is set via DOM
  // so the <tfoot position:sticky;bottom:0> is always at the visible bottom without stretching data rows
  const spacerRef = useRef<HTMLTableRowElement>(null)

  useEffect(() => {
    if (!footerData?.stickyBottom) return
    const scroll = scrollRef.current
    const tbl = tableRef.current
    const spacer = spacerRef.current
    if (!scroll || !tbl || !spacer) return
    const sync = () => {
      const naturalH = tbl.scrollHeight - spacer.offsetHeight
      const needed = Math.max(0, scroll.clientHeight - naturalH)
      spacer.style.height = needed + 'px'
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(scroll)
    ro.observe(tbl)
    return () => ro.disconnect()
  }, [footerData?.stickyBottom, data, columns])

  const table = useReactTable({
    data,
    columns,
    ...(enableRowSelection !== undefined ? { enableRowSelection } : {}),
    ...(enableMultiRowSelection !== undefined ? { enableMultiRowSelection } : {}),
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

  // Header cells: always sticky top:0 (frozen row); sticky-column intersections get zIndex 40
  function getHeaderStyle(colDef: ColumnDef<TData, TValue>): React.CSSProperties {
    const meta = (colDef.meta as ContactColumnMeta) || {}
    const style: React.CSSProperties = {
      position: "sticky",
      top: 0,
      zIndex: meta.sticky ? 40 : 30,
    }
    if (meta.minWidth) {
      style.minWidth = meta.minWidth
      style.width = meta.minWidth
    }
    if (meta.sticky === "left") {
      style.left = meta.stickyOffset || "0px"
    } else if (meta.sticky === "right") {
      style.right = meta.stickyOffset || "0px"
    }
    return style
  }

  // Body cells: sticky left/right columns pinned at zIndex 20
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
    } else if (meta.sticky === "right") {
      style.position = "sticky"
      style.right = meta.stickyOffset || "0px"
      style.zIndex = 20
    }
    return style
  }

  function getWrapClass(colDef: ColumnDef<TData, TValue>): string {
    const meta = (colDef.meta as ContactColumnMeta) || {}
    return meta.noWrap !== false ? "whitespace-nowrap" : ""
  }

  // Compute currency footer rows — always inside <tfoot> in the table
  const visibleCols = table.getVisibleFlatColumns()
  const listTableFooter = buildListTableFooter(footerData, visibleCols)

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
    <div className={cn("contacts-dtable-outer relative bg-white flex flex-col min-h-0 flex-1", !borderless ? "rounded-md border overflow-hidden" : "")}>

      {/* Single scroll container — header and body scroll together on both axes */}
      <div
        ref={scrollRef}
        className="overflow-auto contacts-table-scroll flex-1 min-h-0"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <table ref={tableRef} className="w-full caption-bottom text-sm" style={{ minWidth: "max-content" }}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b transition-colors">
                {headerGroup.headers.map((header) => {
                  const colDef = header.column.columnDef
                  const meta = (colDef.meta as ContactColumnMeta) || {}
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700",
                        // Sticky-column header intersections get a slightly darker bg to read as pinned
                        "bg-[#ecedef]",
                        "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                        getWrapClass(colDef),
                      )}
                      style={getHeaderStyle(colDef)}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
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
                    "border-b border-gray-100",
                    onRowClick && "cursor-pointer",
                    getRowClassName?.(row.original)
                  )}
                  onMouseEnter={() => setHoveredRowId(row.id)}
                  onMouseLeave={() => setHoveredRowId(null)}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map((cell) => {
                    const colDef = cell.column.columnDef
                    const meta = (colDef.meta as ContactColumnMeta) || {}
                    const isSelected = row.getIsSelected()
                    const isHovered = hoveredRowId === row.id
                    const hasRowTint = !!getRowClassName?.(row.original)
                    // All cells use the same background so sticky and non-sticky always change together.
                    // When the row carries a status tint (getRowClassName), let it show through.
                    const cellBg = isSelected ? '#EBF7FF' : isHovered ? '#f2f9ff' : hasRowTint ? 'transparent' : 'white'
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          "px-2 py-3 align-middle text-xs text-gray-700",
                          "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                          getWrapClass(colDef),
                        )}
                        style={{ ...getCellStyle(colDef), backgroundColor: cellBg }}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    )
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="text-center text-sm text-gray-500">
                  <div className="flex flex-col items-center justify-center h-[490px]">
                    {emptyState ?? (
                      <div className="leading-relaxed">
                        No contacts found.
                        <br />
                        Click <span className="text-[#0069B9]">Add</span> button in the upper right to add a new contact.
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
          {footerData?.stickyBottom && (
            <tbody aria-hidden="true">
              <tr ref={spacerRef} style={{ height: 0 }}>
                <td colSpan={columns.length} style={{ padding: 0, border: 'none' }} />
              </tr>
            </tbody>
          )}
          {tableFooter && <tfoot>{tableFooter}</tfoot>}
          {listTableFooter}
        </table>
      </div>
    </div>
  )
}
