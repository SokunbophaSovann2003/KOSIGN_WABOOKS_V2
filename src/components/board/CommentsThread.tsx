"use client"

import { useEffect, useRef, useState } from "react"
import { Send, Paperclip } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useAuthStore } from "@/stores/authStore"

interface Comment {
  id: string
  author: string
  text: string
  timestamp: string
}

const STORAGE_PREFIX = "wabooks_board_comments_"

function loadComments(threadKey: string): Comment[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + threadKey)
    return raw ? (JSON.parse(raw) as Comment[]) : []
  } catch {
    return []
  }
}

function saveComments(threadKey: string, comments: Comment[]) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_PREFIX + threadKey, JSON.stringify(comments))
  } catch {
    // ignore quota errors
  }
}

interface CommentsThreadProps {
  threadKey: string
}

export function CommentsThread({ threadKey }: CommentsThreadProps) {
  const me = useAuthStore((s) => s.user?.name) ?? "Admin"
  const [comments, setComments] = useState<Comment[]>([])
  const [draft, setDraft] = useState("")
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setComments(loadComments(threadKey))
  }, [threadKey])

  function send() {
    const text = draft.trim()
    if (!text) return
    const next: Comment = {
      id: `c-${Date.now()}`,
      author: me,
      text,
      timestamp: new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }),
    }
    const updated = [...comments, next]
    setComments(updated)
    saveComments(threadKey, updated)
    setDraft("")
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="h-12 px-4 flex items-center border-b">
        <h3 className="text-base font-semibold text-gray-800">Comments</h3>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {comments.length === 0 ? (
          <p className="text-xs text-gray-400 italic text-center pt-8">No comments yet</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-medium text-gray-800">{c.author}</span>
                <span className="text-[10px] text-gray-400">{c.timestamp}</span>
              </div>
              <p className="text-gray-700 mt-0.5 whitespace-pre-wrap">{c.text}</p>
            </div>
          ))
        )}
      </div>
      <div className="border-t p-3">
        <div className="relative">
          <Textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Press Shift + Enter to add a new line"
            rows={2}
            className="text-sm resize-none pr-20"
          />
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-[30px] w-7 text-gray-400">
              <Paperclip className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              className="h-[30px] w-7 bg-[#0069B9] hover:bg-[#0057A0]"
              onClick={send}
              disabled={!draft.trim()}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
