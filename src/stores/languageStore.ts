import { create } from "zustand"

export type Locale = "en" | "km" | "ko"

export const LOCALES: Locale[] = ["en", "km", "ko"]

interface LanguageState {
  locale: Locale
  isHydrated: boolean
  setLocale: (locale: Locale) => void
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
  hydrate: () => {
    if (typeof window === "undefined") return
    const stored = localStorage.getItem("wabooks_locale")
    if (stored && (LOCALES as string[]).includes(stored)) {
      set({ locale: stored as Locale, isHydrated: true })
    } else {
      set({ isHydrated: true })
    }
  },
}))
