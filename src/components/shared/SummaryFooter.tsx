"use client"

import { cn } from "@/lib/utils"
import { formatCurrency } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"

interface SummaryFooterProps {
  totalKHR: number
  totalUSD: number
  transactionCount?: number
  className?: string
}

export function SummaryFooter({
  totalKHR,
  totalUSD,
  transactionCount,
  className,
}: SummaryFooterProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        "flex items-center justify-between bg-gray-50 border-t px-4 py-3 rounded-b-lg",
        className
      )}
    >
      {transactionCount !== undefined && (
        <span className="text-sm text-gray-500">
          {transactionCount} {t("common.transactions")}
        </span>
      )}
      <div className="flex items-center gap-6 ml-auto">
        <div className="text-right">
          <span className="text-xs text-gray-400 block">{t("common.totalKhr")}</span>
          <span className="text-sm font-semibold text-gray-700">
            {formatCurrency(totalKHR, "KHR")}
          </span>
        </div>
        <div className="text-right">
          <span className="text-xs text-gray-400 block">{t("common.totalUsd")}</span>
          <span className="text-sm font-semibold text-gray-700">
            {formatCurrency(totalUSD, "USD")}
          </span>
        </div>
      </div>
    </div>
  )
}
