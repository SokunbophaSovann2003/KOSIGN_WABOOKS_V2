import type { TimeDeposit } from "@/lib/mockData/timeDeposits.mock"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import type { Contact } from "@/types/contact.types"

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

const SUPPLIER_LABELS: Record<string, string> = {
  taxable_person: "Taxable Person",
  non_taxable: "Non-Taxable Person",
  overseas_company: "Overseas Company",
}

function formatDateDMY(value?: string): string {
  if (!value) return ""
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) return value
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split("-")
    return `${d}-${m}-${y}`
  }
  const dt = new Date(value)
  if (!isNaN(dt.getTime())) {
    const d = String(dt.getDate()).padStart(2, "0")
    const m = String(dt.getMonth() + 1).padStart(2, "0")
    return `${d}-${m}-${dt.getFullYear()}`
  }
  return value
}

function pickPicName(c: Contact): string {
  const billing = c.employeeInfo?.find((e) => e.inChargeOfBilling)
  return (billing ?? c.employeeInfo?.[0])?.name ?? ""
}

function buildBrandingAndApprovalHtml(): string {
  const settings = useInvoiceSettingsStore.getState()
  const company = useCompanyProfileStore.getState()

  const blocks = Math.max(0, Math.min(5, Number(settings.reportBlocks) || 0))
  const columns = settings.reportApprovalColumns.slice(0, blocks)

  let approvalRowHtml = ""
  if (settings.useReportApproval && blocks > 0) {
    const headerCells = columns.map((c) => `<th>${escapeHtml(c || "")}</th>`).join("")
    const blankCells = columns.map(() => `<td>&nbsp;</td>`).join("")
    const dateRow = settings.reportApprovalDate
      ? `<tr>${columns.map(() => `<td>/</td>`).join("")}</tr>`
      : ""
    approvalRowHtml = `
      <div class="approval-row">
        <table>
          <thead><tr>${headerCells}</tr></thead>
          <tbody><tr>${blankCells}</tr>${dateRow}</tbody>
        </table>
      </div>
    `
  }

  const showLogo = settings.reportShowLogo && !!company.logoUrl
  const showPrintDate = settings.reportShowPrintDate
  let brandingHtml = ""
  if (showLogo || showPrintDate) {
    const logoHtml = showLogo
      ? `<img src="${escapeHtml(company.logoUrl as string)}" alt="" />`
      : `<span></span>`
    const dateHtml = showPrintDate
      ? `<span class="filter-label">Printed: ${new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}</span>`
      : `<span></span>`
    brandingHtml = `<div class="branding-row">${logoHtml}${dateHtml}</div>`
  }

  return brandingHtml + approvalRowHtml
}

export function printTable(title: string, filterLabel?: string) {
  const styleId = "wabooks-print-style"

  // Remove any previous print style
  document.getElementById(styleId)?.remove()

  const style = document.createElement("style")
  style.id = styleId
  style.textContent = `
    @media print {
      /* Hide everything except main content */
      body > *:not(#__next),
      nav, aside, header,
      [data-print-hide="true"] {
        display: none !important;
      }

      /* Show print header */
      .print-header {
        display: block !important;
        margin-bottom: 12px;
      }
      .print-header h1 {
        font-size: 18px;
        font-weight: 600;
        margin: 0 0 4px 0;
      }
      .print-header .filter-label {
        font-size: 12px;
        color: #666;
      }

      /* Approval signature row baked into the print header */
      .print-header .approval-row {
        display: flex !important;
        justify-content: flex-end;
        margin: 4px 0 8px 0;
      }
      .print-header .approval-row table {
        border-collapse: collapse;
        font-size: 10px;
      }
      .print-header .approval-row th,
      .print-header .approval-row td {
        border: 1px solid #444 !important;
        padding: 4px 10px !important;
        text-align: center;
        min-width: 70px;
      }
      .print-header .approval-row th { font-weight: 600; }

      /* Branding row (logo + print date) */
      .print-header .branding-row {
        display: flex !important;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 6px;
      }
      .print-header .branding-row img { max-height: 36px; }

      /* Table styles */
      table {
        width: 100% !important;
        min-width: unset !important;
        border-collapse: collapse;
        font-size: 11px;
      }
      th, td {
        border: 1px solid #ccc !important;
        padding: 4px 6px !important;
        text-align: left;
        position: static !important;
        background: white !important;
      }
      th {
        background: #f5f5f5 !important;
        font-weight: 600;
      }

      /* Reset sticky */
      * {
        position: static !important;
        overflow: visible !important;
      }

      /* Hide non-printable columns */
      [data-print-hide-col="true"] {
        display: none !important;
      }

      /* Page setup */
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
    }
  `
  document.head.appendChild(style)

  const printHeader = document.createElement("div")
  printHeader.className = "print-header"
  printHeader.style.display = "none"
  printHeader.innerHTML = `
    ${buildBrandingAndApprovalHtml()}
    <h1>${escapeHtml(title)}</h1>
    ${filterLabel ? `<div class="filter-label">${escapeHtml(filterLabel)}</div>` : ""}
  `

  const mainContent = document.querySelector("main")
  if (mainContent) {
    mainContent.prepend(printHeader)
  }

  window.print()

  setTimeout(() => {
    style.remove()
    printHeader.remove()
  }, 1000)
}

