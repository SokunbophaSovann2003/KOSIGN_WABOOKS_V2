"use client"

import { useState, useRef, useEffect } from "react"
import { cn } from "@/lib/utils"
import { ChevronLeft, ChevronRight, ChevronDown, Check } from "lucide-react"

// ─── Shared calendar primitives ───
// The single source of truth for the app's calendar look (month/year dropdown
// header + prev/next nav + Su–Sa grid + blue-filled selection + ringed today).
// Used by AdvancedDateRangePicker (range) and DatePicker (single date) so every
// date-select field across the product looks identical.

export const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
export const MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

export function fmt(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  return `${dd}-${mm}-${d.getFullYear()}`
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export function inRange(d: Date, from: Date, to: Date): boolean {
  const t = d.getTime()
  return t >= from.getTime() && t <= to.getTime()
}

export function startOfMonth(y: number, m: number): Date { return new Date(y, m, 1) }
export function endOfMonth(y: number, m: number): Date { return new Date(y, m + 1, 0) }
export function startOfWeek(d: Date): Date { const r = new Date(d); r.setDate(r.getDate() - r.getDay()); return r }
export function endOfWeek(d: Date): Date { const r = new Date(d); r.setDate(r.getDate() + (6 - r.getDay())); return r }

export function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = []
  const first = new Date(year, month, 1)
  const last = new Date(year, month + 1, 0)
  // pad start
  for (let i = 0; i < first.getDay(); i++) {
    days.push(new Date(year, month, -(first.getDay() - 1 - i)))
  }
  for (let i = 1; i <= last.getDate(); i++) {
    days.push(new Date(year, month, i))
  }
  // pad end
  const remainder = 42 - days.length
  for (let i = 1; i <= remainder; i++) {
    days.push(new Date(year, month + 1, i))
  }
  return days
}

// ─── Compact month/year dropdown ───
// A native <select>'s dropdown height can't be controlled with CSS, so on real
// browsers the 121-year list renders as a full-screen "too long" popup. This
// custom dropdown is a fixed-height, scrollable list styled like the native one
// (selected row highlighted + ✓). Rendered inline so it stays inside whatever
// popover/dialog hosts the calendar (clickable everywhere, no clipping).
function CalendarSelect({
  value, options, onChange, ariaLabel, align = "left",
}: {
  value: number
  options: { value: number; label: string }[]
  onChange: (v: number) => void
  ariaLabel: string
  align?: "left" | "right" | "center"
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.value === value)

  // Scroll the selected row into view when the list opens.
  useEffect(() => {
    if (!open) return
    requestAnimationFrame(() => {
      listRef.current?.querySelector('[data-selected="true"]')?.scrollIntoView({ block: "center" })
    })
  }, [open])

  // Manual wheel scrolling. Inside modal dialogs, Radix's scroll-lock
  // (react-remove-scroll) blocks wheel events on body-portaled content like this
  // popover, so native wheel scrolling is dead. We scroll the list ourselves with
  // a non-passive listener (preventDefault stops the page/lock from interfering).
  useEffect(() => {
    if (!open) return
    const el = listRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      el.scrollTop += e.deltaY
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [open])

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-[13px] font-medium text-gray-700 hover:text-gray-900 rounded px-1 py-0.5 focus:outline-none"
      >
        {current?.label ?? value}
        <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
      </button>
      {open && (
        <div
          ref={listRef}
          className={cn(
            "no-scrollbar absolute top-full mt-1 max-h-[224px] w-fit min-w-[4rem] overflow-y-auto bg-[#333333] rounded-md shadow-lg z-[60] py-1",
            align === "right" ? "right-0" : align === "center" ? "left-1/2 -translate-x-1/2" : "left-0"
          )}
        >
          {options.map((o) => {
            const isSel = o.value === value
            return (
              <button
                key={o.value}
                type="button"
                data-selected={isSel}
                onClick={() => { onChange(o.value); setOpen(false) }}
                className={cn(
                  "relative flex w-full items-center justify-center pl-7 pr-5 py-1.5 text-center text-[13px] whitespace-nowrap text-gray-100 hover:bg-white/10",
                  isSel && "font-semibold text-white"
                )}
              >
                {isSel && <Check className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white" />}
                {o.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Mini Calendar ───
export function MiniCalendar({
  year, month, onYearChange, onMonthChange, from, to, onDateClick, today, minDate, maxDate,
}: {
  year: number; month: number
  onYearChange: (y: number) => void; onMonthChange: (m: number) => void
  from: Date | null; to: Date | null
  onDateClick: (d: Date) => void; today: Date
  minDate?: Date | null; maxDate?: Date | null
}) {
  const days = getDaysInMonth(year, month)

  return (
    <div className="w-[280px]">
      {/* Month/Year nav */}
      <div className="flex items-center justify-between mb-2 px-1">
        <button type="button" onClick={() => { if (month === 0) { onYearChange(year - 1); onMonthChange(11) } else onMonthChange(month - 1) }} className="p-1 rounded hover:bg-gray-100">
          <ChevronLeft className="h-4 w-4 text-gray-500" />
        </button>
        <div className="flex items-center gap-2">
          <CalendarSelect
            value={month}
            ariaLabel="Month"
            align="center"
            onChange={onMonthChange}
            options={MONTHS.map((m, i) => ({ value: i, label: m }))}
          />
          {/* Stable range derived from today (not the viewed year) so the list
              doesn't shift when a year is picked: 80 years back (DOB) → 40 forward. */}
          <CalendarSelect
            value={year}
            ariaLabel="Year"
            align="center"
            onChange={onYearChange}
            options={Array.from({ length: 121 }, (_, i) => {
              const y = today.getFullYear() - 80 + i
              return { value: y, label: String(y) }
            })}
          />
        </div>
        <button type="button" onClick={() => { if (month === 11) { onYearChange(year + 1); onMonthChange(0) } else onMonthChange(month + 1) }} className="p-1 rounded hover:bg-gray-100">
          <ChevronRight className="h-4 w-4 text-gray-500" />
        </button>
      </div>
      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS.map((d) => <div key={d} className="text-center text-[11px] font-medium text-gray-400 py-1">{d}</div>)}
      </div>
      {/* Day grid */}
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const isCurrentMonth = d.getMonth() === month
          const isToday = sameDay(d, today)
          const isFrom = from && sameDay(d, from)
          const isTo = to && sameDay(d, to)
          const isInRange = from && to && inRange(d, from, to)
          const isSelected = isFrom || isTo
          // Validation: a date is disabled if it falls outside the [minDate, maxDate] window
          const isOutOfBounds =
            (!!minDate && d.getTime() < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()).getTime()) ||
            (!!maxDate && d.getTime() > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()).getTime())

          return (
            <button
              type="button"
              key={i}
              onClick={() => { if (!isOutOfBounds) onDateClick(d) }}
              disabled={isOutOfBounds}
              className={cn(
                "h-[30px] text-xs flex items-center justify-center relative transition-colors",
                !isCurrentMonth && "text-gray-300",
                isCurrentMonth && !isSelected && !isInRange && !isOutOfBounds && "text-gray-700 hover:bg-gray-100",
                isInRange && !isSelected && !isOutOfBounds && "bg-blue-50 text-blue-700",
                isSelected && "bg-[#0069B9] !text-white rounded-full z-10",
                isToday && !isSelected && !isOutOfBounds && "font-bold ring-1 ring-blue-400 rounded-full",
                isOutOfBounds && "text-gray-300 cursor-not-allowed line-through opacity-50",
              )}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
