"use client"

import { useState } from "react"
import { CalendarIcon, ChevronDown } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { FeedItem } from "@/lib/utils/boardFeed"

export type DateRangeKey = "30d" | "90d" | "180d" | "manual"

export interface DateFilterValue {
  range: DateRangeKey
  startDate?: Date
  endDate?: Date
}

const OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 90 Days" },
  { key: "180d", label: "Last 180 Days" },
  { key: "manual", label: "Enter Manually" },
]

const DAYS_BY_RANGE: Record<Exclude<DateRangeKey, "manual">, number> = {
  "30d": 30,
  "90d": 90,
  "180d": 180,
}

export function filterByRange(items: FeedItem[], value: DateFilterValue): FeedItem[] {
  if (value.range === "manual") {
    // Wait for user to pick both ends; otherwise show everything so the feed
    // doesn't appear empty just from toggling into Manual mode.
    if (!value.startDate || !value.endDate) return items
    const start = value.startDate.getTime()
    const end = endOfDay(value.endDate).getTime()
    return items.filter((i) => i.sortKey >= start && i.sortKey <= end)
  }
  const cutoff = Date.now() - DAYS_BY_RANGE[value.range] * 24 * 60 * 60 * 1000
  return items.filter((i) => i.sortKey >= cutoff)
}

function endOfDay(d: Date): Date {
  const c = new Date(d)
  c.setHours(23, 59, 59, 999)
  return c
}

export function DateRangeFilter({
  value,
  onChange,
}: {
  value: DateFilterValue
  onChange: (v: DateFilterValue) => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const current = OPTIONS.find((o) => o.key === value.range) ?? OPTIONS[0]
  const isManual = value.range === "manual"

  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2 pl-[10px] pr-[8px] h-[30px] text-[14px] border border-[#ECEFF1] rounded-[5px] bg-white hover:border-gray-300 min-w-[160px] justify-between font-medium"
        >
          <span>{current.label}</span>
          <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
        </button>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
            <div className="absolute left-0 top-full mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[180px] py-1">
              {OPTIONS.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => {
                    onChange({ ...value, range: o.key })
                    setMenuOpen(false)
                  }}
                  className={cn(
                    "block w-full text-left px-3 py-2 text-sm hover:bg-gray-50",
                    value.range === o.key && "text-blue-600 font-semibold",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {isManual && (
        <div className="flex items-center gap-3">
          <DatePickerInput
            value={value.startDate}
            onChange={(d) => onChange({ ...value, startDate: d })}
          />
          <span className="text-gray-400">—</span>
          <DatePickerInput
            value={value.endDate}
            onChange={(d) => onChange({ ...value, endDate: d })}
          />
        </div>
      )}
    </div>
  )
}

function DatePickerInput({
  value,
  onChange,
}: {
  value?: Date
  onChange: (d?: Date) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 pl-[10px] pr-[8px] h-[30px] text-[14px] border border-[#ECEFF1] rounded-[5px] bg-white hover:border-gray-300 min-w-[140px] justify-between font-medium"
        >
          <span className={cn(!value && "text-gray-400")}>
            {value ? format(value, "dd-MM-yyyy") : "dd-mm-yyyy"}
          </span>
          <CalendarIcon className="h-3.5 w-3.5 text-gray-500" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(d) => {
            onChange(d ?? undefined)
            setOpen(false)
          }}
          captionLayout="dropdown"
          startMonth={new Date(2000, 0)}
          endMonth={new Date(2100, 11)}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}
