"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Search, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

export interface SearchSelectOption {
  /** Stored value (an id, code, or — in free-text mode — the raw string). */
  value: string
  /** Primary text shown in the row and in the field once selected. */
  label: string
  /** Optional muted second line under the label. */
  subtitle?: string
  /** Optional right-aligned detail (e.g. currency). */
  detail?: string
  /** Extra text folded into the search match (codes, alt names, etc.). */
  keywords?: string
}

interface SearchSelectProps {
  value?: string
  onChange: (value: string) => void
  options: SearchSelectOption[]
  placeholder?: string
  emptyText?: string
  /**
   * When true the field doubles as a free-text input: every keystroke flows to
   * `onChange` and the field shows the raw value (like the item picker). When
   * false the field is selection-only — it shows the chosen option's label and
   * typing only filters (like the contact-name picker).
   */
  allowFreeText?: boolean
  disabled?: boolean
  className?: string
  triggerClassName?: string
  /** Trailing icon: "search" magnifier (default) or "chevron" dropdown indicator. */
  icon?: "search" | "chevron"
  /** Label to show when `value` is set but isn't in `options` (legacy/seed records). */
  fallbackLabel?: string
}

/**
 * Shared "search-to-select" picker — the single concept behind the contact-name
 * and item pickers: the field *itself* is the search box (magnifier on the right)
 * and matching options drop down directly below it. Typing filters; picking fills
 * the field. The dropdown is portaled with fixed positioning so it escapes any
 * ancestor `overflow` clip and, inside a dialog, stays scrollable under Radix's
 * scroll-lock.
 */
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  emptyText = "No results found.",
  allowFreeText = false,
  disabled = false,
  className,
  triggerClassName,
  fallbackLabel,
  icon = "search",
}: SearchSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const [target, setTarget] = useState<HTMLElement | null>(null)

  const selected = options.find((o) => o.value === value)
  const selectedLabel = selected ? selected.label : value ? (allowFreeText ? value : fallbackLabel ?? "") : ""

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      const t = e.target as Node
      const inWrap = wrapRef.current?.contains(t)
      const inList = listRef.current?.contains(t)
      if (!inWrap && !inList) setOpen(false)
    }
    document.addEventListener("mousedown", onDocMouseDown)
    return () => document.removeEventListener("mousedown", onDocMouseDown)
  }, [])

  // Measure the input and place the portaled dropdown right below it; keep it in
  // sync while open as the page/containers scroll or the window resizes.
  useLayoutEffect(() => {
    if (!open) {
      setPos(null)
      return
    }
    const dialog = wrapRef.current?.closest('[role="dialog"]') as HTMLElement | null
    setTarget(dialog ?? document.body)
    const place = () => {
      const el = wrapRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const host = (dialog ?? document.body).getBoundingClientRect()
      const top = r.bottom + 4 - host.top
      const left = r.left - host.left
      const bottomBound = (dialog ? dialog.getBoundingClientRect().bottom : window.innerHeight) - 8
      const maxHeight = Math.max(96, Math.min(240, bottomBound - (r.bottom + 4)))
      setPos({ top, left, width: r.width, maxHeight })
    }
    place()
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [open])

  // In free-text mode the field value *is* the query; otherwise the live query is
  // tracked separately so the selected label stays visible when the field is idle.
  const effectiveQuery = allowFreeText ? value ?? "" : query
  const matches = useMemo(() => {
    const q = effectiveQuery.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subtitle ?? "").toLowerCase().includes(q) ||
        (o.keywords ?? "").toLowerCase().includes(q)
    )
  }, [options, effectiveQuery])

  const pick = (o: SearchSelectOption) => {
    onChange(o.value)
    setQuery("")
    setOpen(false)
  }

  // Free-text: show the raw value and stream keystrokes to onChange. Selection:
  // show the live query while open, otherwise the selected option's label.
  const inputValue = allowFreeText ? value ?? "" : open ? query : selectedLabel

  return (
    <div ref={wrapRef} className={cn("relative w-full", className)}>
      <div className="relative">
        <Input
          placeholder={placeholder}
          value={inputValue}
          disabled={disabled}
          onChange={(e) => {
            if (allowFreeText) onChange(e.target.value)
            else setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => { if (!allowFreeText) setQuery(""); setOpen(true) }}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false) }}
          className={cn("w-full pr-8 text-[13px]", triggerClassName)}
          style={{
            fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
            color: "#494949",
          }}
        />
        {icon === "chevron"
          ? <ChevronDown className={cn("pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 transition-transform", open && "rotate-180")} />
          : <Search className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />}
      </div>
      {open && pos && target && createPortal(
        <ul
          ref={listRef}
          className="absolute z-[60] overflow-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg"
          style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          // Stop pointer events bubbling so Radix's "interact outside" doesn't close
          // an enclosing dialog when a result is clicked.
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-400">{emptyText}</li>
          ) : (
            matches.map((o) => (
              <li
                key={o.value}
                onMouseDown={(e) => { e.preventDefault(); pick(o) }}
                className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 hover:bg-[#f2f9ff]"
              >
                <span className="flex min-w-0 flex-col">
                  <span
                    className="truncate"
                    style={{
                      color: "#494949",
                      fontSize: "13px",
                      fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                    }}
                  >
                    {o.label}
                  </span>
                  {o.subtitle && (
                    <span className="truncate text-[11px] text-gray-500">{o.subtitle}</span>
                  )}
                </span>
                {o.detail && (
                  <span
                    className="shrink-0 text-gray-500"
                    style={{
                      fontSize: "13px",
                      fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                    }}
                  >
                    {o.detail}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>,
        target
      )}
    </div>
  )
}
