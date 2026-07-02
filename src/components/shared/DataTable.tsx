"use client"

import React, { useState, useRef, useEffect } from "react"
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

/**
 * Data for the currency footer rows rendered inside <tfoot>.
 * Follows specs/shared/list-table-footer.md.
 * firstAmountColId: leftmost amount column; label band spans all columns before it.
 * khr / usd: per-currency data. Pass undefined to hide that row.
 */
export interface ListTableFooterData {
  firstAmountColId: string
  khr?: { count: number; cells: Array<{ colId: string; value: string }> }
  usd?: { count: number; cells: Array<{ colId: string; value: string }> }
  /** Set false when the table has no sticky-left data columns — label band scrolls with table. Default true. */
  labelSticky?: boolean
  /**
   * When set, the label text ("Total (KHR/USD)") is placed in the cell for this column ID
   * instead of in a merged colSpan band. Requires countColId to also be set.
   */
  labelColId?: string
  /**
   * When set, the "N transaction(s)" count is placed in the cell for this column ID
   * instead of in the merged colSpan band.
   */
  countColId?: string
  /** Alignment for amount values. Defaults to 'right'. Set 'left' to match left-aligned data cells. */
  amountAlign?: 'left' | 'right'
  /** Override the row label (e.g. "Total") instead of the default "Total (KHR)" / "Total (USD)". */
  label?: string
  /** Unit for the count text — renders "{count} {countUnit}(s)". Defaults to "transaction". */
  countUnit?: string
  /** Pin the footer to the bottom of the scroll container so it's always visible. */
  stickyBottom?: boolean
  /** Pixels reserved below the scroll container (e.g. for a V1Pagination bar). Default 56. */
  bottomOffset?: number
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
  /** Gate which rows can be selected. When it returns false for a row, both that
   *  row's checkbox and the header "select all" skip it. */
  enableRowSelection?: boolean | ((row: Row<TData>) => boolean)
  /** When false, only one row can be selected at a time (radio-like): selecting a
   *  row clears any other selection. Defaults to true (multi-select). */
  enableMultiRowSelection?: boolean
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  getRowClassName?: (row: TData) => string | undefined
  /** Currency footer rows rendered in <tfoot>, aligned with the table's column grid. */
  footerData?: ListTableFooterData
  /** Custom empty state shown when data is empty. Overrides the default "No results" message. */
  emptyState?: React.ReactNode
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
  footerData,
  emptyState,
  enableRowSelection,
  enableMultiRowSelection,
}: DataTableProps<TData, TValue>) {
  const { t } = useTranslation()
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({})
  const [internalRowSelection, setInternalRowSelection] = useState<Record<string, boolean>>({})
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null)

  // Refs for stickyBottom fixed-height mode
  const outerRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const spacerRef = useRef<HTMLTableRowElement>(null)

  const sorting = externalSorting ?? internalSorting
  const columnVisibility = externalColumnVisibility ?? internalColumnVisibility
  const rowSelection = externalRowSelection ?? internalRowSelection

  const table = useReactTable({
    data,
    columns,
    enableRowSelection,
    enableMultiRowSelection,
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

  // Fixed-height mode: set scroll container height = viewport height minus element top minus bottomOffset
  useEffect(() => {
    if (!footerData?.stickyBottom) return
    const outer = outerRef.current
    const scroll = scrollContainerRef.current
    if (!outer || !scroll) return
    const offset = footerData.bottomOffset ?? 56
    const update = () => {
      const top = outer.getBoundingClientRect().top
      scroll.style.height = Math.max(200, window.innerHeight - top - offset) + 'px'
    }
    update()
    window.addEventListener('resize', update)
    const ro = new ResizeObserver(update)
    ro.observe(document.documentElement)
    return () => { window.removeEventListener('resize', update); ro.disconnect() }
  }, [footerData?.stickyBottom, footerData?.bottomOffset])

  // Spacer row: grows to fill the scroll container so tfoot stays at the bottom
  useEffect(() => {
    if (!footerData?.stickyBottom) return
    const scroll = scrollContainerRef.current
    const tbl = tableRef.current
    const spacer = spacerRef.current
    if (!scroll || !tbl || !spacer) return
    const sync = () => {
      const naturalH = tbl.scrollHeight - spacer.offsetHeight
      spacer.style.height = Math.max(0, scroll.clientHeight - naturalH) + 'px'
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(scroll); ro.observe(tbl)
    return () => ro.disconnect()
  }, [footerData?.stickyBottom, data, columns])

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

  if (isLoading) {
    return (
      <ResponsiveTable>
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

  const isFillHeight = !!footerData?.stickyBottom
  const tableContent = (
      <table ref={tableRef} className="w-full caption-bottom text-sm" style={{ minWidth: "max-content" }}>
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
                  "border-b transition-colors",
                  onRowClick && "cursor-pointer",
                  getRowClassName?.(row.original)
                )}
                onMouseEnter={() => setHoveredRowId(row.id)}
                onMouseLeave={() => setHoveredRowId(null)}
                onClick={() => onRowClick?.(row.original)}
              >
                {row.getVisibleCells().map((cell) => {
                  const colDef = cell.column.columnDef
                  const meta = (colDef.meta as TableColumnMeta) || {}
                  const isSelected = row.getIsSelected()
                  const isHovered = hoveredRowId === row.id
                  const cellBg = isSelected ? '#EBF7FF' : isHovered ? '#f2f9ff' : 'white'
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        "p-2 align-middle text-sm text-gray-700",
                        "[&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
                        getWrapClass(colDef),
                      )}
                      style={{ ...getCellStyle(colDef), backgroundColor: cellBg }}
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
                className="text-center text-gray-500"
              >
                <div className="flex items-center justify-center h-[370px]">
                  {emptyState ?? t("common.noResults")}
                </div>
              </td>
            </tr>
          )}
          {isFillHeight && (
            <tr ref={spacerRef} style={{ height: 0 }} aria-hidden="true">
              <td colSpan={columns.length} style={{ padding: 0, border: 'none' }} />
            </tr>
          )}
        </tbody>
        {(() => {
          if (!footerData) return null
          const visibleCols = table.getVisibleFlatColumns()
          const firstAmountIdx = visibleCols.findIndex(c => c.id === footerData.firstAmountColId)
          if (firstAmountIdx === -1) return null

          let isFirstRow = true
          const rows = (
            [
              ['KHR', footerData.khr] as const,
              ['USD', footerData.usd] as const,
            ] as const
          ).flatMap(([currency, currData]) => {
            if (!currData) return []
            const cellMap = new Map(currData.cells.map(c => [c.colId, c.value]))
            const label = currency === 'KHR' ? t('common.totalKhr') : t('common.totalUsd')
            const trClass = isFirstRow ? 'border-t border-gray-200' : ''
            isFirstRow = false
            const splitMode = footerData.labelColId !== undefined || footerData.countColId !== undefined
            return [(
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
                        {isCount && <span className="text-gray-500">{currData.count} {t('common.transactions')}</span>}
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
                    <span className="text-gray-500">{currData.count} {t('common.transactions')}</span>
                  </td>
                )}
                {visibleCols.slice(firstAmountIdx).map(col => {
                  const val = cellMap.get(col.id)
                  const meta = (col.columnDef.meta as TableColumnMeta) || {}
                  const style: React.CSSProperties = { backgroundColor: '#f9fafb' }
                  if (meta.sticky === 'right') {
                    style.position = 'sticky'
                    style.right = meta.stickyOffset ?? '0px'
                    style.zIndex = 20
                  }
                  const alignClass = val
                    ? (footerData.amountAlign === 'left' ? 'font-semibold text-gray-900 font-mono' : 'text-right font-semibold text-gray-900 font-mono')
                    : ''
                  return (
                    <td
                      key={col.id}
                      className={cn('py-3 px-2 text-sm whitespace-nowrap', alignClass)}
                      style={style}
                    >
                      {val ?? ''}
                    </td>
                  )
                })}
              </tr>
            )]
          })

          const tfootStyle = footerData.stickyBottom
            ? { position: 'sticky' as const, bottom: 0, zIndex: 10 }
            : undefined
          return rows.length > 0 ? <tfoot style={tfootStyle}>{rows}</tfoot> : null
        })()}
      </table>
  )

  if (isFillHeight) {
    return (
      <div ref={outerRef} className="relative rounded-md border bg-white overflow-hidden">
        <div ref={scrollContainerRef} className="overflow-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
          {tableContent}
        </div>
      </div>
    )
  }

  return <ResponsiveTable>{tableContent}</ResponsiveTable>
}

export { type DataTableProps }
