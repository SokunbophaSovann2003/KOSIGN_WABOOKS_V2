"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface SplitButtonOption {
  label: string
  onClick: () => void
  icon?: React.ReactNode
}

interface SplitButtonProps {
  options: SplitButtonOption[]
  className?: string
  primaryLabel?: string
  primaryIcon?: React.ReactNode
}

export function SplitButton({ options, className, primaryLabel, primaryIcon }: SplitButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  if (options.length === 0) return null
  const primary = options[0]

  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      <Button
        size="sm"
        className="bg-[#0069B9] hover:bg-[#0057A0] rounded-r-none !text-white hover:!text-white"
        onClick={primary.onClick}
      >
        {primaryIcon ?? primary.icon}
        {primaryLabel ?? primary.label}
      </Button>
      <Button
        size="sm"
        className="bg-[#0069B9] hover:bg-[#0057A0] rounded-l-none border-l border-blue-400 px-2 !text-white hover:!text-white"
        onClick={() => setIsOpen(!isOpen)}
      >
        <ChevronDown className="h-4 w-4" />
      </Button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-gray-200 rounded-md shadow-lg z-50 py-1">
          {options.map((opt, idx) => (
            <button
              key={idx}
              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              onClick={() => {
                opt.onClick()
                setIsOpen(false)
              }}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
