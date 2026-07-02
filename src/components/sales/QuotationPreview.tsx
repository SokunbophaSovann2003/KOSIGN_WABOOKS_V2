"use client"

import type { Quotation } from "@/lib/mockData/quotations.mock"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"

interface QuotationPreviewProps {
  quotation: Quotation
}

function fmt(currency: "USD" | "KHR", n: number): string {
  const dec = currency === "USD" ? 2 : 0
  return n.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })
}

export function QuotationPreview({ quotation: q }: QuotationPreviewProps) {
  const showVatTinSetting = useInvoiceSettingsStore((s) => s.displayVatTin)
  const showSealSetting = useInvoiceSettingsStore((s) => s.companySealToggle)
  const useSpecSetting = useInvoiceSettingsStore((s) => s.useSpec)
  const useDiscountSetting = useInvoiceSettingsStore((s) => s.useDiscount)
  const company = useCompanyProfileStore((s) => s.form)
  const companyLogo = useCompanyProfileStore((s) => s.logoUrl)
  const companySeal = useCompanyProfileStore((s) => s.sealUrl)
  const companyAddress = [company.addressLine1, company.addressLine2, company.city, company.country]
    .filter((s) => s && s.trim())
    .join(", ")
  const companyTel = `${company.telCode} ${company.telNumber}`.trim()

  const subtotal = q.items.reduce((s, i) => s + i.amount, 0)
  const vat = q.items.reduce((s, i) => s + (i.amount * (i.tax || 0)) / 100, 0)
  const grand = subtotal + vat
  const sym = q.currency === "USD" ? "$" : "R"
  const curKh = q.currency === "KHR" ? "រៀល" : "ដុល្លារ"

  const showSpec = useSpecSetting && q.items.some((it) => (it.specification ?? "").trim() !== "")
  const showUom = q.items.some((it) => (it.uom ?? "").trim() !== "")
  const discountMode = q.discountMode ?? "rate"
  const lineDiscountAmount = (it: typeof q.items[number]) =>
    discountMode === "amount"
      ? (it.discount || 0)
      : ((it.discount || 0) * it.unitPrice * it.quantity) / 100
  const showDiscount = useDiscountSetting && q.items.some((it) => (it.discount ?? 0) !== 0 || lineDiscountAmount(it) !== 0)
  const showRemarks = q.items.some((it) => (it.remarks ?? "").trim() !== "")
  // colSpan covers everything to the LEFT of the rightmost Amount column
  // Base 4: N°, Description, Quantity, Unit Price
  const totalColSpan = 4
    + (showSpec ? 1 : 0)
    + (showUom ? 1 : 0)
    + (showDiscount ? 1 : 0)
    + (showRemarks ? 1 : 0)

  return (
    <div className="bg-white text-gray-900 text-[12px] p-[15mm] mx-auto w-[210mm] min-h-[297mm] border">
      {/* Header: logo + company */}
      <div className="flex items-start gap-4 pb-3">
        <div className="flex items-start justify-center pt-1 shrink-0">
          {companyLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={companyLogo} alt="Company logo" className="w-24 h-20 object-contain" />
          ) : (
            <svg viewBox="0 0 100 80" className="w-24 h-20" aria-hidden>
              <path d="M5 10 Q 50 -5, 95 10 L 75 70 L 50 30 L 25 70 Z" fill="#0069B9" />
              <text x="50" y="58" textAnchor="middle" fill="white" fontSize="38" fontWeight="900" fontFamily="serif">W</text>
            </svg>
          )}
        </div>
        <div className="flex-1">
          <p className="font-khmer font-bold text-base">{company.nameKh}</p>
          <p className="font-bold text-sm">{company.nameEn}</p>
          {showVatTinSetting && company.vatTin && (
            <>
              <p className="text-[11px] mt-1">
                <span className="font-khmer">លេខអត្តសញ្ញាណកម្មអបប (VAT TIN)</span>
              </p>
              <p className="font-mono text-[11px] tracking-widest">{company.vatTin}</p>
            </>
          )}
          <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 mt-1.5 text-[11px]">
            <span className="font-khmer">អាសយដ្ឋាន<br/>Address</span>
            <span>{companyAddress || "—"}</span>
            <span className="font-khmer">ទូរស័ព្ទលេខ<br/>Telephone</span>
            <span>{companyTel || "—"}</span>
          </div>
        </div>
      </div>
      <div className="border-b-2 border-gray-900 mb-3" />

      {/* Title */}
      <div className="text-center mb-4">
        <h1 className="font-khmer text-xl font-bold">លិខិតបាន់ស្មានតម្លៃ</h1>
        <h2 className="text-base font-bold tracking-wider">QUOTATION</h2>
      </div>

      {/* Customer & Meta */}
      <div className="grid grid-cols-[1fr_1.2fr_1fr] gap-4 mb-3 text-[11px]">
        <div className="space-y-2">
          <p className="font-khmer font-bold">អតិថិជន <span className="text-gray-600 font-normal">/ Customer</span></p>
          <div>
            <p className="font-khmer text-[10px] text-gray-600">ឈ្មោះក្រុមហ៊ុន ឬ អតិថិជន</p>
            <p className="text-[10px] text-gray-600 mb-0.5">Company Name / Customer</p>
          </div>
          <div>
            <p className="font-khmer text-[10px] text-gray-600">អាសយដ្ឋាន</p>
            <p className="text-[10px] text-gray-600">Address</p>
          </div>
          <div>
            <p className="font-khmer text-[10px] text-gray-600">ទូរស័ព្ទលេខ , ឈ្មោះអ្នកតំណាង</p>
            <p className="text-[10px] text-gray-600">Telephone No. , Representative</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold">{q.name}</p>
          <p className="whitespace-pre-line text-[11px]">{q.billingInfo}</p>
          {q.representative && <p className="text-[11px]">{q.representative}</p>}
        </div>
        <div className="space-y-2 text-[11px]">
          <div className="grid grid-cols-[auto_1fr] gap-x-3">
            <div>
              <p className="font-khmer text-[10px]">លេខរៀងលិខិតបាន់ស្មានតម្លៃ</p>
              <p className="text-[10px] text-gray-600">Quotation N°</p>
            </div>
            <p className="font-mono font-semibold">{q.documentNo}</p>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-x-3">
            <div>
              <p className="font-khmer text-[10px]">កាលបរិច្ឆេទ</p>
              <p className="text-[10px] text-gray-600">Issue Date</p>
            </div>
            <p>{q.issueDate}</p>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-x-3">
            <div>
              <p className="font-khmer text-[10px]">សុពលភាព</p>
              <p className="text-[10px] text-gray-600">Valid Date</p>
            </div>
            <p>{q.dueDate || "—"}</p>
          </div>
        </div>
      </div>

      {/* Line items */}
      <table className="w-full border border-gray-900 text-[11px]">
        <thead className="bg-gray-50">
          <tr>
            <th className="border border-gray-900 px-1.5 py-1 w-8 text-center">
              <div className="font-khmer">ល.រ</div>
              <div>N°</div>
            </th>
            <th className="border border-gray-900 px-1.5 py-1 text-left">
              <div className="font-khmer">បរិយាយមុខទំនិញ ឬ សេវាកម្ម</div>
              <div>Description</div>
            </th>
            {showSpec && (
              <th className="border border-gray-900 px-1.5 py-1 text-left">
                <div className="font-khmer">លក្ខណៈពិសេស</div>
                <div>Specification</div>
              </th>
            )}
            <th className="border border-gray-900 px-1.5 py-1 w-16 text-right">
              <div className="font-khmer">បរិមាណ</div>
              <div>Quantity</div>
            </th>
            {showUom && (
              <th className="border border-gray-900 px-1.5 py-1 w-16 text-center">
                <div className="font-khmer">ឯកតា</div>
                <div>UOM</div>
              </th>
            )}
            <th className="border border-gray-900 px-1.5 py-1 w-20 text-right">
              <div className="font-khmer">ថ្លៃឯកតា</div>
              <div>Unit Price</div>
            </th>
            {showDiscount && (
              <th className="border border-gray-900 px-1.5 py-1 w-20 text-right">
                <div className="font-khmer">បញ្ចុះតម្លៃ</div>
                <div>Discount</div>
              </th>
            )}
            {showRemarks && (
              <th className="border border-gray-900 px-1.5 py-1 w-24 text-left">
                <div className="font-khmer">សម្គាល់</div>
                <div>Remarks</div>
              </th>
            )}
            <th className="border border-gray-900 px-1.5 py-1 w-20 text-right">
              <div className="font-khmer">ថ្លៃទំនិញ</div>
              <div>Amount</div>
            </th>
          </tr>
        </thead>
        <tbody>
          {q.items.map((item, idx) => (
            <tr key={item.id || idx}>
              <td className="border border-gray-900 px-1.5 py-1 text-center">{idx + 1}</td>
              <td className="border border-gray-900 px-1.5 py-1">{item.item || "—"}</td>
              {showSpec && <td className="border border-gray-900 px-1.5 py-1">{item.specification || "—"}</td>}
              <td className="border border-gray-900 px-1.5 py-1 text-right">{item.quantity}</td>
              {showUom && <td className="border border-gray-900 px-1.5 py-1 text-center">{item.uom || "—"}</td>}
              <td className="border border-gray-900 px-1.5 py-1 text-right">{sym}{fmt(q.currency, item.unitPrice)}</td>
              {showDiscount && <td className="border border-gray-900 px-1.5 py-1 text-right">{sym}{fmt(q.currency, lineDiscountAmount(item))}</td>}
              {showRemarks && <td className="border border-gray-900 px-1.5 py-1">{item.remarks || "—"}</td>}
              <td className="border border-gray-900 px-1.5 py-1 text-right">{sym}{fmt(q.currency, item.amount)}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={totalColSpan} className="border border-gray-900 px-1.5 py-1 text-right">
              <span className="font-khmer">សរុប ({curKh})</span> / Sub Total ({q.currency})
            </td>
            <td className="border border-gray-900 px-1.5 py-1 text-right">{sym}{fmt(q.currency, subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={totalColSpan} className="border border-gray-900 px-1.5 py-1 text-right">
              <span className="font-khmer">អាករលើតម្លៃបន្ថែម​ ១០% ({curKh})</span> / VAT 10% ({q.currency})
            </td>
            <td className="border border-gray-900 px-1.5 py-1 text-right">{sym}{fmt(q.currency, vat)}</td>
          </tr>
          <tr className="font-bold bg-gray-50">
            <td colSpan={totalColSpan} className="border border-gray-900 px-1.5 py-1 text-right">
              <span className="font-khmer">សរុបរួម ({curKh})</span> / Grand Total ({q.currency})
            </td>
            <td className="border border-gray-900 px-1.5 py-1 text-right">{sym}{fmt(q.currency, grand)}</td>
          </tr>
          {q.currency !== "KHR" && (
            <tr className="font-bold bg-gray-50">
              <td colSpan={totalColSpan} className="border border-gray-900 px-1.5 py-1 text-right">
                <span className="font-khmer">សរុបរួម (រៀល)</span> / Grand Total (KHR)
              </td>
              <td className="border border-gray-900 px-1.5 py-1 text-right">R{fmt("KHR", q.amountKHR)}</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Notes */}
      <div className="mt-3">
        <p className="font-khmer text-[11px] font-semibold">សម្គាល់ <span className="text-gray-600 font-normal">/ Notes</span></p>
        <p className="text-[11px] whitespace-pre-line">{q.notes || q.description || ""}</p>
      </div>

      {/* Signatures (seller column displays the company seal centered above the signature line) */}
      <div className="grid grid-cols-2 gap-12 mt-10 items-end">
        <div className="text-center">
          <div className="border-t border-gray-900 pt-1">
            <p className="font-khmer text-[11px]">ហត្ថលេខា និង ឈ្មោះអ្នកទិញ</p>
            <p className="text-[11px]">Customer&rsquo;s Signature &amp; Name</p>
          </div>
        </div>
        <div className="text-center flex flex-col items-center">
          {showSealSetting && (
            companySeal ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={companySeal} alt="Company seal" className="w-28 h-24 object-contain mb-1" />
            ) : (
              <div className="w-28 h-24 rounded-full border-2 border-dashed border-blue-300 flex items-center justify-center text-[10px] text-blue-400 italic mb-1">
                Company Stamp
              </div>
            )
          )}
          <div className="border-t border-gray-900 pt-1 w-full">
            <p className="font-khmer text-[11px]">ហត្ថលេខា និង ឈ្មោះអ្នកលក់</p>
            <p className="text-[11px]">Seller&rsquo;s Signature &amp; Name</p>
          </div>
        </div>
      </div>
    </div>
  )
}
