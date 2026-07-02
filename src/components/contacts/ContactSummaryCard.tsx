"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { User, Lightbulb } from "lucide-react"
import { useCategoryStore } from "@/stores/categoryStore"
import { cn } from "@/lib/utils"

interface ContactSummaryCardProps {
  companyName: string
  displayName: string
  typeOfSupplier: string
  currency: string
  taxId: string
  categories: string[]
  requiredFields: { label: string; filled: boolean }[]
  lastUpdated?: string
}

const typeLabels: Record<string, string> = {
  taxable_person: "Taxable Person",
  non_taxable: "Non-Taxable",
  overseas_company: "Overseas Company",
}

const categoryColors: Record<string, string> = {
  sales: "bg-blue-100 text-blue-700",
  expenses: "bg-orange-100 text-orange-700",
  others: "bg-gray-100 text-gray-600",
}

export function ContactSummaryCard({
  companyName,
  displayName,
  typeOfSupplier,
  currency,
  taxId,
  categories,
  requiredFields,
  lastUpdated,
}: ContactSummaryCardProps) {
  const { getCategoryById } = useCategoryStore()
  const filledCount = requiredFields.filter((f) => f.filled).length
  const totalCount = requiredFields.length
  const progress = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Contact Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Avatar + Name */}
          <div className="flex flex-col items-center text-center pb-3 border-b">
            <div className="h-14 w-14 rounded-full bg-gray-100 flex items-center justify-center mb-2">
              <User className="h-7 w-7 text-gray-400" />
            </div>
            <p className="text-sm font-semibold text-gray-800 truncate max-w-full">
              {companyName || "Company Name"}
            </p>
            <p className="text-xs text-gray-500 truncate max-w-full">
              {displayName || "Display Name"}
            </p>
          </div>

          {/* Details */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Type</span>
              <span className="font-medium text-gray-700">
                {typeLabels[typeOfSupplier] || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Currency</span>
              <span className="font-medium text-gray-700">{currency || "—"}</span>
            </div>
            {taxId && (
              <div className="flex justify-between">
                <span className="text-gray-500">Tax ID</span>
                <span className="font-medium font-mono text-gray-700 text-xs">{taxId}</span>
              </div>
            )}
            {lastUpdated && (
              <div className="flex justify-between">
                <span className="text-gray-500">Last updated</span>
                <span className="text-gray-700 text-xs">{lastUpdated}</span>
              </div>
            )}
          </div>

          {/* Categories */}
          {categories.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1.5">Categories</p>
              <div className="flex flex-wrap gap-1">
                {categories.map((catId) => {
                  const cat = getCategoryById(catId)
                  return (
                    <Badge
                      key={catId}
                      variant="outline"
                      className={cn("text-xs", categoryColors[catId] || "bg-purple-100 text-purple-700")}
                    >
                      {cat?.name || catId}
                    </Badge>
                  )
                })}
              </div>
            </div>
          )}

          {/* Completion Progress */}
          <div className="pt-2 border-t">
            <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Completion</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-1.5">
              <div
                className="bg-[#0069B9] h-2 rounded-full transition-all duration-300 !text-white hover:!text-white"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-gray-500">
              {filledCount} of {totalCount} required fields
            </p>
            <div className="mt-2 space-y-1">
              {requiredFields.map((field) => (
                <div key={field.label} className="flex items-center gap-1.5 text-xs">
                  <span className={field.filled ? "text-green-500" : "text-gray-300"}>
                    {field.filled ? "✓" : "○"}
                  </span>
                  <span className={field.filled ? "text-gray-600" : "text-gray-400"}>
                    {field.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center gap-1.5 mb-2">
            <Lightbulb className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-medium text-gray-700">Tips</span>
          </div>
          <ul className="space-y-2 text-xs text-gray-500">
            <li className="flex gap-1.5">
              <span className="text-gray-400 shrink-0">•</span>
              <span>Use <strong>MoC Business Info</strong> to auto-fill company details from Ministry of Commerce</span>
            </li>
            <li className="flex gap-1.5">
              <span className="text-gray-400 shrink-0">•</span>
              <span>Tax ID format: <code className="text-xs bg-gray-100 px-1 rounded">K001-XXXXXXXXX</code> (local), <code className="text-xs bg-gray-100 px-1 rounded">N-XXXXXXXXX</code> (overseas)</span>
            </li>
            <li className="flex gap-1.5">
              <span className="text-gray-400 shrink-0">•</span>
              <span>Phone numbers default to Cambodia (+855)</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
