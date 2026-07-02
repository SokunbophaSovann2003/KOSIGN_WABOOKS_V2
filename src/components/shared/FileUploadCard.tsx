"use client"

import { Upload, File, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface FileUploadCardProps {
  onUpload?: (files: FileList) => void
  accept?: string
  maxSize?: string
  className?: string
  files?: { name: string; size: string }[]
  onRemove?: (index: number) => void
}

export function FileUploadCard({
  onUpload,
  accept = ".pdf,.jpg,.png,.xlsx",
  maxSize = "10MB",
  className,
  files = [],
  onRemove,
}: FileUploadCardProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div
        className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:border-blue-400 transition-colors cursor-pointer"
        onClick={() => {
          const input = document.createElement("input")
          input.type = "file"
          input.accept = accept
          input.multiple = true
          input.onchange = (e) => {
            const files = (e.target as HTMLInputElement).files
            if (files && onUpload) onUpload(files)
          }
          input.click()
        }}
      >
        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-600">
          Click to upload or drag and drop
        </p>
        <p className="text-xs text-gray-400 mt-1">
          {accept} (max {maxSize})
        </p>
      </div>
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <File className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-700">{file.name}</span>
                <span className="text-xs text-gray-400">{file.size}</span>
              </div>
              {onRemove && (
                <button
                  onClick={() => onRemove(index)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
