import type { ReactNode } from "react"
import { toast as sonnerToast } from "sonner"
import { useAlertStore } from "@/stores/alertStore"

/**
 * App-wide toast facade — WABOOKS uses **modal popups, never toasts**.
 *
 * Every message routes to the global AlertModal popup (with an OK button):
 *   error   → "Error" (red ✕)
 *   success → "Success" (green ✓)
 *   info / warning / default → "Information" (blue ⓘ)
 *
 * Drop-in replacement for `import { toast } from "sonner"` — call sites stay
 * `toast.error(...)`, `toast.success(...)`, etc. unchanged.
 */
function popup(message: ReactNode, title: string, variant: "error" | "success" | "info") {
  const text = typeof message === "string" ? message : String(message ?? "")
  void useAlertStore.getState().show(text, { title, variant })
  return "" as string | number
}

export const toast = Object.assign(
  // Default toast() → Information popup.
  (message: ReactNode) => popup(message, "Information", "info"),
  sonnerToast,
  {
    error: (message: ReactNode) => popup(message, "Error", "error"),
    success: (message: ReactNode) => popup(message, "Success", "success"),
    info: (message: ReactNode) => popup(message, "Information", "info"),
    // AlertModal has no "warning" variant — show it as Information.
    warning: (message: ReactNode) => popup(message, "Warning", "info"),
    message: (message: ReactNode) => popup(message, "Information", "info"),
  },
) as typeof sonnerToast
