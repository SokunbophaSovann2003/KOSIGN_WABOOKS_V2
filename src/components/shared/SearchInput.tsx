"use client"

import { Search, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useDebounce } from "@/hooks/useDebounce"
import { useState, useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

interface SearchInputProps {
  placeholder?: string
  onSearch: (value: string) => void
  className?: string
  delay?: number
  initialValue?: string
}

export function SearchInput({
  placeholder = "Search...",
  onSearch,
  className,
  delay = 300,
  initialValue = "",
}: SearchInputProps) {
  const [value, setValue] = useState(initialValue)
  const debouncedValue = useDebounce(value, delay)
  const isFirstRunRef = useRef(true)
  const prevInitialRef = useRef(initialValue)

  // Sync to a new `initialValue` from the parent (e.g. after persisted state hydrates),
  // but only if the user hasn't started editing — otherwise we'd clobber their input.
  useEffect(() => {
    if (prevInitialRef.current !== initialValue) {
      setValue((prev) => (prev === prevInitialRef.current ? initialValue : prev))
      prevInitialRef.current = initialValue
    }
  }, [initialValue])

  useEffect(() => {
    if (isFirstRunRef.current) {
      isFirstRunRef.current = false
      if (debouncedValue === initialValue) return
    }
    onSearch(debouncedValue)
  }, [debouncedValue, initialValue, onSearch])

  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="pl-9 pr-8"
      />
      {value && (
        <button
          onClick={() => setValue("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
