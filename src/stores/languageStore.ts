import { create } from "zustand"

export type Locale = "en" | "km"

interface LanguageState {
  locale: Locale
  isHydrated: boolean
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  hydrate: () => void
}

export const useLanguageStore = create<LanguageState>((set) => ({
  // Always start with "en" to match server render (no localStorage on server)
  locale: "en",
  isHydrated: false,
  setLocale: (locale) => {
    localStorage.setItem("wabooks_locale", locale)
    set({ locale })
  },
  toggleLocale: () =>
    set((state) => {
      const next = state.locale === "en" ? "km" : "en"
      localStorage.setItem("wabooks_locale", next)
      return { locale: next }
    }),
  hydrate: () => {
    if (typeof window === "undefined") return
    const stored = localStorage.getItem("wabooks_locale")
    if (stored === "km") {
      set({ locale: "km", isHydrated: true })
    } else {
      set({ isHydrated: true })
    }
  },
}))
