"use client"

import { useEffect, useMemo, useState } from "react"
import { Search, X, Maximize2 } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useBoardsStore } from "@/stores/boardsStore"
import { crossPostToBoards } from "@/lib/mockData/boardPosts.mock"

interface Props {
  open: boolean
  onClose: () => void
  postId: string
  /** Hide these board IDs (e.g. the post's current board). */
  excludeBoardIds?: string[]
  onPosted?: (count: number) => void
}

export function PostToBoardModal({ open, onClose, postId, excludeBoardIds = [], onPosted }: Props) {
  const boards = useBoardsStore((s) => s.boards)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!open) {
      setSelected(new Set())
      setSearch("")
    }
  }, [open])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return boards
      .filter((b) => !excludeBoardIds.includes(b.id))
      .filter((b) => !q || b.name.toLowerCase().includes(q))
  }, [boards, excludeBoardIds, search])

  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  function submit() {
    if (selected.size === 0) return
    const created = crossPostToBoards(postId, Array.from(selected))
    if (onPosted) onPosted(created.length)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b px-4 h-12">
          <DialogTitle className="text-sm font-semibold text-gray-900">Post to another board</DialogTitle>
          <div className="flex items-center gap-2">
            <button className="text-gray-400 hover:text-gray-600">
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-4 pt-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search board"
              className="w-full pl-8 pr-8 h-9 text-sm border rounded-md focus:outline-none focus:border-blue-400"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] border rounded px-1 text-gray-400">/</span>
          </div>
        </div>

        <div className="px-4 py-3 max-h-[280px] overflow-y-auto">
          <p className="text-[11px] font-medium text-gray-500 mb-2">Boards</p>
          {visible.length === 0 ? (
            <p className="text-xs text-gray-400 italic">No boards available</p>
          ) : (
            <div className="space-y-2">
              {visible.map((b) => (
                <label key={b.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={selected.has(b.id)} onCheckedChange={() => toggle(b.id)} />
                  <span className="text-sm text-gray-700">{b.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={selected.size === 0}
            onClick={submit}
            className="bg-[#0069B9] hover:bg-[#0057A0]"
          >
            Post to board
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
