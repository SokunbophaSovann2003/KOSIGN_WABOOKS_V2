"use client"

import { useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { CAMBODIA_BANKS } from "@/constants/cambodiaBanks"
import { cn } from "@/lib/utils"

interface BankComboboxProps {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}

/**
 * Account-info picker. The trigger is a real text input — users can either:
 *   1) Type any value (free text, e.g. "ACC001"), OR
 *   2) Click the chevron to pick a bank from the system list (stores its code).
 *
 * Picking a known bank stores its `code`; manual typing stores the raw string.
 */
export function BankCombobox({ value, onChange, placeholder = "Bank or custom value", className }: BankComboboxProps) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerWidth = wrapperRef.current?.offsetWidth

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={wrapperRef} className={cn("relative", className)}>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex h-[30px] w-full items-center rounded-[5px] border border-[#ECEFF1] bg-white pl-[10px] pr-[28px] text-[14px] shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Pick a bank"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 inline-flex items-center justify-center text-gray-400 hover:text-gray-600"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent
        className="p-0"
        align="start"
        sideOffset={4}
        style={triggerWidth ? { width: triggerWidth, minWidth: triggerWidth } : undefined}
      >
        <Command>
          <CommandInput placeholder="Search bank..." />
          <CommandList>
            <CommandEmpty>No bank found.</CommandEmpty>
            <CommandGroup>
              {CAMBODIA_BANKS.map((bank) => (
                <CommandItem
                  key={bank.code}
                  value={`${bank.code} ${bank.name} ${bank.shortName}`}
                  onSelect={() => {
                    onChange(bank.code === value ? "" : bank.code)
                    setOpen(false)
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4", value === bank.code ? "opacity-100" : "opacity-0")} />
                  <span className="font-semibold mr-2">{bank.code}</span>
                  <span className="text-gray-500">| {bank.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
