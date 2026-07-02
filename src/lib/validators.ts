// Shared input validators (prototype-level; real rules live in the PRDs).
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** True when the trimmed value looks like a valid email address. */
export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim())
}
