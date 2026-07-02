"use client"

import { ConfirmationView } from "@/components/banking/ConfirmationView"

export default function DebitConfirmationUSDPage() {
  return <ConfirmationView kind="debit" currency="USD" />
}
