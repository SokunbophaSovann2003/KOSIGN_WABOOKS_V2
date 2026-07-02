"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { HelpCircle } from "lucide-react"

interface CancelPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  direction: "credit" | "debit"
  onConfirm: () => void
}

export function CancelPaymentDialog({ open, onOpenChange, direction, onConfirm }: CancelPaymentDialogProps) {
  const docLabel = direction === "debit" ? "Bill" : "Invoice"
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader className="items-center text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-50">
            <HelpCircle className="h-7 w-7 text-green-600" />
          </div>
          <AlertDialogTitle>Confirmation</AlertDialogTitle>
          <AlertDialogDescription>
            Would you like to cancel the {direction}? All {docLabel} received by the {direction} will be cancelled.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>No</AlertDialogCancel>
          <AlertDialogAction
            className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={onConfirm}
          >
            Yes
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
