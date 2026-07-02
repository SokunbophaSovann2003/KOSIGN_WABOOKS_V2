import { useCallback, useRef, useState } from "react"
import {
  CUSTOM_PAYMENT_TERM,
  calculateDueDate,
  daysBetween,
  inferPaymentTerm,
  normalizePaymentTerm,
} from "@/lib/utils/paymentTerms"

interface Options {
  initialPaymentTerms: string
  initialIssueDate: string
  initialDueDate?: string
}

export function usePaymentTermsDates({
  initialPaymentTerms,
  initialIssueDate,
  initialDueDate = "",
}: Options) {
  const startTerm = normalizePaymentTerm(initialPaymentTerms) || CUSTOM_PAYMENT_TERM
  const startDue = initialDueDate || calculateDueDate(initialIssueDate, startTerm)

  const [paymentTerms, setPaymentTermsState] = useState(startTerm)
  const [issueDate, setIssueDateState] = useState(initialIssueDate)
  const [dueDate, setDueDateState] = useState(startDue)

  const paymentTermsRef = useRef(paymentTerms)
  const issueDateRef = useRef(issueDate)
  paymentTermsRef.current = paymentTerms
  issueDateRef.current = issueDate

  const setPaymentTerms = useCallback((next: string) => {
    const normalized = normalizePaymentTerm(next) || CUSTOM_PAYMENT_TERM
    setPaymentTermsState(normalized)
    if (normalized === CUSTOM_PAYMENT_TERM) return
    const newDue = calculateDueDate(issueDateRef.current, normalized)
    if (newDue) setDueDateState(newDue)
  }, [])

  const setIssueDate = useCallback((next: string) => {
    setIssueDateState(next)
    if (paymentTermsRef.current !== CUSTOM_PAYMENT_TERM) {
      const newDue = calculateDueDate(next, paymentTermsRef.current)
      if (newDue) setDueDateState(newDue)
      return
    }
    setDueDateState((curDue) => {
      const diff = daysBetween(next, curDue)
      return diff !== null && diff < 0 ? next : curDue
    })
  }, [])

  const setDueDate = useCallback((next: string) => {
    const issue = issueDateRef.current
    const diff = daysBetween(issue, next)
    const safeDue = diff !== null && diff < 0 ? issue : next
    setDueDateState(safeDue)
    setPaymentTermsState(inferPaymentTerm(issue, safeDue))
  }, [])

  const resetAll = useCallback(
    (next: { paymentTerms?: string; issueDate?: string; dueDate?: string }) => {
      const nextIssue = next.issueDate ?? issueDateRef.current
      const nextTerm =
        next.paymentTerms !== undefined
          ? normalizePaymentTerm(next.paymentTerms) || CUSTOM_PAYMENT_TERM
          : paymentTermsRef.current
      let nextDue = next.dueDate ?? ""
      if (!nextDue && nextTerm !== CUSTOM_PAYMENT_TERM) {
        nextDue = calculateDueDate(nextIssue, nextTerm)
      }
      if (nextDue && nextTerm === CUSTOM_PAYMENT_TERM) {
        const inferred = inferPaymentTerm(nextIssue, nextDue)
        setPaymentTermsState(inferred)
      } else {
        setPaymentTermsState(nextTerm)
      }
      setIssueDateState(nextIssue)
      setDueDateState(nextDue)
    },
    []
  )

  return {
    paymentTerms,
    issueDate,
    dueDate,
    setPaymentTerms,
    setIssueDate,
    setDueDate,
    resetAll,
  }
}
