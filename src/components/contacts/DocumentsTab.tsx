"use client"

import { useState } from "react"
import { FileText, Trash2, Download, ImagePlus, Pencil } from "lucide-react"
import { cn } from "@/lib/utils"

interface DocFile {
  name: string
  size: string
  caption?: string
}

type DocumentsTabMode = "add" | "edit" | "view"

function pickFile(opts: { multiple: boolean; onPick: (files: FileList) => void }) {
  const input = document.createElement("input")
  input.type = "file"
  input.accept = ".jpg,.jpeg,.png,.pdf,.doc,.docx"
  input.multiple = opts.multiple
  input.onchange = (e) => {
    const f = (e.target as HTMLInputElement).files
    if (f && f.length > 0) opts.onPick(f)
  }
  input.click()
}

interface DocCardProps {
  file: DocFile
  mode: DocumentsTabMode
  caption?: string
  onRemove?: () => void
  onCaptionChange?: (next: string) => void
}

function DocCard({ file, mode, caption, onRemove, onCaptionChange }: DocCardProps) {
  const isView = mode === "view"
  const editable = !isView && !!onCaptionChange
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(caption ?? file.name)
  return (
    <div className="group w-full border border-gray-200 rounded-md bg-white overflow-hidden">
      <div className="aspect-square bg-gray-50 flex items-center justify-center relative">
        <FileText className="h-12 w-12 text-blue-400" strokeWidth={1.25} />
        <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {/* Download — view mode only */}
          {isView && (
            <button
              type="button"
              className="h-5 w-5 flex items-center justify-center hover:bg-blue-50 rounded group/dl"
              aria-label="Download document"
            >
              <Download className="h-3.5 w-3.5 text-gray-500 group-hover/dl:text-blue-600" />
            </button>
          )}
          {/* Delete — when removable (add/edit mode) */}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="h-5 w-5 flex items-center justify-center hover:bg-red-50 rounded"
              aria-label="Remove document"
            >
              <Trash2 className="h-3.5 w-3.5 text-red-600" />
            </button>
          )}
        </div>
      </div>
      <div className="border-t border-gray-100 px-2 py-1.5 bg-white">
        {editable && editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              const next = draft.trim() || (caption ?? file.name)
              setDraft(next)
              onCaptionChange?.(next)
              setEditing(false)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur()
              if (e.key === "Escape") { setDraft(caption ?? file.name); setEditing(false) }
            }}
            className="w-full text-xs font-medium text-center text-gray-700 outline-none border border-[#0069B9] rounded px-1"
          />
        ) : (
          <div
            className={cn(
              "flex items-center justify-center gap-1 group/caption",
              editable && "cursor-text"
            )}
            onClick={() => editable && setEditing(true)}
          >
            <p
              className={cn(
                "text-xs font-medium text-center truncate text-gray-700",
                editable && "group-hover/caption:text-[#0069B9]"
              )}
              title={editable ? "Click to rename" : file.name}
            >
              {caption ?? file.name}
            </p>
            {editable && (
              <Pencil className="h-3 w-3 text-[#0069B9] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

interface DocRowProps {
  file: DocFile
  caption?: string
  mode: DocumentsTabMode
  onRemove?: () => void
}

function DocRow({ file, caption, mode, onRemove }: DocRowProps) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 border rounded-lg bg-white">
      <FileText className="h-7 w-7 text-blue-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-700 truncate">{caption ?? file.name}</p>
        <p className="text-xs text-gray-400 truncate">{file.size}</p>
      </div>
      {mode === "view" ? (
        <button type="button" className="text-gray-400 hover:text-blue-600 shrink-0" aria-label="Download document">
          <Download className="h-4 w-4" />
        </button>
      ) : (
        onRemove && (
          <button type="button" onClick={onRemove} className="text-gray-400 hover:text-red-500 shrink-0" aria-label="Remove document">
            <Trash2 className="h-4 w-4" />
          </button>
        )
      )}
    </div>
  )
}

interface AddCardProps {
  label: string
  subtitle: string
  onClick: () => void
}

function AddCard({ label, subtitle, onClick }: AddCardProps) {
  const [isDragging, setIsDragging] = useState(false)
  return (
    <button
      type="button"
      onClick={onClick}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => { e.preventDefault(); setIsDragging(false); }}
      className={cn(
        "w-full border rounded-md flex flex-col bg-white transition-colors cursor-pointer overflow-hidden",
        isDragging ? "border-[#0069B9] bg-blue-50" : "border-gray-200 hover:border-[#0069B9]"
      )}
    >
      <div className="aspect-square bg-white flex flex-col items-center justify-center text-center px-2">
        <ImagePlus className="h-7 w-7 text-[#0069B9] mb-2" strokeWidth={1.5} />
        <p className="text-sm font-medium text-[#0069B9] leading-tight">{label}</p>
      </div>
      <div className="border-t border-gray-100 px-2 py-1.5 bg-white">
        <p className="text-xs text-gray-400 text-center">{subtitle}</p>
      </div>
    </button>
  )
}

