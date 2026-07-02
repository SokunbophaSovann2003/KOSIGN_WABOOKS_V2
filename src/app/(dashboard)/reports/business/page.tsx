"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { ReportTileCard, type ReportTile } from "@/components/reports/ReportTileCard"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"
import { ROUTES } from "@/constants/routes"
import { PieChart, BarChart3, ReceiptText, ArrowDownLeft, ArrowUpRight, TrendingUp } from "lucide-react"

interface ReportDef extends Omit<ReportTile, "title" | "description"> {
  titleKey: TranslationKey
  descKey: TranslationKey
}

const REPORTS: ReportDef[] = [
  {
    href: ROUTES.REPORTS_BUSINESS_STATUS,
    titleKey: "reports.business.businessStatus",
    descKey: "reports.business.businessStatusDesc",
    icon: PieChart,
    iconColor: "text-[#0069B9]",
  },
  {
    href: ROUTES.REPORTS_SALES_LEDGER,
    titleKey: "reports.business.salesLedger",
    descKey: "reports.business.salesLedgerDesc",
    icon: BarChart3,
    iconColor: "text-emerald-600",
  },
  {
    href: ROUTES.REPORTS_EXPENSE_LEDGER,
    titleKey: "reports.business.expenseLedger",
    descKey: "reports.business.expenseLedgerDesc",
    icon: ReceiptText,
    iconColor: "text-red-600",
  },
  {
    href: ROUTES.REPORTS_AR,
    titleKey: "reports.business.accountReceivables",
    descKey: "reports.business.accountReceivablesDesc",
    icon: ArrowDownLeft,
    iconColor: "text-[#0069B9]",
  },
  {
    href: ROUTES.REPORTS_AP,
    titleKey: "reports.business.accountPayables",
    descKey: "reports.business.accountPayablesDesc",
    icon: ArrowUpRight,
    iconColor: "text-red-600",
  },
  {
    href: ROUTES.REPORTS_PL,
    titleKey: "reports.business.profitLoss",
    descKey: "reports.business.profitLossDesc",
    icon: TrendingUp,
    iconColor: "text-green-600",
  },
]

export default function BusinessReportsLanding() {
  const { t } = useTranslation()

  return (
    <div>
      <PageHeader
        title={t("reports.business.title")}
        description={t("reports.business.subtitle")}
        className="border-b border-gray-200 pb-4 mb-6"
      />

      <div className="flex flex-wrap gap-4">
        {REPORTS.map((r) => (
          <ReportTileCard
            key={r.href}
            href={r.href}
            title={t(r.titleKey)}
            description={t(r.descKey)}
            icon={r.icon}
            iconColor={r.iconColor}
          />
        ))}
      </div>
    </div>
  )
}
