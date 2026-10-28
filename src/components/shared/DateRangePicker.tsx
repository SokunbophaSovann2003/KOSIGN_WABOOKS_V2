"use client"

import { useState, useRef, useEffect } from "react"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import type { DateRange } from "@/types/common"

interface DateRangePickerProps {
  dateRange: DateRange
  onDateRangeChange: (range: DateRange) => void
  className?: string
}

type PickerMode = "from" | "to" | "range" | null

export function DateRangePicker({
  dateRange,
  onDateRangeChange,
  className,
}: DateRangePickerProps) {
  const [mode, setMode] = useState<PickerMode>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setMode(null)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  const fromLabel = dateRange.from ? format(dateRange.from, "dd-MM-yyyy") : "Start"
  const toLabel = dateRange.to ? format(dateRange.to, "dd-MM-yyyy") : "End"

  return (
    <div ref={ref} className={cn("relative inline-flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => setMode(mode === "from" ? null : "from")}
        className={cn(
          "h-[30px] pl-[10px] pr-[8px] text-[14px] border rounded-[5px] bg-white hover:bg-gray-50 text-gray-900 min-w-[110px] text-left overflow-hidden",
          mode === "from" ? "border-[#0069B9] ring-1 ring-[#0069B9]" : "border-[#ECEFF1]"
        )}
      >
        {fromLabel}
      </button>
      <span className="text-gray-600 text-[14px] select-none">~</span>
      <button
        type="button"
        onClick={() => setMode(mode === "to" ? null : "to")}
        className={cn(
          "h-[30px] pl-[10px] pr-[8px] text-[14px] border rounded-[5px] bg-white hover:bg-gray-50 text-gray-900 min-w-[110px] text-left overflow-hidden",
          mode === "to" ? "border-[#0069B9] ring-1 ring-[#0069B9]" : "border-[#ECEFF1]"
        )}
      >
        {toLabel}
      </button>
      <button
        type="button"
        onClick={() => setMode(mode === "range" ? null : "range")}
        className="text-gray-600 hover:text-[#0069B9] transition-colors"
        aria-label="Open range picker"
        title="Open range picker"
      >
        <CalendarIcon className="h-5 w-5" strokeWidth={1.75} />
      </button>

      {mode === "from" && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[100] p-1">
          <Calendar
            mode="single"
            selected={dateRange.from}
            onSelect={(d) => {
              if (!d) return
              const newTo = dateRange.to && d > dateRange.to ? d : dateRange.to
              onDateRangeChange({ from: d, to: newTo })
              setMode(null)
            }}
            disabled={dateRange.to ? { after: dateRange.to } : undefined}
            captionLayout="dropdown"
            startMonth={new Date(2000, 0)}
            endMonth={new Date(2100, 11)}
            initialFocus
          />
        </div>
      )}

      {mode === "to" && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[100] p-1">
          <Calendar
            mode="single"
            selected={dateRange.to}
            onSelect={(d) => {
              if (!d) return
              const newFrom = dateRange.from && d < dateRange.from ? d : dateRange.from
              onDateRangeChange({ from: newFrom, to: d })
              setMode(null)
            }}
            disabled={dateRange.from ? { before: dateRange.from } : undefined}
            captionLayout="dropdown"
            startMonth={new Date(2000, 0)}
            endMonth={new Date(2100, 11)}
            initialFocus
          />
        </div>
      )}

      {mode === "range" && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[100] p-1">
          <Calendar
            mode="range"
            selected={{ from: dateRange.from, to: dateRange.to }}
            onSelect={(range) => {
              onDateRangeChange({ from: range?.from, to: range?.to })
              if (range?.from && range?.to) setMode(null)
            }}
            numberOfMonths={2}
            captionLayout="dropdown"
            startMonth={new Date(2000, 0)}
            endMonth={new Date(2100, 11)}
            initialFocus
          />
        </div>
      )}
    </div>
  )
}
