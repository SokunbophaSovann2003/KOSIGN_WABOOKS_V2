"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { MiniCalendar } from "@/components/shared/MiniCalendar"

// ─── Single-date field ───
// The app-standard single date picker: a text field showing DD-MM-YYYY with a
// calendar icon that opens the shared MiniCalendar popover (month/year dropdowns
// + prev/next nav + Su–Sa grid + blue-filled selection + ringed today).
//
// The popover renders in a portal with fixed positioning so it is NEVER clipped
// by an `overflow-hidden` ancestor (e.g. dialogs, scroll areas) and flips
// up/left to stay inside the viewport.
//
// Drop-in replacement for <Input type="date">: `value` and `onChange` both speak
// ISO `yyyy-mm-dd` (the same format the native date input emits), so call sites
// keep their existing state untouched. min/max are also ISO.

const POPOVER_W = 304 // 280px calendar + p-3 (12px × 2)
const POPOVER_H = 320 // approx calendar height for flip math
const GAP = 4

function isoToDate(iso?: string): Date | undefined {
  if (!iso) return undefined
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return undefined
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function dateToIso(d: Date): string {
  const yy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yy}-${mm}-${dd}`
}

function isoToDisplay(iso?: string): string {
  const d = isoToDate(iso)
  if (!d) return ""
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  return `${dd}-${mm}-${d.getFullYear()}`
}

interface DatePickerProps {
  /** ISO yyyy-mm-dd, or "" / undefined when empty */
  value?: string
  /** emits ISO yyyy-mm-dd (or "" when cleared) */
  onChange: (value: string) => void
  min?: string
  max?: string
  disabled?: boolean
  placeholder?: string
  className?: string
  id?: string
  /** @deprecated no-op — kept for call-site compatibility. The field never shows a clear control; only the calendar icon. */
  clearable?: boolean
  "aria-label"?: string
}

export function DatePicker({
  value, onChange, min, max, disabled, placeholder = "dd-mm-yyyy",
  className, id, "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const selected = isoToDate(value) ?? null
  const today = new Date()
  const [viewMonth, setViewMonth] = useState((selected ?? today).getMonth())
  const [viewYear, setViewYear] = useState((selected ?? today).getFullYear())

  // Compute a viewport-fixed position for the portal popover, flipping up/left
  // when there isn't room below/right of the trigger.
  const reposition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    let left = r.left
    if (left + POPOVER_W > vw - 8) left = r.right - POPOVER_W // right-align to trigger
    left = Math.max(8, Math.min(left, vw - POPOVER_W - 8))
    let top = r.bottom + GAP
    if (top + POPOVER_H > vh - 8) {
      const above = r.top - POPOVER_H - GAP
      top = above >= 8 ? above : Math.max(8, vh - POPOVER_H - 8)
    }
    setCoords({ top, left })
  }, [])

  // When opening: seed the visible month to the selected date (or today) + position.
  useEffect(() => {
    if (!open) return
    const seed = selected ?? today
    setViewMonth(seed.getMonth())
    setViewYear(seed.getFullYear())
    reposition()
    // re-seed/position only on open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Keep the popover glued to the trigger while open (scroll/resize anywhere).
  useEffect(() => {
    if (!open) return
    const onScrollResize = () => reposition()
    window.addEventListener("scroll", onScrollResize, true)
    window.addEventListener("resize", onScrollResize)
    return () => {
      window.removeEventListener("scroll", onScrollResize, true)
      window.removeEventListener("resize", onScrollResize)
    }
  }, [open, reposition])

  // Close on outside click (trigger + portal popover are both "inside").
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const t = e.target as Node
      if (triggerRef.current?.contains(t)) return
      if (popoverRef.current?.contains(t)) return
      setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  const display = isoToDisplay(value)

  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          "flex h-[30px] w-full items-center rounded-[5px] border bg-transparent pl-[10px] pr-[8px] text-[14px] shadow-xs transition-colors text-left",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:opacity-50",
          open ? "border-[#0069B9] ring-1 ring-[#0069B9]" : "border-[#ECEFF1]"
        )}
      >
        <span className={cn("flex-1 truncate", !display && "text-muted-foreground")}>
          {display || placeholder}
        </span>
        <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" strokeWidth={1.75} />
      </button>

      {open && !disabled && coords && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            // pointerEvents:auto re-enables clicks: Radix modal dialogs set
            // pointer-events:none on <body>, which would otherwise make this
            // body-portaled popover non-interactive to real mouse clicks.
            style={{ position: "fixed", top: coords.top, left: coords.left, pointerEvents: "auto" }}
            className="bg-white border border-gray-200 rounded-lg shadow-xl z-[200] p-3"
          >
            <MiniCalendar
              year={viewYear}
              month={viewMonth}
              onYearChange={setViewYear}
              onMonthChange={setViewMonth}
              from={selected}
              to={null}
              onDateClick={(d) => { onChange(dateToIso(d)); setOpen(false) }}
              today={today}
              minDate={isoToDate(min)}
              maxDate={isoToDate(max)}
            />
          </div>,
          document.body
        )}
    </div>
  )
}
