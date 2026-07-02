"use client"

import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"

interface KpiCardProps {
  label: string
  count: number
  period?: string
  khr?: string
  usd?: string
  // Single-currency mode: pass a currency code + amount to render one row
  // instead of the dual KHR/USD rows (e.g. per-currency Banking screens).
  currency?: string
  amount?: string
  variant?: "default" | "info" | "success" | "danger" | "warning"
  active?: boolean
  icon?: LucideIcon
  onClick?: () => void
  // Optional class override merged onto the card (e.g. a screen-specific height).
  className?: string
}

// ── KPI CARD SIZE RULE (design contract) ─────────────────────────────────
// Every KPI card across the app MUST be the same width and height, regardless
// of how much content it holds (one currency row, or two).
//   • one card unit  = 274px wide
//   • merged card    = 548px wide (two units side-by-side + divider)
//   • all cards      = 100px tall  (compact: label at top, currency amounts
//                      bottom-anchored). We use min-h so shorter cards (e.g. the
//                      single-currency Banking confirmation cards) stretch up
//                      to match instead of collapsing — never clip, always equal.
// Callers just render <KpiCard/> / <MergedKpiCard/>; sizing is enforced here so
// no screen can drift. Keep container gaps at gap-4 and lay cards out with
// `flex flex-wrap` (not a stretching grid) so the fixed widths hold.
const KPI_CARD_SIZE = "w-[274px] min-h-[100px]"
const KPI_MERGED_SIZE = "w-[548px] min-h-[100px]"

// V1 spec: card bg #FBFBFB, body color #494949, 13px font, 16px padding,
// 5px margin between title and content.
const variantStyles: Record<NonNullable<KpiCardProps["variant"]>, string> = {
  default: "bg-[#FBFBFB] border-gray-200",
  info: "bg-[#FBFBFB] border-gray-200",
  success: "bg-[#FBFBFB] border-gray-200",
  danger: "bg-[#FBFBFB] border-gray-200",
  warning: "bg-[#FBFBFB] border-gray-200",
}

const variantLabelStyles: Record<NonNullable<KpiCardProps["variant"]>, string> = {
  default: "text-gray-900",
  info: "text-[#0069B9]",
  success: "text-green-700",
  danger: "text-red-600",
  warning: "text-amber-600",
}

const variantBadgeStyles: Record<NonNullable<KpiCardProps["variant"]>, string> = {
  default: "bg-gray-100 text-gray-700",
  info: "bg-[#DCE7F4] text-[#0069B9]",
  success: "bg-green-50 text-green-700",
  danger: "bg-red-50 text-red-600",
  warning: "bg-amber-50 text-amber-700",
}

const variantActiveStyles: Record<NonNullable<KpiCardProps["variant"]>, string> = {
  default: "ring-1 ring-gray-400 border-gray-400 bg-gray-50",
  info: "ring-1 ring-[#0069B9] border-[#0069B9] bg-[#EAF3FB]",
  success: "ring-1 ring-green-600 border-green-600 bg-green-50",
  danger: "ring-1 ring-red-500 border-red-500 bg-red-50",
  warning: "ring-1 ring-amber-500 border-amber-500 bg-amber-50",
}

// Inner panel active styles — background only, no ring/border (the outer merged card
// already provides the border).
const variantPanelActiveStyles: Record<NonNullable<KpiCardProps["variant"]>, string> = {
  default: "bg-gray-100",
  info: "bg-[#EAF3FB]",
  success: "bg-green-50",
  danger: "bg-red-50",
  warning: "bg-amber-50",
}

function KpiContent({
  label,
  count,
  period,
  khr,
  usd,
  currency,
  amount,
  variant = "default",
  active = false,
}: Omit<KpiCardProps, "onClick">) {
  const amountClass = active ? "text-[#494949]" : "text-gray-400"
  const currencyClass = active ? "text-[#494949]" : "text-gray-400"
  const singleCurrency = currency !== undefined
  return (
    <>
      {/* Title row — 5px margin-bottom per V1 spec */}
      <div className="flex items-center gap-2 mb-[5px]">
        <span className={cn("text-[13px] font-bold uppercase tracking-wide leading-4", variantLabelStyles[variant])}>
          {label}
        </span>
        <span
          className={cn(
            "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
            variantBadgeStyles[variant]
          )}
        >
          {count}
        </span>
      </div>
      {period && (
        <div className="text-[11px] leading-[16px] text-gray-500">
          {period}
        </div>
      )}
      {singleCurrency ? (
        <div className="mt-auto pt-[5px] flex items-baseline justify-between gap-2 leading-[20px]">
          <span className={cn("text-[15px] font-semibold", currencyClass)}>{currency}</span>
          <span className={cn("text-[15px] font-semibold tabular-nums", amountClass)}>{amount ?? "0"}</span>
        </div>
      ) : (
        (khr !== undefined || usd !== undefined) && (
          <div className="mt-auto">
            <div className="mt-[5px] flex items-baseline justify-between gap-2 leading-[20px]">
              <span className={cn("text-[15px] font-semibold", currencyClass)}>KHR</span>
              <span className={cn("text-[15px] font-semibold tabular-nums", amountClass)}>{khr ?? "R0"}</span>
            </div>
            <div className="mt-[5px] flex items-baseline justify-between gap-2 leading-[20px]">
              <span className={cn("text-[15px] font-semibold", currencyClass)}>USD</span>
              <span className={cn("text-[15px] font-semibold tabular-nums", amountClass)}>{usd ?? "$0.00"}</span>
            </div>
          </div>
        )
      )}
    </>
  )
}

export function KpiCard({
  label,
  count,
  period,
  khr,
  usd,
  currency,
  amount,
  variant = "default",
  active = false,
  onClick,
  className,
}: KpiCardProps) {
  return (
    <Card
      className={cn(
        "flex flex-col rounded-lg border p-4 text-[#494949] transition-all",
        KPI_CARD_SIZE, // uniform width/height — see KPI CARD SIZE RULE above
        // Only show the clickable affordance when an onClick handler is provided.
        onClick ? "cursor-pointer hover:shadow-xs" : "cursor-default",
        variantStyles[variant],
        active && variantActiveStyles[variant],
        className // screen-specific override (e.g. min-h) wins via tailwind-merge
      )}
      onClick={onClick}
    >
      <KpiContent
        label={label}
        count={count}
        period={period}
        khr={khr}
        usd={usd}
        currency={currency}
        amount={amount}
        variant={variant}
        active={active}
      />
    </Card>
  )
}

interface MergedKpiCardProps {
  left: KpiCardProps
  right: KpiCardProps
}

function KpiPanel({
  label,
  count,
  period,
  khr,
  usd,
  variant = "default",
  active = false,
  onClick,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col cursor-pointer rounded-lg p-4 text-[#494949] transition-colors",
        active && variantPanelActiveStyles[variant]
      )}
      onClick={onClick}
    >
      <KpiContent
        label={label}
        count={count}
        period={period}
        khr={khr}
        usd={usd}
        variant={variant}
        active={active}
      />
    </div>
  )
}

export function MergedKpiCard({ left, right }: MergedKpiCardProps) {
  return (
    <Card className={cn("rounded-lg border border-gray-200 bg-[#FBFBFB] p-0 overflow-hidden transition-all hover:shadow-xs", KPI_MERGED_SIZE)}>
      <div className="flex items-stretch h-full">
        <KpiPanel {...left} />
        <div className="w-px bg-gray-200 my-3" />
        <KpiPanel {...right} />
      </div>
    </Card>
  )
}
