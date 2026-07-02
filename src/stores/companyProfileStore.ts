import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface CompanyForm {
  nameKh: string
  nameEn: string
  vatTin: string
  representative: string
  telCode: string
  telNumber: string
  faxCode: string
  faxNumber: string
  emailUser: string
  emailDomain: string
  addressLine1: string
  addressLine2: string
  city: string
  country: string
}

export interface CompanyDoc {
  id: string
  name: string
  url: string | null
}

export interface PaymentInfo {
  bank: string
  accountNumber: string
  accountHolder: string
}

const INITIAL_FORM: CompanyForm = {
  nameKh: "ក្រុមហ៊ុន វីវ៉ាប៊ុកស៍ ចំកាត់ អ៊ីនវេសមេន",
  nameEn: "WeBOOKS Co., Ltd.",
  vatTin: "L001-222222222211111",
  representative: "Krong Kampuchea",
  telCode: "+855",
  telNumber: "23900534",
  faxCode: "+855",
  faxNumber: "23900534",
  emailUser: "tonlebasaak",
  emailDomain: "gmail.com",
  addressLine1: "#C168 (Tela Office Building 2nd Floor), Russian Blvd. (#110), Sangkat Teok Tla, Khan Sen sok",
  addressLine2: "",
  city: "Phnom Penh",
  country: "Cambodia",
}

const INITIAL_PAYMENT: PaymentInfo = {
  bank: "ACLEDA",
  accountNumber: "087322208",
  accountHolder: "Ratmonita",
}

interface CompanyProfileStore {
  form: CompanyForm
  logoUrl: string | null
  sealUrl: string | null
  qrUrl: string | null
  businessLicense: string | null
  documents: CompanyDoc[]
  currentPlan: string
  paymentInfo: PaymentInfo
  _hasHydrated: boolean
  setForm: (form: CompanyForm) => void
  setLogoUrl: (url: string | null) => void
  setSealUrl: (url: string | null) => void
  setQrUrl: (url: string | null) => void
  setBusinessLicense: (url: string | null) => void
  setDocuments: (docs: CompanyDoc[] | ((prev: CompanyDoc[]) => CompanyDoc[])) => void
  setCurrentPlan: (plan: string) => void
  setPaymentInfo: (info: PaymentInfo) => void
  setHasHydrated: (b: boolean) => void
}

export const useCompanyProfileStore = create<CompanyProfileStore>()(
  persist(
    (set) => ({
      form: INITIAL_FORM,
      logoUrl: null,
      sealUrl: null,
      qrUrl: null,
      businessLicense: null,
      documents: [],
      currentPlan: "professional",
      paymentInfo: INITIAL_PAYMENT,
      _hasHydrated: false,
      setForm: (form) => set({ form }),
      setLogoUrl: (logoUrl) => set({ logoUrl }),
      setSealUrl: (sealUrl) => set({ sealUrl }),
      setQrUrl: (qrUrl) => set({ qrUrl }),
      setBusinessLicense: (businessLicense) => set({ businessLicense }),
      setDocuments: (docs) =>
        set((state) => ({
          documents: typeof docs === "function" ? docs(state.documents) : docs,
        })),
      setCurrentPlan: (currentPlan) => set({ currentPlan }),
      setPaymentInfo: (paymentInfo) => set({ paymentInfo }),
      setHasHydrated: (b) => set({ _hasHydrated: b }),
    }),
    {
      name: "wabooks_company_profile_store",
      version: 1,
      partialize: (state) => {
        const { _hasHydrated: _, setHasHydrated: __, ...rest } = state
        void _; void __
        return rest
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)
