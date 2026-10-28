"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useBoardsStore } from "@/stores/boardsStore"
import { useAuthStore } from "@/stores/authStore"

const MAX_DESC = 100

interface Props {
  open: boolean
  onClose: () => void
}

export function NewBoardModal({ open, onClose }: Props) {
  const router = useRouter()
  const me = useAuthStore((s) => s.user?.name) ?? "Admin"
  const createBoard = useBoardsStore((s) => s.createBoard)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  useEffect(() => {
    if (!open) {
      setName("")
      setDescription("")
    }
  }, [open])

  function submit() {
    if (!name.trim()) return
    const board = createBoard({ name, description: description.slice(0, MAX_DESC), createdBy: me })
    onClose()
    router.push(`/board/c/${board.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New board</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-sm">
              Board name <span className="text-red-500">*</span>
            </Label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Board name"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-sm">Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, MAX_DESC))}
              placeholder="Description"
              rows={3}
              className="mt-1.5 resize-none"
            />
            <p className="text-[11px] text-gray-400 text-right mt-1">
              {description.length} /{MAX_DESC}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!name.trim()}
            onClick={submit}
            className="bg-[#0069B9] hover:bg-[#0057A0]"
          >
            Create Board
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
