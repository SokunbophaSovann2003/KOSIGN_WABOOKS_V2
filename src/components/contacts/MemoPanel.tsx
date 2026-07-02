"use client"

import { useEffect, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Pencil, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useMemoStore,
  type Memo,
  type MemoColor,
  MEMO_COLOR_BG,
  MEMO_COLOR_SWATCH,
} from "@/stores/memoStore"
import { useAuthStore } from "@/stores/authStore"
import { useTranslation } from "@/hooks/useTranslation"

const COLORS: MemoColor[] = ["yellow", "green", "blue", "pink", "purple"]
const EMPTY_MEMOS: Memo[] = []

interface MemoPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contactId: string
  contactName?: string
}

function formatStamp(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function MemoPanel({ open, onOpenChange, contactId }: MemoPanelProps) {
  const memos = useMemoStore((s) => s.memos[contactId] ?? EMPTY_MEMOS)
  const addMemo = useMemoStore((s) => s.addMemo)
  const updateMemo = useMemoStore((s) => s.updateMemo)
  const deleteMemo = useMemoStore((s) => s.deleteMemo)
  const user = useAuthStore((s) => s.user)
  const author = user?.name ?? "Admin"
  const { t } = useTranslation()

  const [color, setColor] = useState<MemoColor>("pink")
  const [content, setContent] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState("")

  useEffect(() => {
    if (open) {
      setContent("")
      setColor("pink")
      setEditingId(null)
      setEditDraft("")
    }
  }, [open])

  function handleSave() {
    const trimmed = content.trim()
    if (!trimmed) return
    addMemo(contactId, trimmed, color, author)
    setContent("")
  }

  function startEdit(m: Memo) {
    setEditingId(m.id)
    setEditDraft(m.content)
  }

  function commitEdit(m: Memo) {
    const trimmed = editDraft.trim()
    if (!trimmed) return
    updateMemo(contactId, m.id, trimmed, m.color)
    setEditingId(null)
    setEditDraft("")
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[380px] sm:w-[400px] flex flex-col p-0">
        <SheetHeader className="px-5 pt-5 pb-3 border-b">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl">{t("memo.title")}</SheetTitle>
            <div className="flex items-center gap-2 mr-6">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setColor(c)}
                  className={cn(
                    "h-5 w-5 rounded-full border transition",
                    MEMO_COLOR_SWATCH[c],
                    color === c ? "ring-2 ring-offset-1 ring-gray-400" : "opacity-80 hover:opacity-100"
                  )}
                />
              ))}
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {memos.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">{t("memo.empty")}</p>
          )}
          {memos.map((m) => (
            <div key={m.id} className="space-y-1">
              <p className="text-sm text-gray-700">{m.author}</p>
              {editingId === m.id ? (
                <Textarea
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  className={cn("text-sm", MEMO_COLOR_BG[m.color])}
                  rows={2}
                  autoFocus
                  onBlur={() => commitEdit(m)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      commitEdit(m)
                    }
                    if (e.key === "Escape") setEditingId(null)
                  }}
                />
              ) : (
                <div className={cn("text-sm rounded-md border px-3 py-2", MEMO_COLOR_BG[m.color])}>
                  {m.content}
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{formatStamp(m.createdAt)}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Edit memo"
                    className="hover:text-gray-600"
                    onClick={() => (editingId === m.id ? commitEdit(m) : startEdit(m))}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete memo"
                    className="hover:text-red-500"
                    onClick={() => deleteMemo(contactId, m.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t px-5 py-4 space-y-3">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t("memo.placeholder")}
            rows={5}
            className={cn("text-sm resize-none", MEMO_COLOR_BG[color])}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("memo.cancel")}
            </Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={handleSave}
              disabled={!content.trim()}
            >
              {t("memo.save")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
