import { cn } from "@/lib/utils"

const SIZES = {
  sm: "text-xl",
  md: "text-2xl",
  lg: "text-3xl",
} as const

/**
 * WeBOOKS text wordmark — prototype placeholder. Swap for the real logo
 * asset when one is provided.
 */
export function Wordmark({
  size = "md",
  className,
}: {
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <span className={cn("font-extrabold tracking-tight text-gray-900", SIZES[size], className)}>
      WeBOOKS
    </span>
  )
}
