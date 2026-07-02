import { create } from "zustand"

type AlertVariant = "error" | "info" | "success"

interface AlertState {
  open: boolean
  message: string
  title: string
  variant: AlertVariant
  okLabel: string
  resolve: (() => void) | null
  /** Show a single-button alert popup. Resolves when the user clicks OK / closes. */
  show: (message: string, opts?: { title?: string; variant?: AlertVariant; okLabel?: string }) => Promise<void>
  handleClose: () => void
}

export const useAlertStore = create<AlertState>((set, get) => ({
  open: false,
  message: "",
  title: "Error",
  variant: "error",
  okLabel: "OK",
  resolve: null,
  show: (message, opts) =>
    new Promise<void>((resolve) => {
      set({
        open: true,
        message,
        title: opts?.title ?? "Error",
        variant: opts?.variant ?? "error",
        okLabel: opts?.okLabel ?? "OK",
        resolve,
      })
    }),
  handleClose: () => {
    get().resolve?.()
    set({ open: false, resolve: null })
  },
}))
