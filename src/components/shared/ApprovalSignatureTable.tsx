"use client"

import Image from "next/image"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

interface ApprovalSignatureTableProps {
  // Optional override of the default columns; falls back to the request lifecycle.
  columnLabels?: string[]
  // Names that pre-fill each column cell (e.g. requestor, approver).
  signers?: (string | null | undefined)[]
  // Drafter name to render below the table when `displayDrafterOnApproval` is on.
  drafter?: string | null
  className?: string
}

const DEFAULT_COLUMN_LABELS = ["Requester", "1st Manager", "Acc. Manager", "BM HQ", "Reviewer"] as const

export function ApprovalSignatureTable({
  columnLabels,
  signers,
  drafter,
  className,
}: ApprovalSignatureTableProps) {
  const useApprovalTableForApproval = useInvoiceSettingsStore((s) => s.useApprovalTableForApproval)
  const approvalBlocks = useInvoiceSettingsStore((s) => s.approvalBlocks)
  const approvalDate = useInvoiceSettingsStore((s) => s.approvalDate)
  const displayLogoOnApproval = useInvoiceSettingsStore((s) => s.displayLogoOnApproval)
  const displayDrafterOnApproval = useInvoiceSettingsStore((s) => s.displayDrafterOnApproval)
  const companyLogoUrl = useCompanyProfileStore((s) => s.logoUrl)

  if (!useApprovalTableForApproval) return null

  const blocks = Math.max(1, Math.min(5, approvalBlocks))
  const labels = (columnLabels ?? DEFAULT_COLUMN_LABELS.slice(0, blocks)).slice(0, blocks)
  const filledSigners = (signers ?? []).slice(0, blocks)

  return (
    <div className={className}>
      <div className="flex items-start gap-6">
        {displayLogoOnApproval && (
          <div className="flex-shrink-0 w-20 h-20 flex items-center justify-center relative">
            {companyLogoUrl ? (
              <Image
                src={companyLogoUrl}
                alt="Company Logo"
                fill
                sizes="80px"
                className="object-contain"
                unoptimized
              />
            ) : (
              <div className="text-4xl font-bold text-[#0069B9] italic">W</div>
            )}
          </div>
        )}
        <div className="flex-1">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                {labels.map((label, i) => (
                  <th key={i} className="border p-2 text-center font-bold">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {labels.map((_, i) => (
                  <td key={i} className="border p-3 text-center h-12">{filledSigners[i] ?? ""}</td>
                ))}
              </tr>
              {approvalDate && (
                <tr>
                  {labels.map((_, i) => (
                    <td key={i} className="border p-2 text-center text-gray-400">/</td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
          {displayDrafterOnApproval && drafter && (
            <p className="mt-2 text-xs text-gray-500">Drafter: <span className="text-gray-700">{drafter}</span></p>
          )}
        </div>
      </div>
    </div>
  )
}
