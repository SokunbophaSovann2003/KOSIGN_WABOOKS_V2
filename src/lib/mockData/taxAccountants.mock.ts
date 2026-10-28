import { createPersistedArray } from "@/lib/api/persisted-store"

export interface TaxAccountant {
  id: string
  name: string
  taxAccountantId: string
  email: string
  phone: string
  status: "Active" | "Inactive"
}

const seed: TaxAccountant[] = [
  { id: "ta1", name: "Chou Kimleng", taxAccountantId: "TA-001", email: "ckimleng@kosign.com.kh", phone: "+855 12345678", status: "Active" },
  { id: "ta2", name: "Chan Youvita", taxAccountantId: "TA-002", email: "cyouvita@kosign.com.kh", phone: "+855 81386945", status: "Active" },
  { id: "ta3", name: "Heng Hab", taxAccountantId: "TA-003", email: "henghab@kosign.com.kh", phone: "+855 12796533", status: "Active" },
]

const persist = createPersistedArray<TaxAccountant>("wabooks-tax-accountants", seed, 1)

export const mockTaxAccountants: TaxAccountant[] = persist.data
export const saveTaxAccountants = persist.save
