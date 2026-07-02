"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { mockItems, type Item } from "@/lib/mockData/items.mock"

interface ItemComboboxProps {
  value?: string
  onSelect: (item: Item) => void
  onTextChange?: (value: string) => void
  placeholder?: string
  className?: string
}

/**
 * Item picker shaped like the contact name search (see ContactCombobox): the field
 * itself is the search box (magnifier on the right) and matching items drop down
 * below it. Typing filters the list and also flows through `onTextChange` so a
 * free-typed item description is still allowed; picking an item fills the row.
 */
export function ItemCombobox({ value, onSelect, onTextChange, placeholder = "Select item", className }: ItemComboboxProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // Dropdown is rendered in a portal with fixed positioning so it escapes any
  // ancestor `overflow` clip (e.g. the scrollable line-items region). Position +
  // max height are measured from the input wrapper each time it opens / scrolls.
  // `target` keeps the portal *inside* the dialog so Radix's scroll-lock still
  // permits wheel scrolling within the list.
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const [target, setTarget] = useState<HTMLElement | null>(null)

  const activeItems = mockItems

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

  const matches = useMemo(() => {
    const q = (value ?? "").trim().toLowerCase()
    if (!q) return activeItems
    return activeItems.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.specification.toLowerCase().includes(q)
    )
  }, [activeItems, value])

  const pick = (i: Item) => {
    onSelect(i)
    setOpen(false)
  }

  return (
    <div ref={wrapRef} className={cn("relative w-full", className)}>
      <div className="relative">
        <Input
          placeholder={placeholder}
          value={value || ""}
          onChange={(e) => { onTextChange?.(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false) }}
          className="w-full pr-8 text-[13px]"
          style={{
            fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
            color: "#494949",
          }}
        />
        <Search className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      </div>
      {open && pos && target && createPortal(
        <ul
          ref={listRef}
          className="absolute z-[60] overflow-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg"
          style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          // Keep pointer events from bubbling out so Radix's "interact outside"
          // handler doesn't close the modal when a result is clicked.
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-400">No items found.</li>
          ) : (
            matches.map((i) => (
              <li
                key={i.id}
                onMouseDown={(e) => { e.preventDefault(); pick(i) }}
                className="flex cursor-pointer items-center px-3 py-2 hover:bg-[#f2f9ff]"
              >
                <span
                  className="truncate"
                  style={{
                    color: "#494949",
                    fontSize: "13px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  }}
                >
                  {i.name}
                </span>
              </li>
            ))
          )}
        </ul>,
        target
      )}
    </div>
  )
}
