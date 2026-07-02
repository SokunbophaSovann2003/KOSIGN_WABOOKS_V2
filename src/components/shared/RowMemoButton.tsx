"use client"

import { StickyNote } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useMemoStore } from "@/stores/memoStore"
import { cn } from "@/lib/utils"

interface RowMemoButtonProps {
  memoKey: string
  onOpen: () => void
  className?: string
}

export function RowMemoButton({ memoKey, onOpen, className }: RowMemoButtonProps) {
  const count = useMemoStore((s) => s.memos[memoKey]?.length ?? 0)
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("h-[30px] w-8 relative", className)}
      aria-label="Memo"
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
    >
      <StickyNote className={count > 0 ? "h-4 w-4 text-pink-500" : "h-4 w-4 text-gray-400"} />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 h-3.5 min-w-[14px] rounded-full bg-pink-500 px-1 text-[9px] font-medium text-white flex items-center justify-center">
          {count}
        </span>
      )}
    </Button>
  )
}
