"use client"

import { useConfirmStore } from "@/stores/confirmStore"
import { ConfirmDeleteModal } from "./ConfirmDeleteModal"

export function ConfirmDialog() {
  const { open, message, title, handleConfirm, handleCancel } = useConfirmStore()
  return (
    <ConfirmDeleteModal
      open={open}
      onOpenChange={(o) => { if (!o) handleCancel() }}
      onConfirm={handleConfirm}
      title={title}
      description={message}
    />
  )
}