/** Column IDs that can be printed. Matches ViewSetting IDs from ContactTable.tsx. */
type PrintableColumnId =
  | "companyName"
  | "displayName"
  | "taxId"
  | "representative"
  | "tel"
  | "picInfo"
  | "lastUpdate"
  | "registerDate"
  | "typeOfSupplier"
  | "email"

const PRINT_COLUMN_DEFS: Record<PrintableColumnId, { label: string; value: (c: Contact) => string }> = {
  companyName: { label: "Company Name", value: (c) => c.companyNameEn || c.companyNameKh || "" },
  displayName: { label: "Name", value: (c) => c.displayName || "" },
  taxId: { label: "Tax ID", value: (c) => c.taxId || "" },
  representative: { label: "Representative", value: (c) => c.representative?.nameEn || c.representative?.nameKh || "" },
  tel: { label: "TEL", value: (c) => `${c.tel?.code ?? ""} ${c.tel?.number ?? ""}`.trim() },
  picInfo: { label: "PIC Info", value: (c) => pickPicName(c) },
  lastUpdate: { label: "Last Update", value: (c) => formatDateDMY(c.lastUpdate) },
  registerDate: { label: "Register Date", value: (c) => formatDateDMY(c.registeredDate) },
  typeOfSupplier: { label: "Type of Supplier", value: (c) => SUPPLIER_LABELS[c.typeOfSupplier] || c.typeOfSupplier || "" },
  email: { label: "Email", value: (c) => c.email || "" },
}

const PRINT_DEFAULT_COLUMNS: PrintableColumnId[] = [
  "companyName", "displayName", "taxId", "representative", "tel",
  "picInfo", "lastUpdate", "registerDate", "typeOfSupplier", "email",
]

export function printContactsTable(
  contacts: Contact[],
  title: string,
  filterLabel?: string,
  /** Visible column IDs in the order they appear in the table. Omit to print all default columns. */
  visibleColumns?: PrintableColumnId[]
) {
  const styleId = "wabooks-print-style"
  document.getElementById(styleId)?.remove()

  const style = document.createElement("style")
  style.id = styleId
  style.textContent = `
    @media print {
      body > *:not(.print-only-block) {
        display: none !important;
      }
      .print-only-block {
        display: block !important;
      }
      .print-only-block h1 {
        font-size: 18px;
        font-weight: 600;
        margin: 0 0 4px 0;
      }
      .print-only-block .filter-label {
        font-size: 12px;
        color: #666;
      }
      .print-only-block .total-line {
        font-size: 12px;
        margin: 4px 0 8px 0;
      }
      .print-only-block .approval-row {
        display: flex !important;
        justify-content: flex-end;
        margin: 4px 0 8px 0;
      }
      .print-only-block .approval-row table {
        border-collapse: collapse;
        font-size: 10px;
      }
      .print-only-block .approval-row th,
      .print-only-block .approval-row td {
        border: 1px solid #444 !important;
        padding: 4px 10px !important;
        text-align: center;
        min-width: 70px;
      }
      .print-only-block .approval-row th { font-weight: 600; }
      .print-only-block .branding-row {
        display: flex !important;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 6px;
      }
      .print-only-block .branding-row img { max-height: 36px; }
      .print-only-block table.contacts-print {
        width: 100% !important;
        border-collapse: collapse;
        font-size: 10px;
        table-layout: auto;
      }
      .print-only-block table.contacts-print th,
      .print-only-block table.contacts-print td {
        border: 1px solid #ccc !important;
        padding: 4px 6px !important;
        text-align: left;
        background: white !important;
        word-break: break-word;
      }
      .print-only-block table.contacts-print th {
        background: #f5f5f5 !important;
        font-weight: 600;
      }
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
    }
    .print-only-block { display: none; }
  `
  document.head.appendChild(style)

  const columnIds: PrintableColumnId[] =
    visibleColumns && visibleColumns.length > 0 ? visibleColumns : PRINT_DEFAULT_COLUMNS

  const headerHtml = `<thead><tr>${columnIds
    .map((id) => `<th>${escapeHtml(PRINT_COLUMN_DEFS[id].label)}</th>`)
    .join("")}</tr></thead>`
  const rowsHtml = contacts
    .map((c) => {
      const cells = columnIds.map((id) => PRINT_COLUMN_DEFS[id].value(c))
      return `<tr>${cells.map((v) => `<td>${escapeHtml(v)}</td>`).join("")}</tr>`
    })
    .join("")
  const tableHtml = `<table class="contacts-print">${headerHtml}<tbody>${rowsHtml}</tbody></table>`

  const block = document.createElement("div")
  block.className = "print-only-block"
  block.innerHTML = `
    <h1>${escapeHtml(title)}</h1>
    ${filterLabel ? `<div class="filter-label">${escapeHtml(filterLabel)}</div>` : ""}
    <div class="total-line">Total ${contacts.length} Contact(s)</div>
    ${tableHtml}
  `
  document.body.appendChild(block)

  window.print()

  setTimeout(() => {
    style.remove()
    block.remove()
  }, 1000)
}

