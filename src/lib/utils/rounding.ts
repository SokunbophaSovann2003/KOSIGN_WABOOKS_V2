import type { DecimalMode, RoundMode } from "@/stores/invoiceSettingsStore"

/**
 * Round a foreign-currency amount to 2 decimal places using the user's preferred
 * mode for "calculation of foreign currencies resulting more than 2 decimal places".
 */
export function applyDecimalMode(value: number, mode: DecimalMode): number {
  if (!Number.isFinite(value)) return 0
  const factor = 100
  switch (mode) {
    case "up":
      return Math.ceil(value * factor) / factor
    case "down":
      return Math.floor(value * factor) / factor
    case "off":
    default:
      return Math.round(value * factor) / factor
  }
}

/**
 * Round a KHR amount to the nearest 100 riel using the user's preferred mode.
 * Cambodian practice: sub-100 KHR fractions are not in circulation, so converted
 * amounts are typically rounded. "none" leaves the value untouched (just int-rounded).
 */
export function applyRoundMode(khrValue: number, mode: RoundMode): number {
  if (!Number.isFinite(khrValue)) return 0
  if (mode === "none") return Math.round(khrValue)
  const bucket = 100
  switch (mode) {
    case "up":
      return Math.ceil(khrValue / bucket) * bucket
    case "down":
      return Math.floor(khrValue / bucket) * bucket
    case "off":
    default:
      return Math.round(khrValue / bucket) * bucket
  }
}
