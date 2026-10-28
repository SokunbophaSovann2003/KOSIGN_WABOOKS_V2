/**
 * Persists a mutable array to localStorage, seeded from mock data on first load.
 * Returns the same array reference so existing `.push/.unshift/.splice` call sites keep working.
 * Call save() after every mutation.
 */
export function createPersistedArray<T>(
  storageKey: string,
  seed: T[],
  version = 1,
): {
  data: T[]
  save: () => void
  reset: () => void
} {
  const versionKey = `${storageKey}-version`

  function load(): T[] {
    if (typeof window === "undefined") return [...seed]
    try {
      const ver = Number(window.localStorage.getItem(versionKey) ?? "0")
      if (ver !== version) {
        window.localStorage.setItem(versionKey, String(version))
        window.localStorage.setItem(storageKey, JSON.stringify(seed))
        return [...seed]
      }
      const raw = window.localStorage.getItem(storageKey)
      if (!raw) return [...seed]
      const parsed = JSON.parse(raw) as T[]
      if (!Array.isArray(parsed)) return [...seed]
      return parsed
    } catch {
      return [...seed]
    }
  }

  const data: T[] = load()

  function save() {
    if (typeof window === "undefined") return
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      // ignore quota errors
    }
  }

  function reset() {
    data.length = 0
    data.push(...seed)
    save()
  }

  return { data, save, reset }
}
