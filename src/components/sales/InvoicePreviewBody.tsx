"use client"

import type { Invoice } from "@/lib/mockData/invoices.mock"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"

interface InvoicePreviewBodyProps {
  invoice: Invoice
}

function fmt(currency: "USD" | "KHR", n: number): string {
  const dec = currency === "USD" ? 2 : 0
  return n.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })
}

/** Render a string of digits as boxed per-character cells (like the printed VAT TIN on the form). */
function BoxedDigits({ value }: { value: string }) {
  const chars = value.split("")
  return (
    <span className="inline-flex">
      {chars.map((ch, i) => (
        <span
          key={i}
          className="inline-flex items-center justify-center w-[14px] h-[18px] border border-gray-900 text-[10px] font-mono -ml-px first:ml-0"
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </span>
  )
}

export function InvoicePreviewBody({ invoice }: InvoicePreviewBodyProps) {
  const company = useCompanyProfileStore((s) => s.form)
  const companyLogo = useCompanyProfileStore((s) => s.logoUrl)
  const companySeal = useCompanyProfileStore((s) => s.sealUrl)
  const companyQr = useCompanyProfileStore((s) => s.qrUrl)
  const showSealSetting = useInvoiceSettingsStore((s) => s.companySealToggle)
  const showVatTinSetting = useInvoiceSettingsStore((s) => s.displayVatTin)
  const showKhqrSetting = useInvoiceSettingsStore((s) => s.displayKhqr)
  const useSpecSetting = useInvoiceSettingsStore((s) => s.useSpec)
  const useDiscountSetting = useInvoiceSettingsStore((s) => s.useDiscount)
  const useProjectSiteSetting = useInvoiceSettingsStore((s) => s.useProjectSite)
  const noteOnInvoice = useInvoiceSettingsStore((s) => s.noteOnInvoice)
  const companyAddress = [company.addressLine1, company.addressLine2, company.city, company.country]
    .filter((s) => s && s.trim())
    .join(", ")
  const companyTel = `${company.telCode} ${company.telNumber}`.trim()
  const companyFax = company.faxNumber.trim() ? `${company.faxCode} ${company.faxNumber}`.trim() : ""

  const isTax = invoice.type === "tax"
  const titleKh = isTax ? "វិក្កយបត្រ​ពន្ធ" : "វិក្កយបត្រ"
  const titleEn = isTax ? "TAX INVOICE" : "INVOICE"
  const sym = invoice.currency === "USD" ? "$" : "R"

  // Parse billingInfo into address + phone (the field bundles name/address/phone in free text)
  const phoneRegex = /^\+?[0-9][0-9\s\-()]{5,}$/
  const billingLines = (invoice.billingInfo || "").split("\n").map(l => l.trim()).filter(Boolean)
  const customerPhone = billingLines.find(l => phoneRegex.test(l)) || ""
  const customerAddress = billingLines
    .filter(l => l !== invoice.contactName.trim() && !phoneRegex.test(l))
    .join("\n")

  const showSpec = useSpecSetting && invoice.items.some((it) => (it.specification ?? "").trim() !== "")
  const showProjectSite = useProjectSiteSetting && invoice.items.some((it) => (it.projectSite ?? "").trim() !== "")
  const showUom = invoice.items.some((it) => (it.uom ?? "").trim() !== "")
  const discountMode = invoice.discountMode ?? "rate"
  const lineDiscountAmount = (it: typeof invoice.items[number]) =>
    discountMode === "amount"
      ? (it.discount || 0)
      : ((it.discount || 0) * it.unitPrice * it.quantity) / 100
  const showDiscount = useDiscountSetting && invoice.items.some((it) => (it.discount ?? 0) !== 0 || lineDiscountAmount(it) !== 0)
  const showTaxation = invoice.items.some((it) => (it.taxation ?? "").trim() !== "")
  const showRemarks = invoice.items.some((it) => (it.remarks ?? "").trim() !== "")
  // colSpan covers everything to the LEFT of the rightmost Amount column
  const totalColSpan = 4
    + (showSpec ? 1 : 0)
    + (showProjectSite ? 1 : 0)
    + (showUom ? 1 : 0)
    + (showDiscount ? 1 : 0)
    + (showTaxation ? 1 : 0)
    + (showRemarks ? 1 : 0)

  return (
    <div className="bg-white text-gray-900 text-[12px] p-[15mm] mx-auto w-[210mm] min-h-[297mm]">
      {/* Header: logo + company (+ KHQR when enabled) */}
      <div
        className={
          showKhqrSetting && companyQr
            ? "grid grid-cols-[120px_1fr_auto] gap-4 pb-3"
            : "grid grid-cols-[120px_1fr] gap-4 pb-3"
        }
      >
        <div className="flex items-start justify-center pt-1">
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
        <div className="space-y-1">
          <p className="font-khmer font-bold text-xl">{company.nameKh}</p>
          <p className="font-bold text-sm">{company.nameEn}</p>
          {showVatTinSetting && (
            <>
              <div className="flex items-center gap-2">
                <span className="font-khmer font-semibold text-[11px]">លេខអត្តសញ្ញាណកម្ម អបប (VAT TIN)</span>
              </div>
              <BoxedDigits value={company.vatTin} />
            </>
          )}
          <div className="grid grid-cols-[90px_1fr] gap-x-2 gap-y-1 pt-1 text-[11px]">
            <div>
              <p className="font-khmer font-semibold">អាសយដ្ឋាន</p>
              <p className="font-semibold">Address</p>
            </div>
            <p>{companyAddress || "—"}</p>
            <div>
              <p className="font-khmer font-semibold">ទូរស័ព្ទលេខ</p>
              <p className="font-semibold">Telephone</p>
            </div>
            <p>{companyTel || "—"}</p>
            {companyFax && (
              <>
                <div>
                  <p className="font-khmer font-semibold">ទូរសារ</p>
                  <p className="font-semibold">Fax</p>
                </div>
                <p>{companyFax}</p>
              </>
            )}
          </div>
        </div>
        {showKhqrSetting && companyQr && (
          <div className="flex items-start justify-end pt-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={companyQr} alt="Invoice QR Code" className="w-28 h-32 object-contain" />
          </div>
        )}
      </div>
      <div className="border-b-2 border-gray-900 mb-3" />

      {/* Title */}
      <div className="text-center mb-6">
        <h1 className="font-khmer text-2xl font-bold">{titleKh}</h1>
        <h2 className="text-base font-bold tracking-wider">{titleEn}</h2>
      </div>

      {/* Customer block + Invoice meta */}
      <div className="grid grid-cols-2 gap-8 mb-4 text-[11px]">
        <div className="space-y-2">
          <p className="font-khmer font-bold">អតិថិជន <span className="font-normal">/ Customer</span></p>
          <div className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-2 pt-1">
            <div>
              <p className="font-khmer">ឈ្មោះក្រុមហ៊ុន ឬ អតិថិជន</p>
              <p>Company Name / Customer</p>
            </div>
            <div className="font-semibold">{invoice.contactName}</div>

            <div>
              <p className="font-khmer">អាសយដ្ឋាន</p>
              <p>Address</p>
            </div>
            <p className="whitespace-pre-line">{customerAddress || "—"}</p>

            <div>
              <p className="font-khmer">ទូរស័ព្ទលេខ</p>
              <p>Telephone No.</p>
            </div>
            <p>{customerPhone || "—"}</p>

            {showVatTinSetting && (
              <>
                <div>
                  <p className="font-khmer">លេខអត្តសញ្ញាណកម្ម អបប (VAT TIN)</p>
                </div>
                <div>{invoice.taxId ? <BoxedDigits value={invoice.taxId.replace(/[^0-9A-Za-z-]/g, "")} /> : <span>—</span>}</div>
              </>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-3">
            <div>
              <p className="font-khmer">លេខរៀងវិក្កយបត្រ</p>
              <p>Invoice N°</p>
            </div>
            <p className="font-mono font-semibold">{invoice.invoiceNo}</p>

            <div>
              <p className="font-khmer">កាលបរិច្ឆេទ</p>
              <p>Issue Date</p>
            </div>
            <p className="font-semibold">{invoice.issueDate}</p>

            <div>
              <p className="font-khmer">ថ្ងៃផុតកំណត់បង់ប្រាក់</p>
              <p>Payment Due Date</p>
            </div>
            <p className="font-semibold">{invoice.dueDate || "—"}</p>
          </div>
        </div>
      </div>

      {/* Line items */}
      <table className="w-full border border-gray-900 text-[11px]">
        <thead>
          <tr>
            <th className="border border-gray-900 px-1.5 py-1.5 w-10 text-center">
              <div className="font-khmer">ល.រ</div>
              <div>N°</div>
            </th>
            <th className="border border-gray-900 px-2 py-1.5 text-left">
              <div className="font-khmer">បរិយាយមុខទំនិញ ឬ សេវាកម្ម</div>
              <div>Description</div>
            </th>
            {showSpec && (
              <th className="border border-gray-900 px-2 py-1.5 text-left">
                <div className="font-khmer">លក្ខណៈពិសេស</div>
                <div>Specification</div>
              </th>
            )}
            {showProjectSite && (
              <th className="border border-gray-900 px-2 py-1.5 text-left">
                <div className="font-khmer">គម្រោង/សាខា</div>
                <div>Project / Site</div>
              </th>
            )}
            <th className="border border-gray-900 px-2 py-1.5 w-20 text-center">
              <div className="font-khmer">បរិមាណ</div>
              <div>Quantity</div>
            </th>
            {showUom && (
              <th className="border border-gray-900 px-2 py-1.5 w-16 text-center">
                <div className="font-khmer">ឯកតា</div>
                <div>UOM</div>
              </th>
            )}
            <th className="border border-gray-900 px-2 py-1.5 w-24 text-right">
              <div className="font-khmer">ថ្លៃឯកតា</div>
              <div>Unit Price</div>
            </th>
            {showDiscount && (
              <th className="border border-gray-900 px-2 py-1.5 w-24 text-right">
                <div className="font-khmer">បញ្ចុះតម្លៃ</div>
                <div>Discount</div>
              </th>
            )}
            {showTaxation && (
              <th className="border border-gray-900 px-2 py-1.5 w-20 text-center">
                <div className="font-khmer">អាករ</div>
                <div>Taxation</div>
              </th>
            )}
            {showRemarks && (
              <th className="border border-gray-900 px-2 py-1.5 w-28 text-left">
                <div className="font-khmer">សម្គាល់</div>
                <div>Remarks</div>
              </th>
            )}
            <th className="border border-gray-900 px-2 py-1.5 w-28 text-right">
              <div className="font-khmer">ថ្លៃទំនិញ</div>
              <div>Amount</div>
            </th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, idx) => {
            const discAmt = lineDiscountAmount(item)
            return (
              <tr key={item.id || idx}>
                <td className="border border-gray-900 px-1.5 py-1 text-center">{idx + 1}</td>
                <td className="border border-gray-900 px-2 py-1 font-semibold">{item.item || "—"}</td>
                {showSpec && <td className="border border-gray-900 px-2 py-1">{item.specification || "—"}</td>}
                {showProjectSite && <td className="border border-gray-900 px-2 py-1">{item.projectSite || "—"}</td>}
                <td className="border border-gray-900 px-2 py-1 text-center">{item.quantity}</td>
                {showUom && <td className="border border-gray-900 px-2 py-1 text-center">{item.uom || "—"}</td>}
                <td className="border border-gray-900 px-2 py-1 text-right">{sym}{fmt(invoice.currency, item.unitPrice)}</td>
                {showDiscount && <td className="border border-gray-900 px-2 py-1 text-right">{sym}{fmt(invoice.currency, discAmt)}</td>}
                {showTaxation && <td className="border border-gray-900 px-2 py-1 text-center">{item.taxation || "—"}</td>}
                {showRemarks && <td className="border border-gray-900 px-2 py-1">{item.remarks || "—"}</td>}
                <td className="border border-gray-900 px-2 py-1 text-right">{sym}{fmt(invoice.currency, item.amount)}</td>
              </tr>
            )
          })}
          {Array.from({ length: Math.max(0, 1 - invoice.items.length) }).map((_, i) => (
            <tr key={`pad-${i}`}>
              <td className="border border-gray-900 px-1.5 py-3">&nbsp;</td>
              <td className="border border-gray-900 px-2 py-3">&nbsp;</td>
              {showSpec && <td className="border border-gray-900 px-2 py-3">&nbsp;</td>}
              {showProjectSite && <td className="border border-gray-900 px-2 py-3">&nbsp;</td>}
              <td className="border border-gray-900 px-2 py-3">&nbsp;</td>
              {showUom && <td className="border border-gray-900 px-2 py-3">&nbsp;</td>}
              <td className="border border-gray-900 px-2 py-3">&nbsp;</td>
              {showDiscount && <td className="border border-gray-900 px-2 py-3">&nbsp;</td>}
              {showTaxation && <td className="border border-gray-900 px-2 py-3">&nbsp;</td>}
              {showRemarks && <td className="border border-gray-900 px-2 py-3">&nbsp;</td>}
              <td className="border border-gray-900 px-2 py-3">&nbsp;</td>
            </tr>
          ))}
          <tr>
            <td colSpan={totalColSpan} className="border border-gray-900 px-2 py-1 text-right font-semibold">
              <span className="font-khmer">សរុប ({invoice.currency === "KHR" ? "រៀល" : "ដុល្លារ"})</span> / Sub Total ({invoice.currency})
            </td>
            <td className="border border-gray-900 px-2 py-1 text-right font-semibold">{sym}{fmt(invoice.currency, invoice.subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={totalColSpan} className="border border-gray-900 px-2 py-1 text-right font-semibold">
              <span className="font-khmer">អាករលើតម្លៃបន្ថែម {isTax ? "១០%" : "០%"} ({invoice.currency === "KHR" ? "រៀល" : "ដុល្លារ"})</span> / VAT {isTax ? "10%" : "0%"} ({invoice.currency})
            </td>
            <td className="border border-gray-900 px-2 py-1 text-right font-semibold">{sym}{fmt(invoice.currency, invoice.tax)}</td>
          </tr>
          <tr className="font-bold">
            <td colSpan={totalColSpan} className="border border-gray-900 px-2 py-1.5 text-right">
              <span className="font-khmer">សរុបរួម ({invoice.currency === "KHR" ? "រៀល" : "ដុល្លារ"})</span> / Grand Total ({invoice.currency})
            </td>
            <td className="border border-gray-900 px-2 py-1.5 text-right">{sym}{fmt(invoice.currency, invoice.total)}</td>
          </tr>
          {invoice.currency !== "KHR" && (
            <tr className="font-bold">
              <td colSpan={totalColSpan} className="border border-gray-900 px-2 py-1.5 text-right">
                <span className="font-khmer">សរុបរួម (រៀល)</span> / Grand Total (KHR)
              </td>
              <td className="border border-gray-900 px-2 py-1.5 text-right">R{fmt("KHR", invoice.totalKHR)}</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Notes — body comes from Settings → Environment → Note on Invoice */}
      <div className="mt-5 text-[11px]">
        <p className="font-khmer font-semibold">សម្គាល់/ <span className="font-normal">Notes</span></p>
        {noteOnInvoice && (
          <p className="pt-1 whitespace-pre-line">{noteOnInvoice}</p>
        )}
        {invoice.notes && invoice.notes.trim() !== noteOnInvoice?.trim() && (
          <p className="mt-2 whitespace-pre-line italic text-gray-600">{invoice.notes}</p>
        )}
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