interface DocumentsTabProps {
  mode: DocumentsTabMode
  businessLicenseFiles?: DocFile[]
  otherDocumentFiles?: DocFile[]
}

// Mock "Other Document" files for view/demo mode (V1 shows pre-existing uploaded docs as image cards)
const MOCK_OTHERS: DocFile[] = [
  { name: "inferno_drift_poster.jpg", size: "245 KB" },
  { name: "kosign_logo.png", size: "18 KB" },
]

export function DocumentsTab({ mode, businessLicenseFiles: initBL, otherDocumentFiles: initOther }: DocumentsTabProps) {
  const isView = mode === "view"
  const [blFile, setBlFile] = useState<DocFile | null>((initBL && initBL[0]) || null)
  const [otherFiles, setOtherFiles] = useState<DocFile[]>(
    initOther || (isView ? MOCK_OTHERS : [])
  )

  function handleBusinessLicenseUpload() {
    pickFile({
      multiple: false,
      onPick: (fileList) => {
        const f = fileList[0]
        setBlFile({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB` })
      },
    })
  }

  function handleOtherUpload() {
    pickFile({
      multiple: true,
      onPick: (fileList) => {
        const next = Array.from(fileList).map((f) => ({
          name: f.name,
          size: `${(f.size / 1024).toFixed(1)} KB`,
        }))
        setOtherFiles((prev) => [...prev, ...next])
      },
    })
  }

  // VIEW mode — V1 layout: [Add BL placeholder OR BL thumbnail] + uploaded others + [Add Other placeholder]
  if (isView) {
    return (
      <div className="grid grid-cols-[repeat(auto-fill,150px)] gap-2.5">
        {/* Business License slot — placeholder if empty, thumbnail if uploaded */}
        {blFile ? (
          <DocCard
            file={blFile}
            mode={mode}
            caption="Business License"
            onRemove={() => setBlFile(null)}
          />
        ) : (
          <AddCard
            label="Add Business License"
            subtitle="Business License"
            onClick={handleBusinessLicenseUpload}
          />
        )}

        {/* Uploaded Other Documents — view mode shows download + delete icons */}
        {otherFiles.map((file, idx) => (
          <DocCard
            key={idx}
            file={file}
            mode="view"
            caption="New Document"
            onRemove={() => setOtherFiles((prev) => prev.filter((_, i) => i !== idx))}
          />
        ))}

        {/* Always-visible Add Other Documents placeholder */}
        <AddCard
          label="Add Other Documents"
          subtitle="New Document"
          onClick={handleOtherUpload}
        />
      </div>
    )
  }

  // ADD / EDIT mode — V1 layout: all docs as cards, no panel/title
  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fill,150px)] gap-2.5">
        {blFile ? (
          <DocCard
            file={blFile}
            caption="Business License"
            mode={mode}
            onRemove={() => setBlFile(null)}
          />
        ) : (
          <AddCard
            label="Add Business License"
            subtitle="Business License"
            onClick={handleBusinessLicenseUpload}
          />
        )}
        {otherFiles.map((file, idx) => (
          <DocCard
            key={idx}
            file={file}
            caption={file.caption ?? "New Document"}
            mode={mode}
            onRemove={() => setOtherFiles((prev) => prev.filter((_, i) => i !== idx))}
            onCaptionChange={(next) =>
              setOtherFiles((prev) => prev.map((f, i) => (i === idx ? { ...f, caption: next } : f)))
            }
          />
        ))}
        <AddCard
          label="Add Other Documents"
          subtitle="New Document"
          onClick={handleOtherUpload}
        />
      </div>
    </div>
  )
}
