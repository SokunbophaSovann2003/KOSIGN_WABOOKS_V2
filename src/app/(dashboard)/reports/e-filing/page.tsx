"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { ReportTileCard, type ReportTile } from "@/components/reports/ReportTileCard"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"
import { ROUTES } from "@/constants/routes"
import { TrendingUp, ShoppingCart, Users, Receipt } from "lucide-react"

interface ReportDef extends Omit<ReportTile, "title" | "description"> {
  titleKey: TranslationKey
  descKey: TranslationKey
}

const REPORTS: ReportDef[] = [
  {
    href: ROUTES.REPORTS_EFILING_SALES,
    titleKey: "reports.efiling.sales",
    descKey: "reports.efiling.salesDesc",
    icon: TrendingUp,
    iconColor: "text-emerald-600",
  },
  {
    href: ROUTES.REPORTS_EFILING_PURCHASES,
    titleKey: "reports.efiling.purchases",
    descKey: "reports.efiling.purchasesDesc",
    icon: ShoppingCart,
    iconColor: "text-[#0069B9]",
  },
  {
    href: ROUTES.REPORTS_EFILING_SALARY,
    titleKey: "reports.efiling.salary",
    descKey: "reports.efiling.salaryDesc",
    icon: Users,
    iconColor: "text-indigo-600",
  },
  {
    href: ROUTES.REPORTS_EFILING_WHT,
    titleKey: "reports.efiling.withholdingTax",
    descKey: "reports.efiling.withholdingTaxDesc",
    icon: Receipt,
    iconColor: "text-red-600",
  },
]

export default function EFilingReportsLanding() {
  const { t } = useTranslation()

  return (
    <div>
      <PageHeader
        title={t("reports.efiling.title")}
        description={t("reports.efiling.subtitle")}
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
