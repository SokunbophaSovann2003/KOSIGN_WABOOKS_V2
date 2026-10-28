import { create } from "zustand"

interface ConfirmState {
  open: boolean
  message: string
  title: string
  resolve: ((value: boolean) => void) | null
  show: (message: string, title?: string) => Promise<boolean>
  handleConfirm: () => void
  handleCancel: () => void
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  open: false,
  message: "",
  title: "Confirmation",
  resolve: null,
  show: (message, title = "Confirmation") =>
    new Promise<boolean>((resolve) => {
      set({ open: true, message, title, resolve })
    }),
  handleConfirm: () => {
    get().resolve?.(true)
    set({ open: false, resolve: null })
  },
  handleCancel: () => {
    get().resolve?.(false)
    set({ open: false, resolve: null })
  },
}))
