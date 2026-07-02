"use client"

import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Check, X } from "lucide-react"
import { useCategoryStore } from "@/stores/categoryStore"
import { toast } from "@/lib/ui/app-toast"

interface RenameCategoryInlineInputProps {
  categoryId: string
  currentName: string
  onDone: () => void
}

export function RenameCategoryInlineInput({
  categoryId,
  currentName,
  onDone,
}: RenameCategoryInlineInputProps) {
  const [value, setValue] = useState(currentName)
  const [error, setError] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const { renameCategory, categoryExists } = useCategoryStore()

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  function handleConfirm() {
    const trimmed = value.trim()
    if (!trimmed) {
      setError("Category name is required")
      return
    }
    if (trimmed.toLowerCase() !== currentName.toLowerCase() && categoryExists(trimmed)) {
      setError("Category already exists")
      return
    }
    renameCategory(categoryId, trimmed)
    toast.success(`Category renamed to "${trimmed}"`)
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
    <div className="px-2 py-0.5">
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError("")
          }}
          onKeyDown={handleKeyDown}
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
