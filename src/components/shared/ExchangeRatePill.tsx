"use client"

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface ExchangeRatePillProps {
  rate: number
  onChange: (rate: number) => void
  /** Optional NBC source date shown in the help tooltip, format DD-MM-YYYY. */
  sourceDate?: string
  /** Pill width. Defaults to filling the parent (100%). */
  width?: string | number
  className?: string
}

/**
 * V1-style USD↔KHR exchange rate pill:
 *   [ 1 USD 🇺🇸 = | 4,026 | KHR 🇰🇭 (?) ]
 * Used in Quotation, Purchase Order, and any sales/purchase document where the
 * contact's currency is USD and the user needs to override the conversion rate.
 */
export function ExchangeRatePill({
  rate,
  onChange,
  sourceDate = "05-06-2026",
  width = "100%",
  className,
}: ExchangeRatePillProps) {
  return (
    <div
      className={className}
      style={{
        width,
        color: "#494949",
        fontSize: "13px",
        fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        className="flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden w-full"
        style={{ height: "36px" }}
      >
        <span
          className="flex items-center gap-1 pl-3 pr-3 border-r border-gray-300 h-full whitespace-nowrap"
          style={{ fontSize: "13px", color: "#494949" }}
        >
          1 USD 🇺🇸 =
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={rate.toLocaleString("en-US")}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^0-9.]/g, "")
            onChange(Number(cleaned) || 0)
          }}
          className="h-full text-center outline-none border-0 bg-transparent px-2 flex-1 min-w-0"
          style={{
            fontFamily: '"Noto Serif", Inter, "Noto Sans", sans-serif',
            fontSize: "15px",
            color: "#494949",
            fontWeight: 600,
          }}
        />
        <span
          className="flex items-center gap-1 pl-2 h-full whitespace-nowrap"
          style={{ fontSize: "13px", color: "#9CA3AF" }}
        >
          KHR 🇰🇭
        </span>
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Exchange rate info"
                className="inline-flex items-center justify-center rounded-full bg-gray-700 hover:bg-gray-800 text-white ml-1.5 mr-1.5 flex-shrink-0 leading-none p-0"
                style={{ width: "14px", height: "14px", fontSize: "9px", fontWeight: 700 }}
              >
                ?
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              <div>Rate is based on NBC</div>
              <div>{sourceDate}</div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}
