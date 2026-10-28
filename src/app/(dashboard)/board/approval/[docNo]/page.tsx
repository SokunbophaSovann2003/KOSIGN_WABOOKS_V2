"use client"

import { useEffect, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, MoreHorizontal, ListChecks, Clock, CheckCircle2, XCircle, FileText, Printer, Edit, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CommentsThread } from "@/components/board/CommentsThread"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { deleteApproval, mockApprovals, saveApprovals, type Approval, type ApprovalLineItem, type ApprovalStatus } from "@/lib/mockData/approvals.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { ApprovalDrawer } from "@/components/expenses/ApprovalDrawer"
import { BillDetailModal } from "@/components/purchases/BillDetailModal"
import { ReceiptDetailModal } from "@/components/expenses/ReceiptDetailModal"
import type { Bill } from "@/types/bill.types"
import type { Receipt } from "@/types/receipt.types"
import { cn } from "@/lib/utils"

const statusConfig: Record<ApprovalStatus, { icon: React.ReactNode; label: string; className: string }> = {
  Pending: { icon: <Clock className="h-3.5 w-3.5" />, label: "Pending", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  Completed: { icon: <CheckCircle2 className="h-3.5 w-3.5" />, label: "Completed", className: "bg-green-100 text-green-700 border-green-200" },
  Rejected: { icon: <XCircle className="h-3.5 w-3.5" />, label: "Rejected", className: "bg-red-100 text-red-700 border-red-200" },
  Draft: { icon: <FileText className="h-3.5 w-3.5" />, label: "Draft", className: "bg-gray-100 text-gray-600 border-gray-200" },
}

function initials(name: string): string {
  if (!name) return "?"
  return name
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase())
    .filter(Boolean)
    .slice(0, 2)
    .join("")
}

