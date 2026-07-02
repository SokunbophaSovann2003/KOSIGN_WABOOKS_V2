"use client"

import { useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useTranslation } from "@/hooks/useTranslation"

/**
 * Edit Contact route — delegates to the Add Contact page in edit mode so the
 * UI is identical (same tabs, same Person-in-Charge / Documents sections).
 */
export default function EditContactPage() {
  const params = useParams()
  const router = useRouter()
  const { t } = useTranslation()
  const id = params.id as string

  useEffect(() => {
    router.replace(`/contacts/${id}?edit=1`)
  }, [id, router])

  return <div className="p-6 text-sm text-gray-500">{t("common.loading")}</div>
}
