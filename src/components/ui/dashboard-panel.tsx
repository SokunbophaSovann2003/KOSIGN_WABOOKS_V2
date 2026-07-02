"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { cn } from "@/lib/utils"

export interface DashboardStat {
  label: string
  value: string | number
  variant?: "default" | "success" | "danger" | "warning" | "info"
  sub?: string
}

export interface DashboardChartData {
  name: string
  value: number
  value2?: number
}

interface DashboardPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  stats: DashboardStat[]
  chartData?: DashboardChartData[]
  chartLabel?: string
  chartLabel2?: string
}

const variantColors: Record<string, string> = {
  default: "text-gray-800",
  success: "text-green-600",
  danger: "text-red-600",
  warning: "text-yellow-600",
  info: "text-blue-600",
}

export function DashboardPanel({
  open,
  onOpenChange,
  title,
  stats,
  chartData,
  chartLabel = "Amount",
  chartLabel2,
}: DashboardPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat, i) => (
            <div
              key={i}
              className="rounded-lg border bg-gray-50 p-3"
            >
              <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
              <p
                className={cn(
                  "text-lg font-bold",
                  variantColors[stat.variant || "default"]
                )}
              >
                {stat.value}
              </p>
              {stat.sub && (
                <p className="text-xs text-gray-400 mt-0.5">{stat.sub}</p>
              )}
            </div>
          ))}
        </div>

        {/* Chart */}
        {chartData && chartData.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 mb-2">
              Monthly Overview
            </p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: "1px solid #e5e7eb",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill="#0069B9"
                    radius={[4, 4, 0, 0]}
                    name={chartLabel}
                  />
                  {chartLabel2 && (
                    <Bar
                      dataKey="value2"
                      fill="#93c5fd"
                      radius={[4, 4, 0, 0]}
                      name={chartLabel2}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
