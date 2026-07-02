"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { listContactsSync } from "@/lib/api/contacts"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import type { Contact } from "@/types/contact.types"

interface ContactComboboxProps {
  value?: string
  onSelect: (contact: Contact) => void
  placeholder?: string
  className?: string
  excludeDeleted?: boolean
  triggerClassName?: string
  /** Label to display when `value` is set but the contact isn't in the list (e.g. legacy/seed records). */
  fallbackLabel?: string
}

/**
 * Contact picker shaped like the Business Status name search: the field itself is
 * the search box (magnifier on the right) and matching contacts (name + currency)
 * drop down below it. Typing filters; picking a contact fills the field.
 */
export function ContactCombobox({
  value,
  onSelect,
  placeholder = "Select contact...",
  className,
  excludeDeleted = true,
  triggerClassName,
  fallbackLabel,
}: ContactComboboxProps) {
  const showInactiveContacts = useInvoiceSettingsStore((s) => s.showInactiveContacts)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // Dropdown is rendered in a portal with fixed positioning so it escapes any
  // ancestor `overflow` clip (e.g. the 270px scroll region in the balance-forwarding
  // table). Position + max height are measured from the input wrapper each time it
  // opens / scrolls. `maxHeight` is bounded by the enclosing dialog (when inside one)
  // so the list never spills past the modal; `target` keeps the portal *inside* the
  // dialog so Radix's scroll-lock still permits wheel scrolling within the list.
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const [target, setTarget] = useState<HTMLElement | null>(null)

  const contacts = useMemo(
    () => {
      const all = listContactsSync({ includeDeleted: !excludeDeleted })
      if (showInactiveContacts) return all
      // Hide inactive contacts unless one is the currently-selected value (so the field label still resolves).
      return all.filter((c) => c.status === "active" || c.id === value)
    },
    // Re-read on every open so newly created contacts appear without a remount.
    [excludeDeleted, open, showInactiveContacts, value]
  )

  const selected = contacts.find((c) => c.id === value)
  // When the id isn't in the list (legacy/seed records), still show its stored name.
  const selectedLabel = selected ? selected.displayName : value && fallbackLabel ? fallbackLabel : ""

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node
      const inWrap = wrapRef.current?.contains(target)
      const inList = listRef.current?.contains(target)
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
    // Portal into the enclosing dialog (so Radix's scroll-lock allows scrolling the
    // list); fall back to <body> when used outside a dialog.
    const dialog = wrapRef.current?.closest('[role="dialog"]') as HTMLElement | null
    setTarget(dialog ?? document.body)
    const place = () => {
      const el = wrapRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      // Position relative to the portal target's box: a dialog is a containing block
      // for positioned descendants, so absolute coords are measured from its top-left
      // (for <body> the rect origin reflects page scroll). maxHeight is a height, so it
      // stays in viewport pixels — bounded by the dialog (or viewport) with an 8px gap.
      const host = (dialog ?? document.body).getBoundingClientRect()
      const top = r.bottom + 4 - host.top
      const left = r.left - host.left
      const bottomBound = (dialog ? dialog.getBoundingClientRect().bottom : window.innerHeight) - 8
      const maxHeight = Math.max(96, Math.min(200, bottomBound - (r.bottom + 4)))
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
    const q = query.trim().toLowerCase()
    if (!q) return contacts
    return contacts.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.companyNameEn.toLowerCase().includes(q) ||
        (c.taxId ?? "").toLowerCase().includes(q)
    )
  }, [contacts, query])

  const pick = (c: Contact) => {
    onSelect(c)
    setQuery("")
    setOpen(false)
  }

  // Show the live query while searching; otherwise show the selected contact's name.
  const inputValue = open ? query : selectedLabel

  return (
    <div ref={wrapRef} className={cn("relative w-full", className)}>
      <div className="relative">
        <Input
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => { setQuery(""); setOpen(true) }}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false) }}
          className={cn("w-full pr-8 text-[13px]", triggerClassName)}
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
            <li className="px-3 py-2 text-sm text-gray-400">No contacts found.</li>
          ) : (
            matches.map((c) => (
              <li
                key={c.id}
                onMouseDown={(e) => { e.preventDefault(); pick(c) }}
                className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 hover:bg-[#f2f9ff]"
              >
                <span
                  className="truncate"
                  style={{
                    color: "#494949",
                    fontSize: "13px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  }}
                >
                  {c.displayName}
                </span>
                <span
                  className="shrink-0 text-gray-500"
                  style={{
                    fontSize: "13px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                  }}
                >
                  {c.currency}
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