export default function ApprovalBoardDetailPage() {
  const params = useParams<{ docNo: string }>()
  const router = useRouter()
  const docNo = decodeURIComponent(params.docNo)
  const [approval, setApproval] = useState<Approval | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [previewBill, setPreviewBill] = useState<Bill | null>(null)
  const [previewReceipt, setPreviewReceipt] = useState<Receipt | null>(null)
  const [editDrawerOpen, setEditDrawerOpen] = useState(false)
  const showConfirm = useConfirmStore((s) => s.show)

  useEffect(() => {
    const a = mockApprovals.find((x) => x.documentNo === docNo)
    setApproval(a ?? null)
  }, [docNo])

  function handlePrint() {
    setMenuOpen(false)
    window.print()
  }
  function handleEdit() {
    setMenuOpen(false)
    setEditDrawerOpen(true)
  }
  function handleEditSave(updated: Approval) {
    const idx = mockApprovals.findIndex((x) => x.id === approval?.id)
    if (idx >= 0) {
      // Preserve identity and original audit fields — the drawer's submit handler
      // sets requestor=currentUser and date=today, which is correct for new approvals
      // but wrong on edit.
      mockApprovals[idx] = {
        ...updated,
        id: approval!.id,
        documentNo: approval!.documentNo,
        requestor: approval!.requestor,
        date: approval!.date,
      }
      saveApprovals()
      setApproval(mockApprovals[idx])
    }
    setEditDrawerOpen(false)
  }
  async function handleDelete() {
    setMenuOpen(false)
    if (!approval) return
    const confirmed = await showConfirm(`Delete "${approval.title || approval.documentType}"?`)
    if (!confirmed) return
    deleteApproval(approval.id)
    router.push("/board")
  }

  if (!approval) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <p className="text-sm text-gray-500">Approval &quot;{docNo}&quot; not found.</p>
          <Button variant="link" onClick={() => router.push("/expenses/approvals")}>Back to Approvals</Button>
        </div>
      </div>
    )
  }

  const sc = statusConfig[approval.status]
  const totalParts: string[] = []
  if (approval.totalAmountUSD > 0) totalParts.push(`USD ${approval.totalAmountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`)
  if (approval.totalAmountKHR > 0) totalParts.push(`KHR ${approval.totalAmountKHR.toLocaleString()}`)
  const totalLabel = totalParts.length > 0 ? totalParts.join(" / ") : "—"

  return (
    <div className="-m-6 grid grid-cols-[1fr_320px] min-h-[calc(100vh-56px)]">
      {/* Main content */}
      <div className="bg-white">
        <div className="h-12 px-6 flex items-center border-b text-sm">
          <Link href="/board" className="text-gray-500 hover:text-gray-700">Home</Link>
          <span className="mx-2 text-gray-300">{">"}</span>
          <span className="text-gray-800 font-medium">{approval.documentType}</span>
        </div>

        <div className="px-8 py-6 max-w-5xl relative">
          {approval.status === "Completed" && (
            <div
              aria-hidden
              className="pointer-events-none absolute right-16 top-44 -rotate-12 select-none print:hidden"
            >
              <div className="border-[3px] border-red-300/70 rounded-full px-6 py-2 text-3xl font-bold tracking-[0.2em] text-red-300/70">
                PAID
              </div>
            </div>
          )}

          <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-blue-600 hover:underline mb-6">
            <ChevronLeft className="h-4 w-4" /> Back
          </button>

          <div className="flex items-start gap-3 mb-6">
            <div className="h-9 w-9 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-xs font-semibold">
              {initials(approval.requestor)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-800">{approval.requestor}</span>
                <span className="text-xs text-gray-500">{approval.requestedDate}</span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{approval.requestType}</p>
            </div>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-7"
                onClick={() => setMenuOpen((v) => !v)}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[160px] py-1">
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                    {approval.status !== "Completed" && approval.status !== "Rejected" && (
                      <>
                        <button
                          type="button"
                          onClick={handleEdit}
                          className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                        >
                          <Edit className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={handleDelete}
                          className="w-full px-3 py-2 text-sm text-left hover:bg-red-50 flex items-center gap-2 text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-4">{approval.title || approval.documentType}</h1>

          <Badge className={cn("inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border mb-6", sc.className)}>
            {sc.icon} {sc.label}
          </Badge>

          <div className="space-y-3 mb-6">
            <FieldRow icon={<HashIcon />} label="Document No.">
              <span className="font-mono text-sm">{approval.documentNo}</span>
            </FieldRow>
            <FieldRow icon={<TagIcon />} label="Request Type">
              <span className="text-sm">{approval.requestType}</span>
            </FieldRow>
            <FieldRow icon={<CalIcon />} label="Request Date">
              <span className="text-sm">{approval.requestedDate}</span>
            </FieldRow>
            <FieldRow icon={<CalIcon />} label="Scheduled Date">
              <span className="text-sm">{approval.scheduledDate}</span>
            </FieldRow>
            <FieldRow icon={<CoinIcon />} label="Total Amount">
              <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-800">{totalLabel}</span>
            </FieldRow>
            <FieldRow icon={<UserIcon />} label="Approver">
              {approval.approver ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 pl-1 pr-3 py-1 text-xs">
                  <span className="h-5 w-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-semibold">
                    {initials(approval.approver)}
                  </span>
                  <span className="text-gray-800">{approval.approver}</span>
                  <span className="text-gray-500">
                    is {approval.status === "Completed" ? "completed" : approval.status === "Rejected" ? "rejected" : "pending for approval"}
                  </span>
                  {approval.status === "Pending" && (
                    <span className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-yellow-400 text-white text-[10px]">
                      <Clock className="h-3 w-3" />
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-sm text-gray-400">No approver assigned</span>
              )}
            </FieldRow>
          </div>

          {approval.description ? (
            <p className="text-sm text-gray-700 whitespace-pre-wrap mb-2">{approval.description}</p>
          ) : (
            <p className="text-sm text-gray-400 italic mb-2">No description</p>
          )}

          {approval.lineItems.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-4">
              {approval.lineItems.map((li) => (
                <SourceCard
                  key={li.id}
                  li={li}
                  onOpenBill={setPreviewBill}
                  onOpenReceipt={setPreviewReceipt}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Comments column */}
      <div className="border-l bg-white flex flex-col">
        <CommentsThread threadKey={`approval-${approval.documentNo}`} />
      </div>

      <ApprovalPrintTemplate approval={approval} />

      {previewBill && (
        <BillDetailModal
          open={!!previewBill}
          onOpenChange={(o) => { if (!o) setPreviewBill(null) }}
          bill={previewBill}
          previewOnly
        />
      )}
      {previewReceipt && (
        <ReceiptDetailModal
          open={!!previewReceipt}
          onOpenChange={(o) => { if (!o) setPreviewReceipt(null) }}
          receipt={previewReceipt}
          previewOnly
        />
      )}
      <ApprovalDrawer
        open={editDrawerOpen}
        onClose={() => setEditDrawerOpen(false)}
        approval={approval}
        startInEditMode
        onSave={handleEditSave}
      />
    </div>
  )
}

function SourceCard({
  li,
  onOpenBill,
  onOpenReceipt,
}: {
  li: ApprovalLineItem
  onOpenBill: (b: Bill) => void
  onOpenReceipt: (r: Receipt) => void
}) {
  // Line-item ids created from Bill/Receipt are prefixed "bill-{id}" / "receipt-{id}".
  // For legacy/seed rows that lack a prefix, we render without a source link.
  let sourceLabel = ""
  let onClick: (() => void) | undefined

  if (li.id.startsWith("bill-")) {
    const billId = li.id.slice("bill-".length)
    const bill = mockBills.find((b) => b.id === billId)
    if (bill) {
      sourceLabel = bill.billNo
      onClick = () => onOpenBill(bill)
    }
  } else if (li.id.startsWith("receipt-")) {
    const receiptId = li.id.slice("receipt-".length)
    const receipt = mockReceipts.find((r) => r.id === receiptId)
    if (receipt) {
      sourceLabel = receipt.receiptNo
      onClick = () => onOpenReceipt(receipt)
    }
  }

  const currency = li.amountUSD > 0 ? "USD" : "KHR"
  const amount =
    li.amountUSD > 0
      ? li.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })
      : li.amountKHR.toLocaleString()

  return (
    <div className="rounded-md border bg-white p-4 flex flex-col w-[240px] h-[380px]">
      <div className="flex items-center gap-2 mb-3">
        <ListChecks className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-800">
          {li.purposeAccount || "Line Item"}
        </span>
      </div>

      {li.contact && (
        <p className="text-sm font-semibold text-gray-900 leading-snug">{li.contact}</p>
      )}

      <div className="flex-1" />

      {sourceLabel && (
        <div className="flex justify-end mb-2">
          {onClick ? (
            <button
              type="button"
              onClick={onClick}
              className="text-sm text-blue-600 underline hover:text-blue-700"
            >
              {sourceLabel}
            </button>
          ) : (
            <span className="text-sm text-blue-600 underline">{sourceLabel}</span>
          )}
        </div>
      )}

      <div className="border-t border-dashed border-gray-300 pt-3 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">{currency}</span>
        <span className="text-base font-semibold text-gray-900">{amount}</span>
      </div>
    </div>
  )
}

function ApprovalPrintTemplate({ approval }: { approval: Approval }) {
  const useApprovalTable = useInvoiceSettingsStore((s) => s.useApprovalTableForApproval)
  const blocks = useInvoiceSettingsStore((s) => s.approvalBlocks)
  const showApprovalDate = useInvoiceSettingsStore((s) => s.approvalDate)
  const showLogo = useInvoiceSettingsStore((s) => s.displayLogoOnApproval)
  const showDrafter = useInvoiceSettingsStore((s) => s.displayDrafterOnApproval)
  const columnLabels = useInvoiceSettingsStore((s) => s.approvalColumnLabels)
  const configuredSigners = useInvoiceSettingsStore((s) => s.approvalSigners)
  const logoUrl = useCompanyProfileStore((s) => s.logoUrl)

  const cols = Math.max(1, Math.min(5, blocks))
  const labels = columnLabels.slice(0, cols)
  // When approvalSigners is unconfigured (empty), fall back to per-doc requestor/approver.
  // Once configured, respect each cell verbatim — including intentionally blank columns.
  const fallback = [approval.requestor, approval.approver]
  const signers =
    configuredSigners.length > 0
      ? labels.map((_, i) => configuredSigners[i] ?? "")
      : labels.map((_, i) => fallback[i] ?? "")

  const khrLines = approval.lineItems.filter((li) => li.amountKHR > 0)
  const usdLines = approval.lineItems.filter((li) => li.amountUSD > 0)
  const khrTotal = khrLines.reduce((s, li) => s + li.amountKHR, 0)
  const usdTotal = usdLines.reduce((s, li) => s + li.amountUSD, 0)

  const cell: React.CSSProperties = { border: "1px solid #444", padding: "8px 10px", verticalAlign: "top" }
  const head: React.CSSProperties = { ...cell, fontWeight: 700, textAlign: "left" }
  const sigCell: React.CSSProperties = {
    border: "1px solid #444",
    padding: "8px 14px",
    textAlign: "center",
    minWidth: 100,
  }

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .approval-print, .approval-print * { visibility: visible !important; }
          .approval-print {
            position: absolute !important;
            top: 0; left: 0; right: 0;
            background: white !important;
            color: #000 !important;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 11px;
            display: block !important;
          }
          @page { size: A4 portrait; margin: 12mm; }
        }
        .approval-print { display: none; }
      `}</style>
      <div className="approval-print">
        {/* Header: logo (left) + signature table (right) */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
          <div style={{ width: 140, height: 90, display: "flex", alignItems: "center", justifyContent: "flex-start" }}>
            {showLogo && logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
            ) : showLogo ? (
              <span style={{ fontSize: 64, fontWeight: 700, fontStyle: "italic", color: "#0069B9", lineHeight: 1 }}>W</span>
            ) : null}
          </div>

          {useApprovalTable && (
            <div>
              <table style={{ borderCollapse: "collapse", fontSize: 11 }}>
                <thead>
                  <tr>
                    {labels.map((l, i) => (
                      <th key={i} style={{ ...sigCell, fontWeight: 600 }}>
                        {l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {labels.map((_, i) => (
                      <td key={i} style={{ ...sigCell, height: 48 }}>
                        {signers[i]}
                      </td>
                    ))}
                  </tr>
                  {showApprovalDate && (
                    <tr>
                      {labels.map((_, i) => (
                        <td key={i} style={{ ...sigCell, color: "#888" }}>
                          /
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
              {showDrafter && approval.requestor && (
                <p style={{ marginTop: 6, fontSize: 11, color: "#555", textAlign: "right" }}>
                  Drafter: <span style={{ color: "#000" }}>{approval.requestor}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <h1 style={{ textAlign: "center", fontSize: 16, fontWeight: 700, margin: "8px 0 20px" }}>Approval</h1>

        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <span>
            Document No. <strong>{approval.documentNo}</strong>
          </span>
          <span>
            Requestor <strong>{approval.requestor}</strong>
          </span>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 14 }}>
          <tbody>
            <tr>
              <td style={{ ...cell, width: "12%" }}>Subject</td>
              <td style={{ ...cell, width: "33%" }}>{approval.title || approval.subject || ""}</td>
              <td style={{ ...cell, width: "27%" }}>Requested Date: {approval.requestedDate}</td>
              <td style={{ ...cell, width: "28%" }}>Scheduled Date: {approval.scheduledDate}</td>
            </tr>
            <tr>
              <td style={cell}>Description</td>
              <td colSpan={3} style={{ ...cell, height: 56 }}>
                {approval.description || ""}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginBottom: 10, lineHeight: 1.6 }}>
          <div>
            KHR: Total {khrLines.length} transaction(s) / <strong>KHR R{khrTotal.toLocaleString()}</strong>
          </div>
          <div>
            USD: Total {usdLines.length} transaction(s) /{" "}
            <strong>USD ${usdTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
          </div>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={head}>Name</th>
              <th style={{ ...head, textAlign: "right", width: "15%" }}>Amount</th>
              <th style={{ ...head, width: "25%" }}>Purpose</th>
              <th style={{ ...head, width: "30%" }}>Description</th>
            </tr>
          </thead>
          <tbody>
            {approval.lineItems.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ ...cell, textAlign: "center", color: "#888" }}>
                  —
                </td>
              </tr>
            ) : (
              approval.lineItems.map((li) => {
                const lineCurrency: "USD" | "KHR" = li.amountUSD > 0 ? "USD" : "KHR"
                const amount =
                  lineCurrency === "USD"
                    ? `$${li.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                    : `R${li.amountKHR.toLocaleString()}`
                const namePrefix = `[${lineCurrency}] `
                return (
                  <tr key={li.id}>
                    <td style={cell}>{namePrefix}{li.contact || ""}</td>
                    <td style={{ ...cell, textAlign: "right" }}>{amount}</td>
                    <td style={cell}>{li.purposeAccount}</td>
                    <td style={cell}>{li.description}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

function FieldRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex items-center gap-1.5 w-32 shrink-0 text-xs text-gray-400">
        {icon}
        {label}
      </span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

function HashIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg> }
function TagIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg> }
function CalIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> }
function CoinIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 6v2m0 8v2"/></svg> }
function UserIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> }
