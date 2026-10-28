import { cn } from "@/lib/utils"
import { formatCurrency } from "@/lib/utils"
import type { Currency } from "@/types/common"

interface CurrencyDisplayProps {
  amount: number
  currency: Currency
  className?: string
  size?: "sm" | "md" | "lg"
  showSecondary?: boolean
  exchangeRate?: number
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-2xl font-bold",
}

export function CurrencyDisplay({
  amount,
  currency,
  className,
  size = "md",
  showSecondary = false,
  exchangeRate = 4026,
}: CurrencyDisplayProps) {
  const primary = formatCurrency(amount, currency)
  const secondaryCurrency = currency === "USD" ? "KHR" : "USD"
  const secondaryAmount =
    currency === "USD" ? amount * exchangeRate : amount / exchangeRate
  const secondary = formatCurrency(secondaryAmount, secondaryCurrency)

  return (
    <div className={cn("text-right", className)}>
      <span className={cn(sizeClasses[size], "text-gray-800")}>{primary}</span>
      {showSecondary && (
        <span className="block text-xs text-gray-400">{secondary}</span>
      )}
    </div>
  )
}
