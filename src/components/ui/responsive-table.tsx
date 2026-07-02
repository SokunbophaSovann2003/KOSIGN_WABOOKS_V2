"use client"

import { useRef, useState, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"

interface ResponsiveTableProps {
  children: React.ReactNode
  className?: string
}

/**
 * Wraps a <table> in a horizontally scrollable container with:
 * - overflow-x-auto for horizontal scroll
 * - min-w-max on the inner table (via children)
 * - Right-edge fade shadow-sm when more content is available
 * - Touch scroll support
 *
 * Usage:
 *   <ResponsiveTable>
 *     <table className="min-w-max ...">...</table>
 *   </ResponsiveTable>
 */
export function ResponsiveTable({ children, className }: ResponsiveTableProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const hasMore =
      el.scrollWidth > el.clientWidth &&
      el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    setCanScrollRight(hasMore)
  }, [])

  useEffect(() => {
    checkScroll()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener("scroll", checkScroll, { passive: true })
    const ro = new ResizeObserver(checkScroll)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", checkScroll)
      ro.disconnect()
    }
  }, [checkScroll])

  return (
    <div className={cn("relative rounded-md border bg-white overflow-hidden", className)}>
      <div
        ref={scrollRef}
        className="overflow-x-auto"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {children}
      </div>
    </div>
  )
}