export function printTimeDeposits(deposits: TimeDeposit[]) {
  const styleId = "wabooks-td-print-style"
  document.getElementById(styleId)?.remove()
  document.querySelector(".td-print-block")?.remove()

  const fmtUSD = (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
  const fmtKHR = (v: number) => `R${v.toLocaleString()}`
  const fmt = (d: TimeDeposit, v: number) => d.currency === "USD" ? fmtUSD(v) : fmtKHR(v)

  const khr = deposits.filter(d => d.currency === "KHR")
  const usd = deposits.filter(d => d.currency === "USD")

  const khrSubTotal = khr.reduce((s, d) => s + d.subscriptionAmount, 0)
  const khrInstTotal = khr.reduce((s, d) => s + d.installmentAmount, 0)
  const khrBalTotal = khr.reduce((s, d) => s + d.balance, 0)
  const usdSubTotal = usd.reduce((s, d) => s + d.subscriptionAmount, 0)
  const usdInstTotal = usd.reduce((s, d) => s + d.installmentAmount, 0)
  const usdBalTotal = usd.reduce((s, d) => s + d.balance, 0)

  const summaryLines = [
    khr.length > 0
      ? `Total(KHR) ${khr.length} account(s) / Subscription Amount : ${fmtKHR(khrSubTotal)} , Installment Amount: ${fmtKHR(khrInstTotal)} , Balance: ${fmtKHR(khrBalTotal)}`
      : null,
    usd.length > 0
      ? `Total(USD) ${usd.length} account(s) / Subscription Amount : ${fmtUSD(usdSubTotal)} , Installment Amount : ${fmtUSD(usdInstTotal)} , Balance: ${fmtUSD(usdBalTotal)}`
      : null,
  ].filter(Boolean)

  const headers = ["Bank", "Account No.", "Account Nickname", "Deposit Title", "Maturity Date", "Currency", "Subscription Amount", "Installment Amount", "Balance"]
  const headerHtml = `<thead><tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>`
  const rowsHtml = deposits.map(d => {
    const cells = [
      d.bank, d.accountNo, d.accountNickname, d.depositTitle || "—",
      d.maturityDate, d.currency,
      fmt(d, d.subscriptionAmount), fmt(d, d.installmentAmount), fmt(d, d.balance),
    ]
    return `<tr>${cells.map(v => `<td>${escapeHtml(String(v))}</td>`).join("")}</tr>`
  }).join("")
  const tableHtml = `<table class="td-print">${headerHtml}<tbody>${rowsHtml}</tbody></table>`

  const style = document.createElement("style")
  style.id = styleId
  style.textContent = `
    .td-print-block { display: none; }
    @media print {
      body > * { display: none !important; }
      .td-print-block {
        display: block !important;
        font-family: Arial, sans-serif;
        font-size: 11px;
        padding: 8mm;
      }
      .td-print-block h1 { font-size: 16px; font-weight: 700; margin: 0 0 6px 0; }
      .td-print-block .summary { font-size: 11px; margin-bottom: 10px; line-height: 1.6; }
      table.td-print { width: 100%; border-collapse: collapse; font-size: 10px; }
      table.td-print th, table.td-print td {
        border: 1px solid #999;
        padding: 4px 6px;
        text-align: left;
      }
      table.td-print th { background: #f0f0f0 !important; font-weight: 600; }
      table.td-print td:nth-child(7),
      table.td-print td:nth-child(8),
      table.td-print td:nth-child(9),
      table.td-print th:nth-child(7),
      table.td-print th:nth-child(8),
      table.td-print th:nth-child(9) { text-align: right; }
      @page { size: A4 portrait; margin: 10mm; }
    }
  `
  document.head.appendChild(style)

  const block = document.createElement("div")
  block.className = "td-print-block"
  block.innerHTML = `
    <h1>Time Deposit</h1>
    <div class="summary">${summaryLines.map(l => escapeHtml(l!)).join("<br/>")}</div>
    ${tableHtml}
  `
  document.body.appendChild(block)

  window.print()

  setTimeout(() => { style.remove(); block.remove() }, 1000)
}
