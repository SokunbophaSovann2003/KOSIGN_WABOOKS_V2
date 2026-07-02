import { useLanguageStore } from "@/stores/languageStore"
import en from "@/messages/en.json"
import km from "@/messages/km.json"
import ko from "@/messages/ko.json"

const messages: Record<string, typeof en> = { en, km, ko }

type NestedKeyOf<T, Prefix extends string = ""> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? NestedKeyOf<T[K], `${Prefix}${K}.`>
        : `${Prefix}${K}`
    }[keyof T & string]
  : never

export type TranslationKey = NestedKeyOf<typeof en>

function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const keys = path.split(".")
  let current: unknown = obj
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== "object") {
      return path
    }
    current = (current as Record<string, unknown>)[key]
  }
  return typeof current === "string" ? current : path
}

export function useTranslation() {
  const locale = useLanguageStore((s) => s.locale)
  const msg = messages[locale] || messages.en

  function t(key: TranslationKey, params?: Record<string, string | number>): string {
    let value = getNestedValue(msg as unknown as Record<string, unknown>, key)
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replace(new RegExp(`\\{${k}\\}`, "g"), String(v))
      }
    }
    return value
  }

  return { t, locale }
}
