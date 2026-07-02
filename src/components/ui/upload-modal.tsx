"use client"

import { useState, useCallback, useRef } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Download, Upload, X, FileIcon, Loader2 } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { cn } from "@/lib/utils"

interface UploadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  acceptedTypes?: string[]  // e.g. [".xlsx", ".csv", ".pdf"]
  maxSizeMB?: number
  onUpload?: (file: File) => Promise<void>
  templateUrl?: string
  templateFileName?: string
  templateLabel?: string
  onDownloadTemplate?: () => void
}

export function UploadModal({
  open,
  onOpenChange,
  title = "Upload File",
  acceptedTypes = [".xlsx", ".csv", ".pdf"],
  maxSizeMB = 10,
  onUpload,
  templateUrl,
  templateFileName,
  templateLabel = "Download template",
  onDownloadTemplate,
}: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const maxSizeBytes = maxSizeMB * 1024 * 1024

  const validateFile = useCallback(
    (f: File): string | null => {
      const ext = "." + f.name.split(".").pop()?.toLowerCase()
      if (!acceptedTypes.some((t) => t.toLowerCase() === ext)) {
        return `Invalid file type. Accepted: ${acceptedTypes.join(", ")}`
      }
      if (f.size > maxSizeBytes) {
        return `File too large. Max size: ${maxSizeMB}MB`
      }
      return null
    },
    [acceptedTypes, maxSizeBytes, maxSizeMB]
  )

  const handleFile = useCallback(
    (f: File) => {
      const error = validateFile(f)
      if (error) {
        toast.error(error)
        return
      }
      setFile(f)
    },
    [validateFile]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const f = e.dataTransfer.files[0]
      if (f) handleFile(f)
    },
    [handleFile]
  )

  const handleUpload = async () => {
    if (!file) return
    setIsUploading(true)
    try {
      if (onUpload) {
        await onUpload(file)
      } else {
        // Mock upload delay
        await new Promise((r) => setTimeout(r, 1500))
      }
      toast.success(`"${file.name}" uploaded successfully`)
      setFile(null)
      onOpenChange(false)
    } catch {
      toast.error("Upload failed. Please try again.")
    } finally {
      setIsUploading(false)
    }
  }

  const handleClose = () => {
    if (!isUploading) {
      setFile(null)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {templateUrl && (
          <a
            href={templateUrl}
            download={templateFileName}
            className="inline-flex items-center gap-1.5 text-sm text-[#0069B9] hover:underline self-start"
          >
            <Download className="h-4 w-4" />
            {templateLabel}
          </a>
        )}

        {!templateUrl && onDownloadTemplate && (
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="inline-flex items-center gap-1.5 text-sm text-[#0069B9] hover:underline self-start"
          >
            <Download className="h-4 w-4" />
            {templateLabel}
          </button>
        )}

        {/* Drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
            isDragging
              ? "border-[#0069B9] bg-blue-50"
              : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
          )}
        >
          <Upload className="h-8 w-8 mx-auto mb-3 text-gray-400" />
          <p className="text-sm text-gray-600 mb-1">
            Drag & drop your file here, or{" "}
            <span className="text-[#0069B9] font-medium">browse</span>
          </p>
          <p className="text-xs text-gray-400">
            {acceptedTypes.join(", ")} • Max {maxSizeMB}MB
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={acceptedTypes.join(",")}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
              e.target.value = ""
            }}
          />
        </div>

        {/* Selected file */}
        {file && (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <FileIcon className="h-5 w-5 text-[#0069B9] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-700 truncate">
                {file.name}
              </p>
              <p className="text-xs text-gray-400">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
            {!isUploading && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setFile(null)
                }}
                className="p-1 rounded hover:bg-gray-200"
              >
                <X className="h-4 w-4 text-gray-400" />
              </button>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isUploading}>
            Cancel
          </Button>
          <Button
            className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={handleUpload}
            disabled={!file || isUploading}
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-1 animate-spin" /> Uploading...
              </>
            ) : (
              "Upload"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
