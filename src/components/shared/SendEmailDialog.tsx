"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Plus, X, Paperclip, Maximize2, Minimize2, Eye } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { listContactsSync } from "@/lib/api/contacts"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { useAuthStore } from "@/stores/authStore"

export interface EmailRecipient {
  name: string
  email: string
}

interface SendEmailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentType: string                 // e.g. "Quotation"
  documentNo: string                   // e.g. "Q-20260326001"
  contactId?: string                   // auto-suggest this contact's email
  recipientName?: string               // "2020JUN LOGISTICS CO., LTD"
  defaultSubject: string
  defaultBody: string
  /** Rendered preview (e.g. QuotationPreview body) shown inline */
  previewContent?: React.ReactNode
  onSend: (payload: { to: EmailRecipient[]; subject: string; body: string; attachments: File[] }) => void
  onPreview?: () => void
}

export function SendEmailDialog({
  open,
  onOpenChange,
  documentType,
  documentNo,
  contactId,
  defaultSubject,
  defaultBody,
  previewContent,
  onSend,
  onPreview,
}: SendEmailDialogProps) {
  const [isMaximized, setIsMaximized] = useState(false)
  const [recipients, setRecipients] = useState<EmailRecipient[]>([])
  const [subject, setSubject] = useState(defaultSubject)
  const [body, setBody] = useState(defaultBody)
  const [attachments, setAttachments] = useState<File[]>([])
  const [showSuggest, setShowSuggest] = useState(false)
  const [manualEntry, setManualEntry] = useState("")
  const [manualMode, setManualMode] = useState(false)
  const attachRef = useRef<HTMLInputElement>(null)

  const allContacts = useMemo(() => listContactsSync({ includeDeleted: true }), [open])
  const contact = contactId ? allContacts.find(c => c.id === contactId) : null
  const BYTE_LIMIT = 1000
  const byteCount = new Blob([body]).size

  // From address — Settings → Environment toggle decides whether to use the
  // company's representative email or the signed-in user's account email.
  const useCompanyEmail = useInvoiceSettingsStore((s) => s.useCompanyEmail)
  const companyForm = useCompanyProfileStore((s) => s.form)
  const authUser = useAuthStore((s) => s.user)
  const companyEmail = `${companyForm.emailUser}@${companyForm.emailDomain}`.replace(/^@|@$/g, "")
  const fromLabel = useCompanyEmail
    ? `${companyForm.nameEn || companyForm.nameKh} <${companyEmail || "—"}>`
    : (authUser?.email ? `${authUser.name ?? "You"} <${authUser.email}>` : "(your account email)")

  const suggestions = useMemo<EmailRecipient[]>(() => {
    const list: EmailRecipient[] = []
    if (contact?.email) {
      list.push({ name: contact.displayName, email: contact.email })
    }
    allContacts
      .filter(c => c.email && c.id !== contactId)
      .slice(0, 4)
      .forEach(c => list.push({ name: c.displayName, email: c.email! }))
    return list.filter(s => !recipients.some(r => r.email === s.email))
  }, [contact, contactId, recipients, allContacts])

  useEffect(() => {
    if (!open) return
    setSubject(defaultSubject)
    setBody(defaultBody)
    setAttachments([])
    setManualMode(false)
    setManualEntry("")
    // Pre-add the primary contact if they have an email
    setRecipients(contact?.email ? [{ name: contact.displayName, email: contact.email }] : [])
  }, [open, defaultSubject, defaultBody, contact])

  function addRecipient(r: EmailRecipient) {
    if (recipients.some(x => x.email.toLowerCase() === r.email.toLowerCase())) return
    setRecipients(prev => [...prev, r])
    setShowSuggest(false)
  }

  function removeRecipient(email: string) {
    setRecipients(prev => prev.filter(r => r.email !== email))
  }

  function handleManualAdd() {
    const trimmed = manualEntry.trim()
    if (!trimmed) return
    // Parse "Name <email>" or just "email"
    const match = trimmed.match(/^(.+?)\s*<([^>]+)>\s*$/)
    const name = match ? match[1].trim() : trimmed.split("@")[0]
    const email = match ? match[2].trim() : trimmed
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Invalid email address")
      return
    }
    addRecipient({ name, email })
    setManualEntry("")
    setManualMode(false)
  }

  function handleSend() {
    if (recipients.length === 0) { toast.error("Add at least one recipient"); return }
    if (!subject.trim()) { toast.error("Subject is required"); return }
    if (byteCount > BYTE_LIMIT) { toast.error(`Body exceeds ${BYTE_LIMIT} byte limit`); return }
    onSend({ to: recipients, subject, body, attachments })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("p-0 overflow-hidden flex flex-col", isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-4xl max-h-[90vh]")}>
        <DialogHeader className="px-6 pt-5 pb-3 border-b flex-shrink-0 flex-row items-center justify-between space-y-0">
          <DialogTitle>Send Email</DialogTitle>
          <Button variant="ghost" size="icon" className="h-[30px] w-7 mr-8" onClick={() => setIsMaximized(!isMaximized)}>
            {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* From — display only; controlled by Settings → Environment → useCompanyEmail */}
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-500 w-16 shrink-0">From</label>
            <div className="flex-1 text-sm text-gray-700">{fromLabel}</div>
          </div>
          {/* To */}
          <div className="flex items-start gap-3">
            <label className="text-sm text-gray-500 pt-1.5 w-16 shrink-0">To</label>
            <div className="flex-1 relative">
              <div className="flex flex-wrap items-center gap-1.5 min-h-[38px] border rounded-md px-2 py-1">
                <button
                  type="button"
                  onClick={() => setShowSuggest(!showSuggest)}
                  className="h-6 w-6 rounded-full bg-[#0069B9] !text-white flex items-center justify-center hover:bg-[#0057A0]"
                  aria-label="Add recipient"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {recipients.map(r => (
                  <span key={r.email} className="inline-flex items-center gap-1 bg-gray-100 rounded-full px-2 py-0.5 text-xs">
                    <span className="font-medium">{r.name}</span>
                    <span className="text-gray-500">{r.email}</span>
                    <button onClick={() => removeRecipient(r.email)} className="text-gray-400 hover:text-red-500 ml-0.5" aria-label="Remove">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              {showSuggest && (
                <div className="absolute left-0 top-[42px] z-20 w-80 bg-white border rounded-md shadow-lg py-1">
                  {suggestions.map(s => (
                    <button
                      key={s.email}
                      onClick={() => addRecipient(s)}
                      className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-sm"
                    >
                      <span className="font-medium">{s.name}</span>{" "}
                      <span className="text-gray-500">{s.email}</span>
                    </button>
                  ))}
                  {suggestions.length > 0 && <div className="border-t my-1" />}
                  {manualMode ? (
                    <div className="px-3 py-2 flex items-center gap-2">
                      <Input
                        autoFocus
                        placeholder="Name <email@example.com>"
                        value={manualEntry}
                        onChange={(e) => setManualEntry(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleManualAdd() }}
                        className="h-8 text-xs"
                      />
                      <Button size="sm" className="h-[30px] bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleManualAdd}>Add</Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setManualMode(true)}
                      className="w-full text-left px-3 py-1.5 text-sm text-[#0069B9] hover:bg-blue-50"
                    >
                      Add (Manual)
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Subject */}
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-500 w-16 shrink-0">Subject</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="flex-1" />
          </div>

          {/* Attach */}
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-500 w-16 shrink-0">&nbsp;</label>
            <div className="flex items-center gap-2 flex-wrap">
              <input ref={attachRef} type="file" multiple className="hidden" onChange={(e) => {
                const files = Array.from(e.target.files || [])
                if (files.length === 0) return
                setAttachments(prev => [...prev, ...files])
                e.target.value = ""
              }} />
              <Button variant="outline" onClick={() => attachRef.current?.click()}>Attach</Button>
              {/* Built-in attachment: the document itself */}
              <span className="inline-flex items-center gap-1.5 bg-gray-100 rounded-md px-2 py-1 text-xs">
                <Paperclip className="h-3 w-3" />
                <span>{documentNo}.pdf</span>
              </span>
              {attachments.map((f, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 bg-gray-100 rounded-md px-2 py-1 text-xs">
                  <Paperclip className="h-3 w-3" />
                  <span>{f.name}</span>
                  <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="text-gray-400 hover:text-red-500"><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          </div>

          {/* Body */}
          <div>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={8}
              className="text-sm font-mono resize-none bg-gray-50"
            />
            <div className={cn("text-xs text-right mt-1", byteCount > BYTE_LIMIT ? "text-red-600 font-medium" : "text-gray-400")}>
              ({byteCount} / {BYTE_LIMIT} byte)
            </div>
          </div>

          <div className="text-xs text-gray-500 space-y-0.5">
            <p>* Please do not reply to this email.</p>
            <p>* You can download the {documentType} by clicking attached file.</p>
          </div>

          {/* Inline document preview */}
          {previewContent && (
            <div className="border rounded-md bg-gray-50 p-4">
              <div className="bg-white shadow-xs">{previewContent}</div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 px-6 py-3 border-t">
          {onPreview && (
            <Button variant="outline" onClick={onPreview}>
              <Eye className="h-4 w-4 mr-1.5" /> Preview
            </Button>
          )}
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSend}>Send</Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
