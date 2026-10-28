"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useTranslation } from "@/hooks/useTranslation"
import { ROUTES } from "@/constants/routes"
import { TrendingUp, TrendingDown, DollarSign, Wallet, ArrowDownLeft, ArrowUpRight, ArrowRight, Clock, CheckCircle2, AlertCircle, FileText } from "lucide-react"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { mockApprovals } from "@/lib/mockData/approvals.mock"
import { startOfMonth, startOfQuarter, startOfYear, subMonths, isAfter, isBefore } from "date-fns"
import { parseDDMMYYYY } from "@/lib/utils"

const REVENUE_COLOR = "#0069B9"
const EXPENSE_COLOR = "#EF4444"
const PROFIT_COLOR = "#10B981"

function getPeriodRange(period: string): { from: Date; to: Date } {
  const now = new Date()
  switch (period) {
    case "lastMonth": {
      const start = startOfMonth(subMonths(now, 1))
      const end = startOfMonth(now)
      return { from: start, to: end }
    }
    case "thisQuarter":
      return { from: startOfQuarter(now), to: now }
    case "thisYear":
      return { from: startOfYear(now), to: now }
    default: // thisMonth
      return { from: startOfMonth(now), to: now }
  }
}

export default function OverallReportsDashboard() {
  const { t } = useTranslation()
  const [period, setPeriod] = useState("thisMonth")

  const { totals, openInvoices, overdueInvoices, paidInvoices, pendingApprovals, topCustomers, topSuppliers, recent } = useMemo(() => {
    const { from, to } = getPeriodRange(period)
    const inRange = (dateStr: string) => {
      try {
        const d = parseDDMMYYYY(dateStr)
        return !isBefore(d, from) && !isAfter(d, to)
      } catch {
        return false
      }
    }

    const filteredInv = mockInvoices.filter(i => inRange(i.date))
    const filteredBills = mockBills.filter(b => inRange(b.date))

    const totalRevenue = filteredInv.reduce((s, i) => s + i.total, 0)
    const totalExpenses = filteredBills.reduce((s, b) => s + b.total, 0)
    const netProfit = totalRevenue - totalExpenses

    const openInv = filteredInv.filter(i => i.status === "Open").length
    const overdueInv = filteredInv.filter(i => i.status === "Overdue").length
    const paidInv = filteredInv.filter(i => i.status === "Paid").length
    const pending = mockApprovals.filter(a => a.status === "Pending").length

    const customerMap = new Map<string, { name: string; total: number; count: number }>()
    filteredInv.forEach(i => {
      const cur = customerMap.get(i.contactName) || { name: i.contactName, total: 0, count: 0 }
      cur.total += i.total
      cur.count += 1
      customerMap.set(i.contactName, cur)
    })
    const topCus = Array.from(customerMap.values()).sort((a, b) => b.total - a.total).slice(0, 5)

    const supplierMap = new Map<string, { name: string; total: number; count: number }>()
    filteredBills.forEach(b => {
      const cur = supplierMap.get(b.name) || { name: b.name, total: 0, count: 0 }
      cur.total += b.total
      cur.count += 1
      supplierMap.set(b.name, cur)
    })
    const topSup = Array.from(supplierMap.values()).sort((a, b) => b.total - a.total).slice(0, 5)

    const invItems = filteredInv.slice(0, 3).map(i => ({
      id: `inv-${i.id}`, date: i.date, type: "invoice", name: i.contactName, amount: i.total, ref: i.invoiceNo,
    }))
    const billItems = filteredBills.slice(0, 3).map(b => ({
      id: `bill-${b.id}`, date: b.date, type: "bill", name: b.name, amount: b.total, ref: b.billNo,
    }))
    const rec = [...invItems, ...billItems].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)

    return {
      totals: { totalRevenue, totalExpenses, netProfit },
      openInvoices: openInv,
      overdueInvoices: overdueInv,
      paidInvoices: paidInv,
      pendingApprovals: pending,
      topCustomers: topCus,
      topSuppliers: topSup,
      recent: rec,
    }
  }, [period])

  const fmtUsd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const profitMargin = totals.totalRevenue > 0 ? ((totals.netProfit / totals.totalRevenue) * 100) : 0

  // 6-month revenue vs expenses trend — computed from live data
  const trendData = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, i) => {
      const m = subMonths(now, 5 - i)
      const mStart = startOfMonth(m)
      const mEnd = startOfMonth(subMonths(m, -1))
      const label = m.toLocaleString("default", { month: "short" })
      const revenue = mockInvoices
        .filter(inv => { try { const d = parseDDMMYYYY(inv.date); return !isBefore(d, mStart) && isBefore(d, mEnd) } catch { return false } })
        .reduce((s, inv) => s + inv.total, 0)
      const expenses = mockBills
        .filter(b => { try { const d = parseDDMMYYYY(b.date); return !isBefore(d, mStart) && isBefore(d, mEnd) } catch { return false } })
        .reduce((s, b) => s + b.total, 0)
      return { month: label, revenue: Math.round(revenue), expenses: Math.round(expenses) }
    })
  }, [])

  // P&L breakdown pie data
  const pieData = [
    { name: t("reports.overall.charts.revenue"), value: Math.round(totals.totalRevenue), color: REVENUE_COLOR },
    { name: t("reports.overall.charts.expenses"), value: Math.round(totals.totalExpenses), color: EXPENSE_COLOR },
    { name: t("reports.overall.charts.profit"), value: Math.max(0, Math.round(totals.netProfit)), color: PROFIT_COLOR },
  ]

  // A/R aging mock
  const agingData = [
    { bucket: t("reports.overall.aging.current"), amount: 1250 },
    { bucket: t("reports.overall.aging.days30"), amount: 820 },
    { bucket: t("reports.overall.aging.days60"), amount: 420 },
    { bucket: t("reports.overall.aging.days90"), amount: 210 },
    { bucket: t("reports.overall.aging.over90"), amount: 90 },
  ]

  return (
    <div>
      <PageHeader
        title={t("reports.overall.title")}
        description={t("reports.overall.subtitle")}
        action={
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="thisMonth">{t("reports.overall.periods.thisMonth")}</SelectItem>
              <SelectItem value="lastMonth">{t("reports.overall.periods.lastMonth")}</SelectItem>
              <SelectItem value="thisQuarter">{t("reports.overall.periods.thisQuarter")}</SelectItem>
              <SelectItem value="thisYear">{t("reports.overall.periods.thisYear")}</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {/* Top KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiStat
          label={t("reports.overall.kpi.totalRevenue")}
          value={fmtUsd(totals.totalRevenue)}
          icon={TrendingUp}
          accent="text-green-600"
          bgAccent="bg-green-50"
          delta="+12.4%"
          deltaPositive
        />
        <KpiStat
          label={t("reports.overall.kpi.totalExpenses")}
          value={fmtUsd(totals.totalExpenses)}
          icon={TrendingDown}
          accent="text-red-600"
          bgAccent="bg-red-50"
          delta="+4.1%"
        />
        <KpiStat
          label={t("reports.overall.kpi.netProfit")}
          value={fmtUsd(totals.netProfit)}
          icon={DollarSign}
          accent={totals.netProfit >= 0 ? "text-blue-600" : "text-red-600"}
          bgAccent="bg-blue-50"
          delta={`${profitMargin.toFixed(1)}%`}
          deltaPositive={totals.netProfit >= 0}
          deltaLabel="margin"
        />
        <KpiStat
          label={t("reports.overall.kpi.cashBalance")}
          value={fmtUsd(40224.5)}
          icon={Wallet}
          accent="text-indigo-600"
          bgAccent="bg-indigo-50"
          delta="+$8.5k"
          deltaPositive
        />
      </div>

      {/* Status counter row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <CounterCard icon={FileText} color="text-blue-600" bg="bg-blue-50" label={t("reports.overall.status.openInvoices")} count={openInvoices} suffix={t("reports.overall.status.documents")} />
        <CounterCard icon={AlertCircle} color="text-red-600" bg="bg-red-50" label={t("reports.overall.status.overdueInvoices")} count={overdueInvoices} suffix={t("reports.overall.status.documents")} />
        <CounterCard icon={CheckCircle2} color="text-green-600" bg="bg-green-50" label={t("reports.overall.status.paidInvoices")} count={paidInvoices} suffix={t("reports.overall.status.documents")} />
        <CounterCard icon={Clock} color="text-yellow-600" bg="bg-yellow-50" label={t("reports.overall.status.pendingApprovals")} count={pendingApprovals} suffix={t("reports.overall.status.documents")} />
      </div>

      {/* Chart row: Revenue/Expenses trend + P&L pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("reports.overall.charts.revenueVsExpenses")}</CardTitle>
            <CardDescription className="text-xs">{t("reports.overall.charts.revenueVsExpensesSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => fmtUsd(v)} contentStyle={{ fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="revenue" name={t("reports.overall.charts.revenue")} stroke={REVENUE_COLOR} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="expenses" name={t("reports.overall.charts.expenses")} stroke={EXPENSE_COLOR} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("reports.overall.charts.profitBreakdown")}</CardTitle>
            <CardDescription className="text-xs">{t("reports.overall.charts.profitBreakdownSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => fmtUsd(v)} contentStyle={{ fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Aging + Top customers/suppliers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("reports.overall.aging.title")}</CardTitle>
            <CardDescription className="text-xs">{t("reports.overall.aging.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={agingData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
                <XAxis dataKey="bucket" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(v: number) => fmtUsd(v)} contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="amount" fill={REVENUE_COLOR} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3 flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">{t("reports.overall.tables.topCustomers")}</CardTitle>
              <CardDescription className="text-xs">{t("reports.overall.tables.topCustomersSubtitle")}</CardDescription>
            </div>
            <Link href={ROUTES.REPORTS_AR} className="text-xs text-[#0069B9] hover:underline inline-flex items-center">
              {t("reports.overall.tables.viewAll")} <ArrowRight className="h-3 w-3 ml-0.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {topCustomers.map((c, idx) => (
                <div key={c.name} className="flex items-center justify-between py-1.5 border-b last:border-b-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-gray-400 w-4">{idx + 1}.</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-800 truncate">{c.name}</p>
                      <p className="text-[10px] text-gray-400">{c.count} {t("reports.overall.tables.invoices")}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-green-600 flex-shrink-0">{fmtUsd(c.total)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3 flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">{t("reports.overall.tables.topSuppliers")}</CardTitle>
              <CardDescription className="text-xs">{t("reports.overall.tables.topSuppliersSubtitle")}</CardDescription>
            </div>
            <Link href={ROUTES.REPORTS_AP} className="text-xs text-[#0069B9] hover:underline inline-flex items-center">
              {t("reports.overall.tables.viewAll")} <ArrowRight className="h-3 w-3 ml-0.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {topSuppliers.map((s, idx) => (
                <div key={s.name} className="flex items-center justify-between py-1.5 border-b last:border-b-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-gray-400 w-4">{idx + 1}.</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-800 truncate">{s.name}</p>
                      <p className="text-[10px] text-gray-400">{s.count} {t("reports.overall.tables.bills")}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-red-600 flex-shrink-0">{fmtUsd(s.total)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("reports.overall.tables.recentActivity")}</CardTitle>
          <CardDescription className="text-xs">{t("reports.overall.tables.recentActivitySubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-gray-500 uppercase tracking-wide">
                  <th className="text-left py-2 font-bold">{t("reports.overall.tables.date")}</th>
                  <th className="text-left py-2 font-bold">{t("reports.overall.tables.type")}</th>
                  <th className="text-left py-2 font-bold">{t("reports.overall.tables.description")}</th>
                  <th className="text-right py-2 font-bold">{t("reports.overall.tables.amount")}</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(r => (
                  <tr key={r.id} className="border-b last:border-b-0 hover:bg-gray-50">
                    <td className="py-2.5 text-gray-500">{r.date}</td>
                    <td className="py-2.5">
                      {r.type === "invoice" ? (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                          <ArrowDownLeft className="h-3 w-3 mr-1" />
                          {t("reports.overall.tables.invoices")}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                          <ArrowUpRight className="h-3 w-3 mr-1" />
                          {t("reports.overall.tables.bills")}
                        </Badge>
                      )}
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#0069B9]">{r.ref}</span>
                        <span className="text-gray-600">·</span>
                        <span className="text-gray-700">{r.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right font-semibold">
                      <span className={r.type === "invoice" ? "text-green-600" : "text-red-600"}>
                        {r.type === "invoice" ? "+" : "-"}{fmtUsd(r.amount)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function KpiStat({
  label, value, icon: Icon, accent, bgAccent, delta, deltaPositive, deltaLabel,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  accent: string
  bgAccent: string
  delta?: string
  deltaPositive?: boolean
  deltaLabel?: string
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4 px-4">
        <div className="flex items-start justify-between mb-3">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{label}</span>
          <div className={`p-2 rounded-lg ${bgAccent}`}>
            <Icon className={`h-4 w-4 ${accent}`} />
          </div>
        </div>
        <p className={`text-2xl font-bold ${accent}`}>{value}</p>
        {delta && (
          <p className="text-[11px] text-gray-500 mt-1">
            <span className={deltaPositive ? "text-green-600 font-bold" : "text-red-600 font-bold"}>{delta}</span>
            {deltaLabel && <span className="ml-1">{deltaLabel}</span>}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function CounterCard({
  icon: Icon, color, bg, label, count, suffix,
}: {
  icon: React.ComponentType<{ className?: string }>
  color: string
  bg: string
  label: string
  count: number
  suffix: string
}) {
  return (
    <Card>
      <CardContent className="py-3 px-4 flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg}`}>
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-lg font-bold text-gray-800">
            {count} <span className="text-[10px] font-normal text-gray-400">{suffix}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
