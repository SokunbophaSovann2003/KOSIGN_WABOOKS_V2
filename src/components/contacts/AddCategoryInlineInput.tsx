"use client"

import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Check, X } from "lucide-react"
import { useCategoryStore } from "@/stores/categoryStore"
import { toast } from "@/lib/ui/app-toast"

interface AddCategoryInlineInputProps {
  onDone: () => void
}

export function AddCategoryInlineInput({ onDone }: AddCategoryInlineInputProps) {
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const { addCategory, categoryExists } = useCategoryStore()

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function handleConfirm() {
    const trimmed = value.trim()
    if (!trimmed) {
      setError("Category name is required")
      return
    }
    if (categoryExists(trimmed)) {
      setError("Category already exists")
      return
    }
    addCategory(trimmed)
    toast.success(`Category "${trimmed}" created`)
    onDone()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault()
      handleConfirm()
    } else if (e.key === "Escape") {
      onDone()
    }
  }

  return (
    <div className="px-2 py-1">
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError("")
          }}
          onKeyDown={handleKeyDown}
          placeholder="Category name..."
          className="text-xs"
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-[30px] w-7 shrink-0 text-green-600 hover:text-green-700 hover:bg-green-50"
          onClick={handleConfirm}
        >
          <Check className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-[30px] w-7 shrink-0 text-gray-400 hover:text-gray-600"
          onClick={onDone}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
      {error && <p className="text-[10px] text-red-500 mt-0.5 pl-1">{error}</p>}
    </div>
  )
}
