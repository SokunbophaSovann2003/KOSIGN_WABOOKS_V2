import { redirect } from "next/navigation"

/**
 * Purpose/Account Setting lives at Settings → Preferences in V1, not under Cash Book.
 * Redirect to keep any existing links working.
 */
export default function CashBookPurposeSettingRedirect() {
  redirect("/settings/purpose-account")
}
