"use client"

import { useEffect, useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { useAuthStore } from "@/stores/authStore"
import { formatCurrency, cn } from "@/lib/utils"
import { format } from "date-fns"
import { toast } from "@/lib/ui/app-toast"
import { Check, X, CheckCircle2, XCircle } from "lucide-react"
import type {
  CashAdvanceLedger,
  CashAdvanceRequest,
  RequestStatus,
  SignatureRow,
} from "@/types/cashAdvances.types"
import { SignatureGrid, FormRow, EMPTY_SIGNATURE } from "./SignatureGrid"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  ledger: CashAdvanceLedger
  selectedTransactionId?: string | null
  existingRequest?: CashAdvanceRequest
}

export function CashAdvanceRequestDialog({
  open,
  onOpenChange,
  ledger,
  selectedTransactionId = null,
  existingRequest,
}: Props) {
  const isView = !!existingRequest
  const liveRequest = useCashAdvancesStore((s) =>
    existingRequest
      ? s.ledgers
          .find((l) => l.id === ledger.id)
          ?.requests?.find((r) => r.id === existingRequest.id)
      : undefined,
  )
  const requestSnapshot = liveRequest ?? existingRequest
  const createRequest = useCashAdvancesStore((s) => s.createRequest)
  const deleteRequest = useCashAdvancesStore((s) => s.deleteRequest)
  const approveRequest = useCashAdvancesStore((s) => s.approveRequest)
  const rejectRequest = useCashAdvancesStore((s) => s.rejectRequest)
  const currentUserName = useAuthStore((s) => s.user?.name)
  const showConfirm = useConfirmStore((s) => s.show)

  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [beneficiaryAccount, setBeneficiaryAccount] = useState("")
  const [scheduledDate, setScheduledDate] = useState("")
  const [signatures, setSignatures] = useState<SignatureRow>(EMPTY_SIGNATURE)
  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [actionComment, setActionComment] = useState("")

  const tx = useMemo(() => {
    const id = existingRequest?.transactionId ?? selectedTransactionId
    return ledger.transactions.find((t) => t.id === id) ?? null
  }, [ledger.transactions, selectedTransactionId, existingRequest])

  const displayedAmount = isView
    ? existingRequest?.requestingAmount ?? 0
    : tx?.amount ?? 0

  const placeholder = useMemo(() => {
    const sym = ledger.currency === "USD" ? "$" : "R"
    const amt = displayedAmount.toLocaleString(undefined, {
      minimumFractionDigits: ledger.currency === "USD" ? 2 : 0,
    })
    return `Request the Cash Advances for 1 transaction(s), ${sym}${amt} (Click here if you want to edit.)`
  }, [displayedAmount, ledger.currency])

  useEffect(() => {
    if (!open) return
    if (existingRequest) {
      setSubject(existingRequest.subject ?? "")
      setDescription(existingRequest.description ?? "")
      setBeneficiaryAccount(existingRequest.beneficiaryAccount ?? "")
      setScheduledDate(existingRequest.scheduledDate ?? "")
      setSignatures(
        existingRequest.signatures ?? {
          ...EMPTY_SIGNATURE,
          requester: existingRequest.requestedBy,
        },
      )
    } else {
      setSubject("")
      setDescription("")
      setBeneficiaryAccount(ledger.bankAccount || "")
      setScheduledDate(format(new Date(), "dd-MM-yyyy"))
      setSignatures({
        ...EMPTY_SIGNATURE,
        requester: currentUserName ?? "",
      })
    }
  }, [open, currentUserName, ledger.bankAccount, existingRequest])

  const updateSig = <K extends keyof SignatureRow>(k: K, v: SignatureRow[K]) =>
    setSignatures((s) => ({ ...s, [k]: v }))

  const handleSave = () => {
    if (!tx) return toast.error("No transaction selected")
    const result = createRequest(
      ledger.id,
      tx.id,
      signatures.requester || currentUserName || "—",
      {
        subject,
        description,
        beneficiaryAccount,
        scheduledDate,
        signatures,
      },
    )
    if (!result) return toast.error("Could not create request")
    toast.success(`Request ${result.documentNo} created`)
    onOpenChange(false)
  }

  const handleDelete = async () => {
    if (!existingRequest) return
    const confirmed = await showConfirm(`Delete request ${existingRequest.documentNo}?`)
    if (!confirmed) return
    deleteRequest(ledger.id, existingRequest.id)
    toast.success(`Request ${existingRequest.documentNo} deleted`)
    onOpenChange(false)
  }

  const handleApprove = () => {
    if (!requestSnapshot) return
    const approver = currentUserName?.trim() || "—"
    const result = approveRequest(ledger.id, requestSnapshot.id, approver, actionComment.trim() || undefined)
    if (!result) return toast.error("Could not approve request")
    toast.success(`Request ${result.documentNo} approved`)
    setApproveDialogOpen(false)
    setActionComment("")
  }

  const handleReject = () => {
    if (!requestSnapshot) return
    if (!actionComment.trim()) return toast.error("Rejection reason is required")
    const approver = currentUserName?.trim() || "—"
    const result = rejectRequest(ledger.id, requestSnapshot.id, approver, actionComment.trim())
    if (!result) return toast.error("Could not reject request")
    toast.success(`Request ${result.documentNo} rejected`)
    setRejectDialogOpen(false)
    setActionComment("")
  }

  const documentNoDisplay = requestSnapshot?.documentNo ?? "ARQ_NEW_(auto)"
  const dateFooter = requestSnapshot?.date ?? format(new Date(), "dd-MM-yyyy")
  const status: RequestStatus = requestSnapshot?.status ?? "Pending"
  const history = requestSnapshot?.approvalHistory ?? []

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isView ? "View Cash Advances Request" : "New Cash Advances Request"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2 text-sm">
          <SignatureGrid value={signatures} onChange={updateSig} readOnly={isView} />

          <div className="text-center">
            <h2 className="text-lg font-bold">Cash Advances Request</h2>
          </div>

          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <div>
                <span className="text-gray-500">Document No.</span>{" "}
                <span className="font-bold">{documentNoDisplay}</span>
              </div>
              {isView && <StatusBadge status={status} />}
            </div>
            <div>
              <span className="text-gray-500">Ledger</span>{" "}
              <span className="font-semibold">{ledger.name}</span>
            </div>
          </div>

          <FormRow label="Subject">
            <Textarea
              rows={2}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={placeholder}
              readOnly={isView}
            />
          </FormRow>

          <FormRow label="Description">
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={placeholder}
              readOnly={isView}
            />
          </FormRow>

          <div className="grid grid-cols-[140px_1fr_140px_1fr] items-stretch gap-0 border rounded-md overflow-hidden">
            <div className="bg-gray-50 px-3 py-3 text-sm font-medium text-gray-700 border-r flex items-center">
              Beneficiary Account
            </div>
            <div className="px-3 py-2 border-r flex items-center">
              <Input
                value={beneficiaryAccount}
                onChange={(e) => setBeneficiaryAccount(e.target.value)}
                className="border-0 shadow-none focus-visible:ring-0 h-[30px] px-0"
                placeholder="—"
                readOnly={isView}
              />
            </div>
            <div className="bg-gray-50 px-3 py-3 text-sm font-medium text-gray-700 border-r flex items-center">
              Scheduled Date
            </div>
            <div className="px-3 py-2 flex items-center">
              <Input
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="border-0 shadow-none focus-visible:ring-0 h-[30px] px-0"
                placeholder="—"
                readOnly={isView}
              />
            </div>
          </div>

          <div className="grid grid-cols-[180px_1fr_180px_1fr] items-stretch border rounded-md overflow-hidden">
            <div className="bg-gray-50 px-3 py-3 text-sm font-medium text-gray-700 border-r flex items-center">
              No. of Requests
            </div>
            <div className="px-3 py-3 border-r text-center">
              {existingRequest?.noOfRequests ?? 1} request(s)
            </div>
            <div className="bg-gray-50 px-3 py-3 text-sm font-medium text-gray-700 border-r flex items-center">
              Requesting Amount
            </div>
            <div className="px-3 py-3 text-right font-semibold">
              {formatCurrency(displayedAmount, ledger.currency)}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <Label className="text-sm font-semibold">Details</Label>
            </div>
            <div className="rounded-md border overflow-hidden">
              <div className="grid grid-cols-[110px_1fr_120px_180px_1fr] bg-gray-100 text-xs font-medium text-gray-600">
                <div className="p-2">Date</div>
                <div className="p-2">Merchant</div>
                <div className="p-2 text-right">Amount</div>
                <div className="p-2">Purpose/Account</div>
                <div className="p-2">Description</div>
              </div>
              {tx ? (
                <div className="grid grid-cols-[110px_1fr_120px_180px_1fr] text-sm border-t">
                  <div className="p-3">{tx.date}</div>
                  <div className="p-3 truncate">{tx.name}</div>
                  <div className="p-3 text-right">{formatCurrency(tx.amount, ledger.currency)}</div>
                  <div className="p-3 text-gray-600 truncate">{tx.purposeAccount || "—"}</div>
                  <div className="p-3 text-gray-600 truncate">{tx.description || "—"}</div>
                </div>
              ) : (
                <div className="p-6 text-center text-gray-400 text-sm">
                  Linked transaction not found
                </div>
              )}
            </div>
          </div>

          <div className="text-center text-xs text-gray-700 px-6 leading-relaxed">
            <p>
              I hereby certify that the information on this request and in any documents
              attached is true, correct and complete in every respect.
            </p>
            <p>
              I authorize the company to use banking information on the company record for
              payment of this request.
            </p>
          </div>

          <div className="text-center text-sm">{dateFooter}</div>

          <div className="text-right text-sm">
            Requestor : <span className="font-semibold">{signatures.requester || currentUserName || "—"}</span>
          </div>

          {isView && history.length > 0 && (
            <div className="border-t pt-3">
              <Label className="text-xs font-semibold text-gray-700">Approval history</Label>
              <ul className="mt-2 space-y-2">
                {history.map((a) => (
                  <li
                    key={a.id}
                    className="text-xs flex items-start gap-2 bg-gray-50 rounded-md px-3 py-2"
                  >
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-medium",
                        a.action === "Approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700",
                      )}
                    >
                      {a.action}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-700">{a.by}</div>
                      {a.comment && <div className="text-gray-600 mt-0.5">{a.comment}</div>}
                    </div>
                    <span className="text-gray-400 whitespace-nowrap">{a.at}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isView && requestSnapshot && (
            <div className="text-xs text-gray-500 flex justify-between border-t pt-3">
              <span>Requested by <span className="font-medium text-gray-700">{requestSnapshot.requestedBy}</span></span>
              <span>{requestSnapshot.requestedOn}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          {isView && (
            <Button
              variant="outline"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 mr-auto"
              onClick={handleDelete}
            >
              Delete
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {isView ? "Close" : "Cancel"}
          </Button>
          {isView && status === "Pending" && (
            <>
              <Button
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => { setActionComment(""); setRejectDialogOpen(true) }}
              >
                <X className="h-4 w-4 mr-1" /> Reject
              </Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => { setActionComment(""); setApproveDialogOpen(true) }}
              >
                <Check className="h-4 w-4 mr-1" /> Approve
              </Button>
            </>
          )}
          {!isView && (
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={handleSave}
              disabled={!tx}
            >
              Save
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Approve confirmation dialog */}
    <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Approve Request
          </DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <p className="text-sm text-gray-600">
            Approve <span className="font-medium">{documentNoDisplay}</span>?
          </p>
          <div>
            <Label className="text-xs text-gray-500 mb-1 block">Comment (optional)</Label>
            <Textarea
              rows={3}
              placeholder="Add a comment..."
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setApproveDialogOpen(false)}>Cancel</Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={handleApprove}>
            <Check className="h-4 w-4 mr-1" /> Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Reject confirmation dialog */}
    <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-600" />
            Reject Request
          </DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <p className="text-sm text-gray-600">
            Reject <span className="font-medium">{documentNoDisplay}</span>?
          </p>
          <div>
            <Label className="text-xs text-gray-500 mb-1 block">Reason <span className="text-red-500">*</span></Label>
            <Textarea
              rows={3}
              placeholder="Enter rejection reason..."
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button
            variant="outline"
            className="text-red-600 border-red-200 hover:bg-red-50"
            onClick={handleReject}
          >
            <X className="h-4 w-4 mr-1" /> Reject
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}

function StatusBadge({ status }: { status: RequestStatus }) {
  const styles: Record<RequestStatus, string> = {
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
    Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Rejected: "bg-red-50 text-red-700 border-red-200",
  }
  return (
    <Badge variant="outline" className={cn("text-[10px] font-medium", styles[status])}>
      {status}
    </Badge>
  )
}
