import { useState, useEffect, useRef, type Dispatch, type SetStateAction } from "react"

interface Options<T> {
  parse?: (raw: string) => T
  stringify?: (value: T) => string
}

/**
 * Like useState, but persisted to localStorage under `key`.
 * - Initial render returns `initial` to avoid hydration mismatches.
 * - After mount, hydrates from localStorage (if present) and writes back on every change.
 */
export function usePersistedState<T>(
  key: string,
  initial: T,
  options?: Options<T>,
): [T, Dispatch<SetStateAction<T>>] {
  const optsRef = useRef(options)
  optsRef.current = options

  const [state, setState] = useState<T>(initial)
  // hydrated must be state (not a ref) so that flipping it triggers the write-back
  // effect on a *subsequent* render, after the hydrated value from localStorage has
  // been applied. Using a ref would cause the write-back to fire in the same commit
  // cycle and clobber the saved value with the initial default.
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw !== null) {
        const parse = optsRef.current?.parse ?? (JSON.parse as (raw: string) => T)
        setState(parse(raw))
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true)
  }, [key])

  useEffect(() => {
    if (!hydrated) return
    try {
      const stringify = optsRef.current?.stringify ?? (JSON.stringify as (value: T) => string)
      window.localStorage.setItem(key, stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [key, state, hydrated])

  return [state, setState]
}
