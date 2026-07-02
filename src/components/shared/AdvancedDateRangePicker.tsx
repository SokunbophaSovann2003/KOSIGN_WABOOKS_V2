"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarIcon, ChevronLeft, ChevronRight, ArrowRight, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import {
  MiniCalendar, MONTHS, fmt, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
} from "@/components/shared/MiniCalendar"

// ─── Main Component ───
interface AdvancedDateRangePickerProps {
  from: Date | undefined
  to: Date | undefined
  onApply: (from: Date, to: Date) => void
  className?: string
}

export function AdvancedDateRangePicker({ from: initFrom, to: initTo, onApply, className }: AdvancedDateRangePickerProps) {
  const { t } = useTranslation()
  const today = new Date()
  // pickerMode controls which popover is shown:
  //  - "range":  full range picker with presets (triggered by calendar icon)
  //  - "from" / "to": simple single-date picker for the from/to input
  //  - null:     all popovers closed
  const [pickerMode, setPickerMode] = useState<"range" | "from" | "to" | null>(null)
  const isOpen = pickerMode === "range"
  const setIsOpen = (open: boolean) => setPickerMode(open ? "range" : null)
  const [tempFrom, setTempFrom] = useState<Date | null>(initFrom ?? null)
  const [tempTo, setTempTo] = useState<Date | null>(initTo ?? null)
  // Local state for the simple single-date popover (separate from range picker temp state)
  const [singleMonth, setSingleMonth] = useState(today.getMonth())
  const [singleYear, setSingleYear] = useState(today.getFullYear())
  const [selectStep, setSelectStep] = useState<"from" | "to">("from")
  const [displayYear, setDisplayYear] = useState(today.getFullYear())
  const [leftMonth, setLeftMonth] = useState(initFrom ? initFrom.getMonth() : today.getMonth() - 1 < 0 ? 11 : today.getMonth() - 1)
  const [leftYear, setLeftYear] = useState(initFrom ? initFrom.getFullYear() : today.getMonth() - 1 < 0 ? today.getFullYear() - 1 : today.getFullYear())
  const [rightMonth, setRightMonth] = useState(initTo ? initTo.getMonth() : today.getMonth())
  const [rightYear, setRightYear] = useState(initTo ? initTo.getFullYear() : today.getFullYear())
  const [activePreset, setActivePreset] = useState<string | null>(null)
  const [popupAlign, setPopupAlign] = useState<"left" | "right">("left")
  const ref = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)

  // Adjust popup position to stay within viewport
  useEffect(() => {
    if (!isOpen || !ref.current) return
    const trigger = ref.current.getBoundingClientRect()
    const popupWidth = 700
    // If popup would overflow right edge, align to right instead
    if (trigger.left + popupWidth > window.innerWidth - 16) {
      setPopupAlign("right")
    } else {
      setPopupAlign("left")
    }
  }, [isOpen])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setPickerMode(null)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  function openSingle(which: "from" | "to") {
    const seed = which === "from" ? (initFrom ?? today) : (initTo ?? today)
    setSingleMonth(seed.getMonth())
    setSingleYear(seed.getFullYear())
    setPickerMode(which)
  }

  function handleSingleDateClick(d: Date) {
    if (pickerMode === "from") {
      const to = initTo ?? d
      // Auto-correct if user picks a from date after the current to date
      const newTo = d > to ? d : to
      onApply(d, newTo)
    } else if (pickerMode === "to") {
      const from = initFrom ?? d
      const newFrom = d < from ? d : from
      onApply(newFrom, d)
    }
    setPickerMode(null)
  }

  function setRange(f: Date, t: Date, preset?: string) {
    setTempFrom(f)
    setTempTo(t)
    setSelectStep("from")
    setLeftYear(f.getFullYear())
    setLeftMonth(f.getMonth())
    setRightYear(t.getFullYear())
    setRightMonth(t.getMonth())
    setActivePreset(preset ?? null)
  }

  function handleDateClick(d: Date) {
    setActivePreset(null)
    if (selectStep === "from") {
      setTempFrom(d)
      setTempTo(null)
      setSelectStep("to")
    } else {
      if (tempFrom && d < tempFrom) {
        setTempTo(tempFrom)
        setTempFrom(d)
      } else {
        setTempTo(d)
      }
      setSelectStep("from")
    }
  }

  function handleApply() {
    if (tempFrom && tempTo) {
      onApply(tempFrom, tempTo)
    }
    setIsOpen(false)
  }

  const handleYearNav = useCallback((delta: number) => {
    setDisplayYear((y) => y + delta)
  }, [])

  // Quick presets
  const y = displayYear
  const presets1 = [
    { label: t("common.today"), fn: () => setRange(today, today, "Today") },
    { label: t("common.yesterday"), fn: () => { const d = new Date(today); d.setDate(d.getDate() - 1); setRange(d, d, "Yesterday") } },
    { label: t("common.thisWeek"), fn: () => setRange(startOfWeek(today), endOfWeek(today), "This Week") },
    { label: t("common.lastWeek"), fn: () => { const s = startOfWeek(today); s.setDate(s.getDate() - 7); const e = new Date(s); e.setDate(e.getDate() + 6); setRange(s, e, "Last Week") } },
    { label: t("common.thisMonth"), fn: () => setRange(startOfMonth(y, today.getMonth()), endOfMonth(y, today.getMonth()), "This Month") },
    { label: t("common.lastMonth"), fn: () => { const m = today.getMonth() === 0 ? 11 : today.getMonth() - 1; const yr = today.getMonth() === 0 ? y - 1 : y; setRange(startOfMonth(yr, m), endOfMonth(yr, m), "Last Month") } },
    { label: t("common.thisYear"), fn: () => setRange(new Date(y, 0, 1), new Date(y, 11, 31), "This Year") },
    { label: "Last 365 Days", fn: () => { const s = new Date(today); s.setDate(s.getDate() - 364); setRange(s, today, "Last 365 Days") } },
  ]
  const presets2 = [
    { label: "1st Half", fn: () => setRange(new Date(y, 0, 1), new Date(y, 5, 30), "1st Half") },
    { label: "2nd Half", fn: () => setRange(new Date(y, 6, 1), new Date(y, 11, 31), "2nd Half") },
    { label: "Q1", fn: () => setRange(new Date(y, 0, 1), new Date(y, 2, 31), "Q1") },
    { label: "Q2", fn: () => setRange(new Date(y, 3, 1), new Date(y, 5, 30), "Q2") },
    { label: "Q3", fn: () => setRange(new Date(y, 6, 1), new Date(y, 8, 30), "Q3") },
    { label: "Q4", fn: () => setRange(new Date(y, 9, 1), new Date(y, 11, 31), "Q4") },
    { label: "By Today", fn: () => setRange(new Date(y, 0, 1), today, "By Today") },
  ]
  const monthPresets = MONTHS.map((label, i) => ({
    label,
    fn: () => setRange(startOfMonth(y, i), endOfMonth(y, i), label),
  }))

  const displayFrom = tempFrom ? fmt(tempFrom) : t("common.start")
  const displayTo = tempTo ? fmt(tempTo) : t("common.end")
  const fromLabel = initFrom ? fmt(initFrom) : t("common.start")
  const toLabel = initTo ? fmt(initTo) : t("common.end")

  return (
    <div ref={ref} className={cn("relative inline-flex items-center gap-2", className)}>
      {/* Trigger — V1: two date inputs with ~ between + bare calendar icon */}
      <button
        type="button"
        onClick={() => openSingle("from")}
        className={cn(
          "h-[30px] w-[100px] px-[4px] text-[14px] border rounded-[5px] bg-white hover:bg-gray-50 text-gray-900 text-center overflow-hidden",
          pickerMode === "from" ? "border-[#0069B9] ring-1 ring-[#0069B9]" : "border-[#ECEFF1]"
        )}
      >
        {fromLabel}
      </button>
      <span className="text-gray-600 text-[14px] select-none">~</span>
      <button
        type="button"
        onClick={() => openSingle("to")}
        className={cn(
          "h-[30px] w-[100px] px-[4px] text-[14px] border rounded-[5px] bg-white hover:bg-gray-50 text-gray-900 text-center overflow-hidden",
          pickerMode === "to" ? "border-[#0069B9] ring-1 ring-[#0069B9]" : "border-[#ECEFF1]"
        )}
      >
        {toLabel}
      </button>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="text-gray-600 hover:text-[#0069B9] transition-colors"
        title="Open range picker"
        aria-label="Open range picker"
      >
        <CalendarIcon className="h-5 w-5" strokeWidth={1.75} />
      </button>

      {/* Single-date popover */}
      {(pickerMode === "from" || pickerMode === "to") && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[100] p-3">
          <MiniCalendar
            year={singleYear}
            month={singleMonth}
            onYearChange={setSingleYear}
            onMonthChange={setSingleMonth}
            from={pickerMode === "from" ? initFrom ?? null : null}
            to={pickerMode === "to" ? initTo ?? null : null}
            onDateClick={handleSingleDateClick}
            today={today}
            // Validation: from-date can't be after to-date, to-date can't be before from-date
            minDate={pickerMode === "to" ? initFrom : undefined}
            maxDate={pickerMode === "from" ? initTo : undefined}
          />
        </div>
      )}

      {/* Range Popup */}
      {isOpen && (
        <div
          ref={popupRef}
          className={cn(
            "absolute top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-[100] w-[700px]",
            popupAlign === "right" ? "right-0" : "left-0"
          )}
          style={{ maxWidth: "calc(100vw - 32px)" }}
        >
          {/* Year nav + range display */}
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500">Year</span>
              <button onClick={() => handleYearNav(-1)} className="p-1 rounded hover:bg-gray-100">
                <ChevronLeft className="h-3.5 w-3.5 text-gray-500" />
              </button>
              <span className="text-[13px] font-semibold text-gray-800 min-w-[40px] text-center">{displayYear}</span>
              <button onClick={() => handleYearNav(1)} className="p-1 rounded hover:bg-gray-100">
                <ChevronRight className="h-3.5 w-3.5 text-gray-500" />
              </button>
            </div>
            <span className="text-[13px] text-gray-600">
              {displayFrom} <span className="text-gray-400 mx-1">~</span> {displayTo}
            </span>
          </div>

          {/* Quick presets */}
          <div className="px-4 py-3 border-b space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {presets1.map((p) => (
                <button
                  key={p.label}
                  onClick={p.fn}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-md border transition-colors",
                    activePreset === p.label
                      ? "bg-[#0069B9] !text-white border-[#0069B9]"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets2.map((p) => (
                <button
                  key={p.label}
                  onClick={p.fn}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-md border transition-colors",
                    activePreset === p.label
                      ? "bg-[#0069B9] !text-white border-[#0069B9]"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {monthPresets.map((p) => (
                <button
                  key={p.label}
                  onClick={p.fn}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-md border transition-colors",
                    activePreset === p.label
                      ? "bg-[#0069B9] !text-white border-[#0069B9]"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dual calendars */}
          <div className="flex items-start justify-center gap-4 px-4 py-4">
            <MiniCalendar
              year={leftYear}
              month={leftMonth}
              onYearChange={setLeftYear}
              onMonthChange={setLeftMonth}
              from={tempFrom}
              to={tempTo}
              onDateClick={handleDateClick}
              today={today}
            />
            <div className="flex items-center pt-24">
              <ArrowRight className="h-4 w-4 text-gray-300" />
            </div>
            <MiniCalendar
              year={rightYear}
              month={rightMonth}
              onYearChange={setRightYear}
              onMonthChange={setRightMonth}
              from={tempFrom}
              to={tempTo}
              onDateClick={handleDateClick}
              today={today}
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <div className="flex items-center gap-2">
              <Checkbox id="save-filters" />
              <label htmlFor="save-filters" className="text-xs text-gray-500 cursor-pointer">
                Save my filters
              </label>
              <Info className="h-3 w-3 text-gray-400" />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                size="sm"
                className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
                onClick={handleApply}
                disabled={!tempFrom || !tempTo}
              >
                {t("common.apply")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
