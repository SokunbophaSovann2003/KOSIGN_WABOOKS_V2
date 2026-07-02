"use client"

import { useMemo } from "react"
import { SearchSelect, type SearchSelectOption } from "@/components/shared/SearchSelect"
import { CAMBODIA_BANKS } from "@/constants/cambodiaBanks"

interface BankComboboxProps {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}

/**
 * Account-info bank picker, built on the shared search-to-select concept (the
 * field itself is the search box; matches drop down below). Free-text is allowed:
 * users may type any value (e.g. "ACC001") or pick a bank from the system list
 * (which stores its `code`).
 */
export function BankCombobox({ value, onChange, placeholder = "Bank or custom value", className }: BankComboboxProps) {
  const options = useMemo<SearchSelectOption[]>(
    () =>
      CAMBODIA_BANKS.map((bank) => ({
        value: bank.code,
        label: bank.code,
        subtitle: bank.name,
        keywords: `${bank.code} ${bank.name} ${bank.shortName}`,
      })),
    []
  )

  return (
    <SearchSelect
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      emptyText="No bank found."
      allowFreeText
      className={className}
    />
  )
}
