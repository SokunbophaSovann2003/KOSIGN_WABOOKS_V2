"use client"

import { XCircle, CheckCircle2, Info, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useAlertStore } from "@/stores/alertStore"

const variantConfig = {
  error: { Icon: XCircle, bg: "bg-red-400" },
  success: { Icon: CheckCircle2, bg: "bg-emerald-500" },
  info: { Icon: Info, bg: "bg-[#0069B9]" },
} as const

/** Single-button alert popup (red X-circle for errors), mounted once globally.
 *  Trigger via useAlertStore().show(message, { title, variant }). Mirrors the
 *  legacy Wabooks error dialog (e.g. WBE error codes). */
export function AlertModal() {
  const { open, message, title, variant, okLabel, handleClose } = useAlertStore()
  const { Icon, bg } = variantConfig[variant] ?? variantConfig.error
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden" hideClose>
        <div className="relative p-6">
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100 transition-opacity"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex flex-col items-center text-center gap-3">
            <div className={`h-12 w-12 rounded-full ${bg} flex items-center justify-center`}>
              <Icon className="h-7 w-7 text-white" />
            </div>
            <div>
              <DialogTitle asChild>
                <h2 className="text-base font-bold text-gray-900">{title}</h2>
              </DialogTitle>
              <DialogDescription asChild>
                <div
                  className="whitespace-pre-line"
                  style={{
                    color: "#494949",
                    fontSize: "15px",
                    fontFamily: 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif',
                    marginTop: "10px",
                    textAlign: "center",
                  }}
                >
                  {message}
                </div>
              </DialogDescription>
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex items-center justify-center">
          <Button
            className="min-w-[80px] bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={handleClose}
          >
            {okLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
