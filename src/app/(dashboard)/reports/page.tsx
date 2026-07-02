import { redirect } from "next/navigation"
import { ROUTES } from "@/constants/routes"

// Reports Dashboard removed — Reports now lands on Business Reports.
export default function ReportsIndex() {
  redirect(ROUTES.REPORTS_BUSINESS)
}
