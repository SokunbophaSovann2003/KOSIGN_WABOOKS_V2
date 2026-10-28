"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Plus, Trash2, Upload } from "lucide-react"
import { cn } from "@/lib/utils"

interface UploadedFile {
  name: string
  size: string
  type: string
}

interface DocumentUploadSlotProps {
  label: string
  sublabel: string
  files: UploadedFile[]
  onUpload: (files: FileList) => void
  onRemove: (index: number) => void
}

function DocumentUploadSlot({ label, sublabel, files, onUpload, onRemove }: DocumentUploadSlotProps) {
  const [isDragging, setIsDragging] = useState(false)

  function handleClick() {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".jpg,.jpeg,.png,.pdf,.doc,.docx"
    input.multiple = true
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files
      if (f) onUpload(f)
    }
    input.click()
  }

  return (
    <div>
      {files.length === 0 ? (
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
            isDragging
              ? "border-blue-400 bg-blue-50"
              : "border-gray-200 bg-gray-50 hover:border-blue-400 hover:bg-blue-50"
          )}
          onClick={handleClick}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            if (e.dataTransfer.files) onUpload(e.dataTransfer.files)
          }}
        >
          <div className="flex flex-col items-center gap-2">
            <div className="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center">
              <Plus className="h-6 w-6 text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-600">{label}</p>
            <p className="text-xs text-gray-400">{sublabel}</p>
            <p className="text-[10px] text-gray-400">JPG, PNG, PDF, DOC, DOCX</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {files.map((file, idx) => (
            <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border">
              <FileText className="h-8 w-8 text-blue-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 truncate">{file.name}</p>
                <p className="text-xs text-gray-400">{file.size}</p>
              </div>
              <button
                onClick={() => onRemove(idx)}
                className="text-gray-400 hover:text-red-500 shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            onClick={handleClick}
            className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 mt-1"
          >
            <Upload className="h-3 w-3" /> Upload more
          </button>
        </div>
      )}
    </div>
  )
}

export function DocumentUploadCards() {
  const [businessLicenseFiles, setBusinessLicenseFiles] = useState<UploadedFile[]>([])
  const [otherFiles, setOtherFiles] = useState<UploadedFile[]>([])

  function handleUpload(setter: React.Dispatch<React.SetStateAction<UploadedFile[]>>) {
    return (fileList: FileList) => {
      const newFiles = Array.from(fileList).map((f) => ({
        name: f.name,
        size: `${(f.size / 1024).toFixed(1)} KB`,
        type: f.type,
      }))
      setter((prev) => [...prev, ...newFiles])
    }
  }

  function handleRemove(setter: React.Dispatch<React.SetStateAction<UploadedFile[]>>) {
    return (index: number) => {
      setter((prev) => prev.filter((_, i) => i !== index))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Documents</CardTitle>
        <p className="text-xs text-gray-500">Upload supporting documents for this contact</p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">Business License</p>
            <DocumentUploadSlot
              label="Add Business License"
              sublabel="Required for tax invoice issuance"
              files={businessLicenseFiles}
              onUpload={handleUpload(setBusinessLicenseFiles)}
              onRemove={handleRemove(setBusinessLicenseFiles)}
            />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">Other Documents</p>
            <DocumentUploadSlot
              label="Add Other Documents"
              sublabel="Contracts, agreements, etc."
              files={otherFiles}
              onUpload={handleUpload(setOtherFiles)}
              onRemove={handleRemove(setOtherFiles)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
