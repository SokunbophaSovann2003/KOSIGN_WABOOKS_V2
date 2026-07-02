"use client"

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

export type StatusKind = "error" | "info" | "success"

interface StatusDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: StatusKind
  title: string
  /** One or more lines of message text. */
  lines: string[]
  onOk?: () => void
}

/**
 * WABOOKS-style result modal: centered icon (red X for error, cyan "i" for
 * info/success), a title, message lines, and an OK button.
 */
export function StatusDialog({ open, onOpenChange, kind, title, lines, onOk }: StatusDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <div className="flex flex-col items-center text-center pt-2">
          {kind === "error" ? (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500">
              <X className="h-8 w-8 text-white" strokeWidth={3} />
            </div>
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cyan-400">
              <span className="text-white text-3xl font-semibold leading-none">i</span>
            </div>
          )}
          <DialogTitle className="mt-4 text-base font-semibold text-gray-800">{title}</DialogTitle>
          <div className="mt-2 text-sm text-gray-600 space-y-0.5">
            {lines.map((line, i) => <p key={i}>{line}</p>)}
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <Button
            className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white px-6"
            onClick={() => { onOk?.(); onOpenChange(false) }}
          >
            OK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
