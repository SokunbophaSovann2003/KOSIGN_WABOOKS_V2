"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Clock, CheckCircle2, XCircle, FileText } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { SearchInput } from "@/components/shared/SearchInput"
import { Badge } from "@/components/ui/badge"
import { mockApprovals, type Approval, type ApprovalStatus } from "@/lib/mockData/approvals.mock"
import { cn } from "@/lib/utils"

const statusConfig: Record<ApprovalStatus, { icon: React.ReactNode; label: string; className: string }> = {
  Pending: { icon: <Clock className="h-3 w-3" />, label: "Pending", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  Completed: { icon: <CheckCircle2 className="h-3 w-3" />, label: "Completed", className: "bg-green-100 text-green-700 border-green-200" },
  Rejected: { icon: <XCircle className="h-3 w-3" />, label: "Rejected", className: "bg-red-100 text-red-700 border-red-200" },
  Draft: { icon: <FileText className="h-3 w-3" />, label: "Draft", className: "bg-gray-100 text-gray-600 border-gray-200" },
}

function initials(name: string): string {
  if (!name) return "?"
  return name.split(/\s+/).map((p) => p[0]?.toUpperCase()).filter(Boolean).slice(0, 2).join("")
}

type ApprovalTab = "all" | "pending" | "inProgress" | "completed" | "rejected" | "draft"

const TABS: { key: ApprovalTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "inProgress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "rejected", label: "Rejected" },
  { key: "draft", label: "Draft" },
]

function matchesTab(a: Approval, tab: ApprovalTab): boolean {
  switch (tab) {
    case "all":
      return true
    case "pending":
      // Pending = has no approver assigned yet (not started)
      return a.status === "Pending" && !a.approver
    case "inProgress":
      // In Progress = pending with an approver actively working on it
      return a.status === "Pending" && !!a.approver
    case "completed":
      return a.status === "Completed"
    case "rejected":
      return a.status === "Rejected"
    case "draft":
      return a.status === "Draft"
  }
}

export default function BoardApprovalListPage() {
  const [approvals, setApprovals] = useState<Approval[]>([])
  const [search, setSearch] = useState("")
  const [tab, setTab] = useState<ApprovalTab>("all")

  useEffect(() => {
    setApprovals([...mockApprovals])
  }, [])

  const counts = useMemo(() => {
    const c: Record<ApprovalTab, number> = { all: 0, pending: 0, inProgress: 0, completed: 0, rejected: 0, draft: 0 }
    for (const a of approvals) {
      c.all++
      for (const t of TABS) {
        if (t.key !== "all" && matchesTab(a, t.key)) c[t.key]++
      }
    }
    return c
  }, [approvals])

  const filtered = useMemo(() => {
    const byTab = approvals.filter((a) => matchesTab(a, tab))
    if (!search.trim()) return byTab
    const q = search.toLowerCase()
    return byTab.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.documentNo.toLowerCase().includes(q) ||
        a.requestor.toLowerCase().includes(q),
    )
  }, [approvals, search, tab])

  return (
    <div>
      <PageHeader title="Approval" description="Approval posts on the Board" />

      <div className="flex items-center gap-4 border-b mb-4 -mt-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "py-2 text-sm font-medium border-b-2 -mb-px flex items-center gap-2",
              tab === t.key
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700",
            )}
          >
            {t.label}
            <span
              className={cn(
                "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-medium",
                tab === t.key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600",
              )}
            >
              {counts[t.key]}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-4 max-w-md">
        <SearchInput initialValue={search} onSearch={setSearch} placeholder="Search by title, doc no, or requestor..." />
      </div>
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <p className="text-sm text-gray-400 italic py-8 text-center">No approvals found</p>
        ) : (
          filtered.map((a) => {
            const sc = statusConfig[a.status]
            const totalParts: string[] = []
            if (a.totalAmountUSD > 0) totalParts.push(`$${a.totalAmountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`)
            if (a.totalAmountKHR > 0) totalParts.push(`R${a.totalAmountKHR.toLocaleString()}`)
            const totalLabel = totalParts.length > 0 ? totalParts.join(" / ") : "—"
            return (
              <Link
                key={a.id}
                href={`/board/approval/${encodeURIComponent(a.documentNo)}`}
                className="block rounded-md border bg-white p-4 hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-xs font-semibold shrink-0">
                    {initials(a.requestor)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-800">{a.requestor}</span>
                      <span className="text-xs text-gray-500">{a.requestedDate}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{a.requestType}</p>
                    <h3 className="text-base font-semibold text-gray-900 mt-1">{a.title || a.documentType}</h3>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <Badge className={cn("inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium border", sc.className)}>
                        {sc.icon} {sc.label}
                      </Badge>
                      <span className="text-xs text-gray-500 font-mono">{a.documentNo}</span>
                      <span className="text-xs text-gray-700">{totalLabel}</span>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  )
}
