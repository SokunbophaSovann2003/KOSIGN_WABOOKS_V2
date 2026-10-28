"use client"

import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Search } from "lucide-react"
import { listContactsSync } from "@/lib/api/contacts"

export type NameMode = "manual" | "contact"

interface NameInputProps {
  mode: NameMode
  onModeChange: (mode: NameMode) => void
  value: string
  onManualChange: (v: string) => void
  contactId: string
  onContactSelect: (id: string, name: string) => void
  manualPlaceholder?: string
}

export function NameInput({
  mode,
  onModeChange,
  value,
  onManualChange,
  contactId,
  onContactSelect,
  manualPlaceholder = "Please enter customer",
}: NameInputProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1">
        {mode === "manual" ? (
          <Input
            placeholder={manualPlaceholder}
            value={value}
            onChange={(e) => onManualChange(e.target.value)}
          />
        ) : (
          <ContactPicker value={contactId} selectedName={value} onSelect={onContactSelect} />
        )}
      </div>
      <ModeSwitch mode={mode} onToggle={() => onModeChange(mode === "manual" ? "contact" : "manual")} />
    </div>
  )
}

function ModeSwitch({ mode, onToggle }: { mode: NameMode; onToggle: () => void }) {
  const isContact = mode === "contact"
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isContact}
      onClick={onToggle}
      className={[
        "relative inline-flex items-center h-[30px] rounded-full px-3 text-sm font-medium text-white transition-colors select-none",
        isContact ? "bg-[#3A8DFF] hover:bg-[#2C7DEC] pr-9 pl-3" : "bg-[#7C9C57] hover:bg-[#6E8A4D] pl-9 pr-3",
      ].join(" ")}
      style={{ minWidth: 110 }}
    >
      <span
        aria-hidden
        className={[
          "absolute top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white shadow transition-all",
          isContact ? "right-1" : "left-1",
        ].join(" ")}
      />
      <span className="leading-none">{isContact ? "Contacts" : "Manual"}</span>
    </button>
  )
}

function ContactPicker({
  value,
  selectedName,
  onSelect,
}: {
  value: string
  selectedName: string
  onSelect: (id: string, name: string) => void
}) {
  const [open, setOpen] = useState(false)
  const contacts = useMemo(() => listContactsSync({ includeDeleted: false }), [])
  const display = selectedName || (value ? contacts.find((c) => c.id === value)?.displayName : "") || ""

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-[30px] w-full items-center justify-between rounded-[5px] border border-[#ECEFF1] bg-transparent pl-[10px] pr-[8px] text-[14px] hover:border-gray-400 transition-colors"
        >
          <span className={display ? "truncate text-gray-800" : "text-gray-400"}>
            {display || "Select"}
          </span>
          <Search className="h-4 w-4 text-gray-500 shrink-0 ml-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search contacts..."  />
          <CommandList>
            <CommandEmpty>No contacts found.</CommandEmpty>
            <CommandGroup>
              {contacts.map((c) => (
                <CommandItem
                  key={c.id}
                  value={`${c.displayName} ${c.companyNameEn} ${c.taxId ?? ""}`}
                  onSelect={() => {
                    onSelect(c.id, c.displayName)
                    setOpen(false)
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{c.displayName}</div>
                    <div className="text-[11px] text-gray-500 truncate">{c.companyNameEn}</div>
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
