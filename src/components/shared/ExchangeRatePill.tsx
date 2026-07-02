"use client"

interface ExchangeRatePillProps {
  rate: number
  /** Omit (or pass readOnly) to render a non-editable display card. */
  onChange?: (rate: number) => void
  /** Pill width. Defaults to filling the parent (100%). */
  width?: string | number
  /** Pill height. Defaults to 30px (matches the editable contact field in forms). */
  height?: string | number
  /** Render as a non-editable display card (grey, no input). */
  readOnly?: boolean
  className?: string
}

/**
 * V1-style USD↔KHR exchange rate card:
 *   [ 1 USD 🇺🇸 = | 4,026 | KHR 🇰🇭 ]
 * Shown whenever the contact's currency is USD — in create, edit, and detail
 * (read-only) views of Quotation, Purchase Order, Bill, and Invoice documents.
 */
export function ExchangeRatePill({
  rate,
  onChange,
  width = "100%",
  height = "30px",
  readOnly = false,
  className,
}: ExchangeRatePillProps) {
  const ro = readOnly || !onChange
  const borderColor = ro ? "#E5E7EB" : "#D1D5DB"
  const serif = 'Inter, "Noto Sans Khmer", "Noto Sans KR", sans-serif'

  return (
    <div
      className={className}
      style={{
        width,
        color: "#494949",
        fontSize: "13px",
        fontFamily: serif,
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        className="flex items-center border rounded-lg overflow-hidden w-full"
        style={{ height, backgroundColor: ro ? "#F5F5F5" : "#fff", borderColor }}
      >
        <span
          className="flex items-center gap-1 pl-3 pr-3 border-r h-full whitespace-nowrap"
          style={{ fontSize: "13px", color: "#494949", borderColor }}
        >
          1 USD 🇺🇸 =
        </span>
        {ro ? (
          <span
            className="h-full flex-1 min-w-0 flex items-center justify-center px-2"
            style={{
              fontFamily: serif,
              fontSize: "15px",
              color: "#494949",
              fontWeight: 600,
            }}
          >
            {rate.toLocaleString("en-US")}
          </span>
        ) : (
          <input
            type="text"
            inputMode="decimal"
            value={rate.toLocaleString("en-US")}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^0-9.]/g, "")
              onChange?.(Number(cleaned) || 0)
            }}
            className="h-full text-center outline-none border-0 bg-transparent px-2 flex-1 min-w-0"
            style={{
              fontFamily: serif,
              fontSize: "15px",
              color: "#494949",
              fontWeight: 600,
              border: "none",
            }}
          />
        )}
        <span
          className="flex items-center gap-1 pl-2 pr-3 h-full whitespace-nowrap"
          style={{ fontSize: "13px", color: "#9CA3AF" }}
        >
          KHR 🇰🇭
        </span>
      </div>
    </div>
  )
}
