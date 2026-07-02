"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { SignatureRow } from "@/types/cashAdvances.types"

export const EMPTY_SIGNATURE: SignatureRow = {
  requester: "",
  firstManager: "",
  accountManager: "",
  bmHq: "",
  extra: "",
}

interface SignatureGridProps {
  value: SignatureRow
  onChange: <K extends keyof SignatureRow>(key: K, val: SignatureRow[K]) => void
  readOnly?: boolean
}

export function SignatureGrid({ value, onChange, readOnly }: SignatureGridProps) {
  return (
    <div className="ml-auto w-fit min-w-[60%]">
      <div className="grid grid-cols-5 border text-xs">
        <HeaderCell>Requester</HeaderCell>
        <HeaderCell>1st Manager</HeaderCell>
        <HeaderCell>Acc. Manager</HeaderCell>
        <HeaderCell>BM HQ</HeaderCell>
        <HeaderCell>&nbsp;</HeaderCell>

        {(
          [
            "requester",
            "firstManager",
            "accountManager",
            "bmHq",
            "extra",
          ] as const
        ).map((field) => (
          <SigCell key={field}>
            <Input
              className="text-center border-0 shadow-none focus-visible:ring-0"
              value={value[field]}
              onChange={(e) => onChange(field, e.target.value)}
              readOnly={readOnly}
            />
          </SigCell>
        ))}

        <SigDateCell>/</SigDateCell>
        <SigDateCell>/</SigDateCell>
        <SigDateCell>/</SigDateCell>
        <SigDateCell>/</SigDateCell>
        <SigDateCell>/</SigDateCell>
      </div>
    </div>
  )
}

export function FormRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[140px_1fr] items-start gap-3">
      <Label className="text-sm font-medium text-gray-700 pt-2 bg-gray-50 px-3 py-2 rounded-md">
        {label}
      </Label>
      <div>{children}</div>
    </div>
  )
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-r border-b px-2 py-2 text-center font-medium last:border-r-0">
      {children}
    </div>
  )
}

function SigCell({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-r border-b px-1 py-3 text-center min-h-[64px] last:border-r-0 flex items-end justify-center">
      {children}
    </div>
  )
}

function SigDateCell({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-r px-2 py-1 text-center text-gray-400 last:border-r-0">
      {children}
    </div>
  )
}
