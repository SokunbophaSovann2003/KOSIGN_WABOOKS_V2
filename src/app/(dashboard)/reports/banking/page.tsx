"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { ReportTileCard, type ReportTile } from "@/components/reports/ReportTileCard"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"
import { ROUTES } from "@/constants/routes"
import { Wallet, Banknote } from "lucide-react"

interface ReportDef extends Omit<ReportTile, "title" | "description"> {
  titleKey: TranslationKey
  descKey: TranslationKey
}

const REPORTS: ReportDef[] = [
  {
    href: ROUTES.REPORTS_DAILY_CASH,
    titleKey: "reports.banking.dailyCash",
    descKey: "reports.banking.dailyCashDesc",
    icon: Wallet,
    iconColor: "text-[#0069B9]",
  },
  {
    href: ROUTES.REPORTS_DAILY_FINANCIAL,
    titleKey: "reports.banking.dailyFinancial",
    descKey: "reports.banking.dailyFinancialDesc",
    icon: Banknote,
    iconColor: "text-emerald-600",
  },
]

export default function BankingReportsLanding() {
  const { t } = useTranslation()

  return (
    <div>
      <PageHeader
        title={t("reports.banking.title")}
        description={t("reports.banking.subtitle")}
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
