"use client"

import { useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Maximize2, Minimize2, RotateCcw, Loader2 } from "lucide-react"
import type { MoCCompany } from "@/types/moc.types"
import { cn } from "@/lib/utils"

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2 py-2 border-b last:border-b-0">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-xs text-gray-800">{value || "—"}</p>
    </div>
  )
}

interface ViewLocalCompanyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  company: MoCCompany
  /** If true, hides Apply button (view-only from Detail page) */
  readOnly?: boolean
  onApply?: (company: MoCCompany) => void
}

export function ViewLocalCompanyModal({
  open,
  onOpenChange,
  company,
  readOnly = false,
  onApply,
}: ViewLocalCompanyModalProps) {
  const [isMaximized, setIsMaximized] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [fetchedAt, setFetchedAt] = useState(company.fetchedAt ?? "—")

  async function handleRefresh() {
    setIsRefreshing(true)
    await new Promise(r => setTimeout(r, 1000))
    const now = new Date()
    setFetchedAt(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ` +
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
    )
    setIsRefreshing(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "overflow-hidden flex flex-col",
          isMaximized ? "max-w-[95vw] h-[95vh]" : "max-w-2xl max-h-[80vh]"
        )}
      >
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between pr-8">
            <DialogTitle className="text-base">View Local Company Details</DialogTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">{fetchedAt}</span>
              <Button
                variant="outline"
                size="sm"
                className="h-[30px] text-xs gap-1"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3" />
                )}
                Refresh
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-7"
                onClick={() => setIsMaximized(!isMaximized)}
              >
                {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* MoC Branding */}
        <div className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-3 flex-shrink-0">
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-600 to-red-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
            MoC
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 font-khmer">ក្រសួងពាណិជ្ជកម្ម</p>
            <p className="text-xs text-gray-500">Ministry of Commerce</p>
          </div>
        </div>

        {/* Fields */}
        <div className="flex-1 overflow-y-auto px-1">
          <div className="divide-y-0">
            <Row label="Company Name (in Khmer)" value={company.businessNameKh} />
            <Row label="Company Name (in English)" value={company.businessNameEn} />
            <Row label="Original Entity Identifier" value={company.originalEntityId} />
            <Row label="Company Status" value={company.companyStatus} />
            <Row label="Incorporation Date" value={company.incorporationDate} />
            <Row label="Re-Registration Date" value={company.reRegistrationDate} />
            <Row label="Tax Identification Number (TIN)" value={company.taxId} />
            <Row label="Tax Registration Date" value={company.taxRegistrationDate} />
            <Row label="Annual Return Last Filed on" value={company.annualReturnLastFiled} />
            <Row label="Business Activities" value={company.businessActivities} />
            <Row label="Business Objective" value={company.businessObjective} />
            <Row label="Main Business Activities" value={company.mainBusinessActivities} />
            <Row label="Number of Employees" value={company.numberOfEmployees} />
            <Row label="Male" value={company.male} />
            <Row label="Female" value={company.female} />
            <Row label="Address" value={company.address} />
            <Row label="Entity Type" value={company.entityType} />
            <Row label="Registered Date" value={company.registeredDate} />
            <Row label="Representative" value={company.representative} />
          </div>
        </div>

        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          {!readOnly && (
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => { onApply?.(company); onOpenChange(false) }}
            >
              Apply
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
