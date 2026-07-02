"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { SearchSelect } from "@/components/shared/SearchSelect"
import { Plus, X, Maximize2, Minimize2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAlertStore } from "@/stores/alertStore"
import { toast } from "@/lib/ui/app-toast"

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

/** Turn "MM-YYYY" into "January, 2024" (falls back to the raw string). */
function monthLabel(monthYear: string): string {
  const m = monthYear.match(/^(\d{1,2})-(\d{4})$/)
  if (!m) return monthYear
  const idx = Number(m[1]) - 1
  return idx >= 0 && idx < 12 ? `${MONTHS[idx]}, ${m[2]}` : monthYear
}

const BODY_LIMIT = 1000

interface SendPayslipModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyName: string
  monthYear: string
  /** Names of the selected employees — seed the To chips. */
  recipients: string[]
  /** All employee names in this payroll detail — the only names "Add" can search. */
  roster: string[]
  onSend?: (payload: { subject: string; to: string[]; body: string }) => void
}

export function SendPayslipModal({
  open,
  onOpenChange,
  companyName,
  monthYear,
  recipients,
  roster,
  onSend,
}: SendPayslipModalProps) {
  const month = monthLabel(monthYear)
  const defaultSubject = `[${companyName}] on ${month}`
  const defaultBody = `[on ${month}]\n\n* Please do not reply to this email.\n* You can check the Pay Slip by clicking attached html.`

  const showAlert = useAlertStore((s) => s.show)
  const [isMaximized, setIsMaximized] = useState(false)
  const [subject, setSubject] = useState(defaultSubject)
  const [to, setTo] = useState<string[]>(recipients)
  const [body, setBody] = useState(defaultBody)
  const [adding, setAdding] = useState(false)

  // Reseed each time the modal opens (selection / month may have changed).
  useEffect(() => {
    if (open) {
      setSubject(defaultSubject)
      setBody(defaultBody)
      setTo(recipients)
      setAdding(false)
      setIsMaximized(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const bodyBytes = useMemo(() => new Blob([body]).size, [body])

  const removeRecipient = (name: string) => setTo((prev) => prev.filter((r) => r !== name))

  // Only employees in this payroll detail, excluding those already added, are searchable.
  const available = useMemo(
    () => roster.filter((n) => !to.includes(n)),
    [roster, to],
  )

  const addRecipient = (name: string) => {
    if (name && !to.includes(name)) setTo((prev) => [...prev, name])
    setAdding(false)
  }

  const handleSend = () => {
    if (to.length === 0) {
      toast.error("Add at least one recipient.")
      return
    }
    onSend?.({ subject, to, body })
    onOpenChange(false)
    // Legacy confirmation popup after a successful send.
    showAlert("It was processed normally.", { title: "Information", variant: "info" })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className={cn(
          "p-0 gap-0 overflow-hidden flex flex-col",
          isMaximized
            ? "w-[95vw] max-w-[1100px] h-[85vh]"
            : "w-[860px] max-w-[860px] h-[600px]",
        )}
      >
        <DialogDescription className="sr-only">
          Compose and send the payslip email to the selected employees.
        </DialogDescription>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <DialogTitle className="text-lg font-semibold text-gray-800">Send Payslip</DialogTitle>
          <div className="flex items-center gap-2 text-gray-500">
            <button
              type="button"
              onClick={() => setIsMaximized((v) => !v)}
              className="rounded-sm p-0.5 hover:text-gray-800"
              title={isMaximized ? "Restore" : "Maximize"}
            >
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-sm p-0.5 hover:text-gray-800"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col gap-4 px-6 py-5">
          {/* From */}
          <div className="flex items-center gap-4">
            <label className="w-16 shrink-0 text-sm text-gray-500">From</label>
            <span className="text-sm font-medium text-gray-800">{companyName}</span>
          </div>

          {/* Subject */}
          <div className="flex items-center gap-4">
            <label className="w-16 shrink-0 text-sm text-gray-500">Subject</label>
            <Input value={subject} readOnly tabIndex={-1} className="h-[30px] bg-gray-50 text-gray-700 cursor-default focus-visible:ring-0" />
          </div>

          {/* To */}
          <div className="flex items-start gap-4">
            <label className="w-16 shrink-0 pt-2 text-sm text-gray-500">To</label>
            <div className="flex-1 flex flex-wrap items-center gap-2">
              {to.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 py-1 pl-3 pr-1.5 text-sm text-gray-800"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() => removeRecipient(name)}
                    className="rounded-full p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                    aria-label={`Remove ${name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {adding ? (
                <SearchSelect
                  value=""
                  onChange={addRecipient}
                  options={available.map((n) => ({ value: n, label: n }))}
                  placeholder="Search employee"
                  emptyText="No more employees in this payroll"
                  className="w-56"
                />
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  disabled={available.length === 0}
                  onClick={() => setAdding(true)}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add
                </Button>
              )}
            </div>
          </div>

          {/* Message body */}
          <div className="flex-1 min-h-0 flex flex-col">
            <Textarea
              value={body}
              onChange={(e) => {
                const next = e.target.value
                if (new Blob([next]).size <= BODY_LIMIT) setBody(next)
              }}
              className="flex-1 min-h-0 resize-none text-sm"
            />
            <span className="mt-1.5 text-right text-xs text-gray-400">
              {bodyBytes} byte / {BODY_LIMIT.toLocaleString()} byte
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-center border-t border-gray-200 px-6 py-4">
          <Button onClick={handleSend} className="w-28 bg-[#0069B9] hover:bg-[#0057A0] !text-white">
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
