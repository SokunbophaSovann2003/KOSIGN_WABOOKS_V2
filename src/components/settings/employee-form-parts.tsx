"use client"

import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger,
} from "@/components/ui/select"

// ── Date helpers ────────────────────────────────────────────────
// Stored dates are dd-mm-yyyy; <input type="date"> needs ISO yyyy-mm-dd.
export function dmyToISO(s: string): string {
  const m = (s || "").match(/^(\d{2})-(\d{2})-(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : (s || "")
}
export function isoToDMY(s: string): string {
  const m = (s || "").match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : (s || "")
}

// ── Phone / email split helpers ─────────────────────────────────
export function splitPhone(v: string): { code: string; number: string } {
  if (!v) return { code: "+855", number: "" }
  const i = v.indexOf(" ")
  if (i === -1) return { code: "+855", number: v }
  return { code: v.slice(0, i), number: v.slice(i + 1) }
}
export function splitEmail(v: string): { user: string; domain: string } {
  const [user = "", domain = ""] = (v || "").split("@")
  return { user, domain }
}

// ── Country dial-code select ────────────────────────────────────
export const PHONE_CODES = [
  { code: "+855", country: "Cambodia" },
  { code: "+82", country: "South Korea" },
  { code: "+1", country: "United States" },
  { code: "+86", country: "China" },
  { code: "+84", country: "Vietnam" },
  { code: "+66", country: "Thailand" },
  { code: "+65", country: "Singapore" },
  { code: "+81", country: "Japan" },
  { code: "+44", country: "United Kingdom" },
  { code: "+91", country: "India" },
]

export function PhoneCodeSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-20 shrink-0">{value}</SelectTrigger>
      <SelectContent className="max-h-[135px]">
        {PHONE_CODES.map(c => (
          <SelectItem key={c.code + c.country} value={c.code}>
            <span className="inline-flex items-center gap-3">
              <span className="w-10 font-medium">{c.code}</span>
              <span className="text-gray-600">{c.country}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ── Label + field row (horizontal, legacy layout) ───────────────
export function Row({ label, required, alignTop, children }: { label: string; required?: boolean; alignTop?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1.5 sm:gap-4 py-1.5 ${alignTop ? "sm:items-start" : "sm:items-center"}`}>
      <Label className={`text-sm text-gray-600 ${alignTop ? "sm:pt-2" : ""}`}>
        {label}{required && <span className="text-red-500"> *</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}
