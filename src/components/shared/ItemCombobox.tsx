"use client"

import { useState, useRef } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"
import { mockItems, type Item } from "@/lib/mockData/items.mock"

interface ItemComboboxProps {
  value?: string
  onSelect: (item: Item) => void
  onTextChange?: (value: string) => void
  placeholder?: string
  className?: string
}

export function ItemCombobox({ value, onSelect, onTextChange, placeholder = "Select item", className }: ItemComboboxProps) {
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const activeItems = mockItems

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn("relative", className)}>
        <Input
          ref={inputRef}
          value={value || ""}
          placeholder={placeholder}
          onChange={(e) => onTextChange?.(e.target.value)}
          className="pr-7"
        />
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Open items list"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 inline-flex items-center justify-center text-gray-400 hover:text-gray-600"
            onClick={() => setOpen((o) => !o)}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </PopoverTrigger>
      </div>
      <PopoverContent className="w-[320px] p-0" align="start" onOpenAutoFocus={(e) => e.preventDefault()}>
        <Command>
          <CommandInput placeholder="Search items..."  />
          <CommandList>
            <CommandEmpty>No items found.</CommandEmpty>
            <CommandGroup>
              {activeItems.map((item) => (
                <CommandItem
                  key={item.id}
                  value={`${item.code} ${item.name} ${item.specification}`}
                  onSelect={() => {
                    onSelect(item)
                    setOpen(false)
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-500">{item.code}</span>
                      <span className="text-sm font-medium truncate">{item.name}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 flex items-center gap-2">
                      <span>{item.specification}</span>
                      <span>·</span>
                      <span>{item.uom}</span>
                      <span>·</span>
                      <span className="font-medium">
                        {item.currency === "USD" ? "$" : "R"}
                        {item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: item.currency === "USD" ? 2 : 0 })}
                      </span>
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
