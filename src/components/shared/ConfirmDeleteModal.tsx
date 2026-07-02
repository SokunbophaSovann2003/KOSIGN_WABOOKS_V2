"use client"

import { HelpCircle, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ConfirmDeleteModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
}

export function ConfirmDeleteModal({
  open,
  onOpenChange,
  onConfirm,
  title = "Confirmation",
  description = "Would you like to delete the selected item(s)?",
  confirmLabel = "Yes",
  cancelLabel = "No",
}: ConfirmDeleteModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden" hideClose>
        <div className="relative p-6">
          <button
            onClick={() => onOpenChange(false)}
            className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100 transition-opacity"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex flex-col items-center text-center gap-3">
            <div className="h-12 w-12 rounded-full bg-emerald-500 flex items-center justify-center">
              <HelpCircle className="h-7 w-7 text-white" />
            </div>
            <div>
              <DialogTitle asChild>
                <h2 className="text-base font-bold text-gray-900">{title}</h2>
              </DialogTitle>
              <DialogDescription asChild>
                <div
                  className="desc tac"
                  style={{
                    color: "#494949",
                    fontSize: "15px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                    margin: "10px 0 0 -20px",
                    textAlign: "center",
                  }}
                >
                  {description}
                </div>
              </DialogDescription>
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex items-center justify-center gap-3">
          <Button variant="outline" className="min-w-[80px]" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            className="min-w-[80px] bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={() => { onConfirm(); onOpenChange(false) }}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
