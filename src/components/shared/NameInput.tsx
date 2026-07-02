"use client"

import { useMemo } from "react"
import { Input } from "@/components/ui/input"
import { SearchSelect, type SearchSelectOption } from "@/components/shared/SearchSelect"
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
          "absolute top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white shadow-sm transition-all",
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
  const contacts = useMemo(() => listContactsSync({ includeDeleted: false }), [])
  const options = useMemo<SearchSelectOption[]>(
    () =>
      contacts.map((c) => ({
        value: c.id,
        label: c.displayName,
        subtitle: c.companyNameEn,
        keywords: `${c.displayName} ${c.companyNameEn} ${c.taxId ?? ""}`,
      })),
    [contacts]
  )

  return (
    <SearchSelect
      value={value}
      onChange={(id) => {
        const c = contacts.find((x) => x.id === id)
        onSelect(id, c?.displayName ?? "")
      }}
      options={options}
      placeholder="Select"
      emptyText="No contacts found."
      fallbackLabel={selectedName}
    />
  )
}
