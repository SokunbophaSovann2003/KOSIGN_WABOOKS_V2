"use client"

import { Check } from "lucide-react"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface SuccessDialogProps {
  open: boolean
  onClose: () => void
  title?: string
  message?: string
  okLabel?: string
}

export function SuccessDialog({
  open,
  onClose,
  title = "Success",
  message = "It has been saved.",
  okLabel = "OK",
}: SuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden gap-0">
        <VisuallyHidden>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </VisuallyHidden>

        <div className="px-8 pt-10 pb-8 text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-[#3B82F6] text-white flex items-center justify-center mb-5">
            <Check className="h-8 w-8" strokeWidth={3} />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">{title}</h2>
          <p className="text-sm text-gray-700">{message}</p>
        </div>

        <div className="border-t flex justify-end px-4 py-3">
          <Button onClick={onClose} className="bg-[#3B82F6] hover:bg-[#0057A0] min-w-[64px]">
            {okLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
