"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import { useTranslation } from "@/hooks/useTranslation"

export interface NameOption {
  name: string
  currency: "USD" | "KHR"
}

/**
 * Inline name autocomplete: the input is the search box; matching contacts
 * (name + currency) drop down below it. Picking one only fills the field — the
 * user still clicks "Search" to run the inquiry. Shared by Business Status and
 * the Sales/Expense Ledgers so the contact-name search behaves identically.
 */
export function NameAutocomplete({
  value,
  onChange,
  onApply,
  options,
  disabled = false,
}: {
  value: string
  onChange: (v: string) => void
  onApply: (v: string) => void
  options: NameOption[]
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDocMouseDown)
    return () => document.removeEventListener("mousedown", onDocMouseDown)
  }, [])

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase()
    // "All" is the no-filter sentinel — show every option rather than filtering by the word.
    const list = !q || q === "all" ? options : options.filter((o) => o.name.toLowerCase().includes(q))
    return list.slice(0, 50)
  }, [options, value])

  // Selecting only fills the field — the user must click "Search" to run the inquiry.
  const pick = (name: string) => {
    onChange(name)
    setOpen(false)
  }

  return (
    <div ref={wrapRef} className="relative w-60">
      <div className="relative">
        <Input
          placeholder={t("reports.common.searchByName")}
          value={value}
          disabled={disabled}
          onChange={(e) => { onChange(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { onApply(value); setOpen(false) }
            else if (e.key === "Escape") setOpen(false)
          }}
          className="w-full pr-8"
        />
        <Search className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      </div>
      {open && !disabled && (
        <ul className="absolute z-50 mt-1 w-full max-h-72 overflow-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg">
          <li
            onMouseDown={(e) => { e.preventDefault(); pick("All") }}
            className="flex cursor-pointer items-center justify-between px-3 py-2 text-sm text-gray-500 hover:bg-gray-50"
          >
            All
          </li>
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-400">No matching contacts.</li>
          ) : (
            matches.map((o, i) => (
              <li
                key={`${o.name}-${o.currency}-${i}`}
                onMouseDown={(e) => { e.preventDefault(); pick(o.name) }}
                className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-gray-800 hover:bg-[#f2f9ff]"
              >
                <span className="truncate">{o.name}</span>
                <span className="shrink-0 text-xs text-gray-500">{o.currency}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
