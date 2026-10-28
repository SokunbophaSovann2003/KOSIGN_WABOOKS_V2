"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Download, Upload, Trash2, FileSpreadsheet, CheckCircle2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { exportToExcel } from "@/lib/export-excel"

export default function InvoiceUploadPage() {
  const router = useRouter()
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string } | null>(null)
  const [previewData, setPreviewData] = useState<{ complete: number; error: number }>({ complete: 0, error: 0 })

  function handleUpload() {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".xlsx,.xls,.csv"
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        setUploadedFile({ name: file.name, size: `${(file.size / 1024).toFixed(1)} KB` })
        setPreviewData({ complete: 3, error: 1 })
        toast.success(`File "${file.name}" uploaded`)
      }
    }
    input.click()
  }

  function handleDownloadTemplate() {
    const templateRows = [
      {
        "Invoice No.": "IV20260408001",
        "Type": "tax",
        "Date": "08-04-2026",
        "Contact Name": "KOSIGN Cambodia",
        "Tax ID": "K001-900000001",
        "Currency": "USD",
        "Issue Date": "2026-04-08",
        "Due Date": "2026-05-08",
        "Payment Terms": "NET30",
        "Item": "Consulting service",
        "Quantity": 1,
        "Unit Price": 1200.00,
        "Taxation": "VAT 10%",
        "Remarks": "",
      },
    ]
    exportToExcel(templateRows, "invoice_import_template.xlsx", "Invoices Template")
  }

  function handleSaveImport() {
    if (!uploadedFile) return
    if (previewData.error > 0) {
      toast.error(`Cannot import — ${previewData.error} row(s) have errors. Fix them first.`)
      return
    }
    toast.success(`${previewData.complete} invoice(s) imported successfully`)
    router.push("/sales/invoice")
  }

  function handleRemoveFile() {
    setUploadedFile(null)
    setPreviewData({ complete: 0, error: 0 })
  }

  return (
    <div>
      <div className="mb-6">
        <Link href="/sales/invoice" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
          <ArrowLeft className="h-4 w-4" /> Back to Invoices
        </Link>
        <PageHeader title="Upload with Excel" description="Import invoices from an Excel file" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Instructions */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Step 1: Download Template</CardTitle></CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500 mb-3">Download the Excel template and fill in your invoice data following the required format.</p>
              <Button variant="outline" size="sm" className="w-full" onClick={handleDownloadTemplate}>
                <Download className="h-4 w-4 mr-2" /> Download Form
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Step 2: Upload File</CardTitle></CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500 mb-3">Upload your completed Excel file. Supported formats: .xlsx, .xls, .csv</p>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full" onClick={handleUpload}>
                  <Upload className="h-4 w-4 mr-2" /> Open File
                </Button>
                {uploadedFile && (
                  <div className="flex items-center justify-between bg-blue-50 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-blue-500" />
                      <div>
                        <p className="text-xs font-medium text-gray-700">{uploadedFile.name}</p>
                        <p className="text-[10px] text-gray-400">{uploadedFile.size}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={handleRemoveFile}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Step 3: Review & Save</CardTitle></CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500 mb-3">Review the preview data, fix any errors, then save to import.</p>
              <Button size="sm" className="w-full bg-[#0069B9] hover:bg-[#0057A0]" disabled={!uploadedFile} onClick={handleSaveImport}>
                Save
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right: Preview */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="pt-6">
              <Tabs defaultValue="complete">
                <TabsList>
                  <TabsTrigger value="complete" className="gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Complete ({previewData.complete})
                  </TabsTrigger>
                  <TabsTrigger value="error" className="gap-1.5">
                    <XCircle className="h-3.5 w-3.5 text-red-500" /> Error ({previewData.error})
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="complete" className="mt-4">
                  {previewData.complete > 0 ? (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead>#</TableHead><TableHead>Invoice No.</TableHead><TableHead>Contact</TableHead><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Currency</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          <TableRow><TableCell>1</TableCell><TableCell className="font-mono text-sm">IV20260408001</TableCell><TableCell>KOSIGN Cambodia</TableCell><TableCell>08-04-2026</TableCell><TableCell>$1,200.00</TableCell><TableCell>USD</TableCell></TableRow>
                          <TableRow><TableCell>2</TableCell><TableCell className="font-mono text-sm">IV20260408002</TableCell><TableCell>ACLEDA Bank</TableCell><TableCell>08-04-2026</TableCell><TableCell>$500.00</TableCell><TableCell>USD</TableCell></TableRow>
                          <TableRow><TableCell>3</TableCell><TableCell className="font-mono text-sm">IV20260408003</TableCell><TableCell>NagaWorld</TableCell><TableCell>08-04-2026</TableCell><TableCell>$3,200.00</TableCell><TableCell>USD</TableCell></TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-16 text-gray-400">
                      <FileSpreadsheet className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Upload an Excel file to preview data</p>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="error" className="mt-4">
                  {previewData.error > 0 ? (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead>Row</TableHead><TableHead>Field</TableHead><TableHead>Error</TableHead><TableHead>Value</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          <TableRow className="bg-red-50"><TableCell>4</TableCell><TableCell>Contact</TableCell><TableCell className="text-red-600 text-xs">Contact not found in system</TableCell><TableCell>Unknown Company XYZ</TableCell></TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-16 text-gray-400">
                      <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-30 text-green-300" />
                      <p className="text-sm">No errors found</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
