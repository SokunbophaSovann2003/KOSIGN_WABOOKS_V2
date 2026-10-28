"use client"

import { useMemo, useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"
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
}

export function ContactCombobox({
  value,
  onSelect,
  placeholder = "Select contact...",
  className,
  excludeDeleted = true,
  triggerClassName,
}: ContactComboboxProps) {
  const [open, setOpen] = useState(false)
  const showInactiveContacts = useInvoiceSettingsStore((s) => s.showInactiveContacts)

  const contacts = useMemo(
    () => {
      const all = listContactsSync({ includeDeleted: !excludeDeleted })
      if (showInactiveContacts) return all
      // Hide inactive contacts unless one is the currently-selected value (so the trigger label still resolves).
      return all.filter((c) => c.status === "active" || c.id === value)
    },
    // Re-read on every popover open so newly created contacts appear without a remount.
    [excludeDeleted, open, showInactiveContacts, value]
  )

  const selected = contacts.find((c) => c.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "h-[30px] w-full justify-between font-normal",
            !selected && "text-muted-foreground",
            triggerClassName,
            className
          )}
        >
          <span
            className="truncate"
            style={{
              fontSize: "13px",
              fontWeight: 400,
              fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
              color: selected ? "#494949" : undefined,
            }}
          >
            {selected ? selected.displayName : placeholder}
          </span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <Command>
          <CommandInput placeholder="Search contacts..."  />
          <CommandList
            className="max-h-[300px] overflow-y-auto overscroll-contain"
            onWheel={(e) => e.stopPropagation()}
          >
            <CommandEmpty>No contacts found.</CommandEmpty>
            <CommandGroup>
              {contacts.map((c) => (
                <CommandItem
                  key={c.id}
                  value={`${c.displayName} ${c.companyNameEn} ${c.taxId ?? ""}`}
                  onSelect={() => {
                    onSelect(c)
                    setOpen(false)
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-3">
                    <span
                      className="truncate"
                      style={{
                        color: "#494949",
                        fontSize: "13px",
                        fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                      }}
                    >
                      {c.displayName}
                    </span>
                    <span
                      className="text-gray-500 flex-shrink-0"
                      style={{
                        fontSize: "13px",
                        fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
                      }}
                    >
                      {c.currency}
                    </span>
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
