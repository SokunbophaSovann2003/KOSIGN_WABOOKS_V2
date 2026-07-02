"use client"

import { useRef } from "react"
import { Paperclip, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "@/lib/ui/app-toast"

interface AttachmentFieldProps {
  files: File[]
  onChange: (files: File[]) => void
  label?: string
  className?: string
}

export function AttachmentField({ files, onChange, label = "Attach", className }: AttachmentFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className={className}>
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
          {files.map((file, idx) => (
            <span key={idx} className="inline-flex items-center gap-1 text-primary text-sm">
              <span className="truncate max-w-[220px]">{file.name}</span>
              <button
                type="button"
                onClick={() => {
                  onChange(files.filter((_, i) => i !== idx))
                  toast.success("File removed")
                }}
                className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3 w-3" strokeWidth={3} />
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files || [])
          if (picked.length === 0) return
          onChange([...files, ...picked])
          toast.success(`${picked.length} file(s) attached`)
          e.target.value = ""
        }}
      />
      <Button
        variant="ghost"
        size="sm"
        className="text-primary px-0 hover:bg-transparent hover:text-primary/80"
        onClick={() => inputRef.current?.click()}
      >
        <Paperclip className="h-3.5 w-3.5 mr-1" /> {label}
      </Button>
    </div>
  )
}
