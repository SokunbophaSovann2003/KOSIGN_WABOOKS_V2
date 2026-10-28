"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { useParams, useRouter } from "next/navigation"
import { Search, MoreHorizontal, UserPlus, UserIcon } from "lucide-react"
import { FeedCard } from "@/components/board/FeedCard"
import { ArticleComposerModal } from "@/components/board/ArticleComposerModal"
import { PostToBoardModal } from "@/components/board/PostToBoardModal"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { SuccessDialog } from "@/components/shared/SuccessDialog"
import { usePersistedState } from "@/hooks/usePersistedState"
import { Button } from "@/components/ui/button"
import { useBoardsStore } from "@/stores/boardsStore"
import { deleteBoardPost, mockBoardPosts, type BoardPost } from "@/lib/mockData/boardPosts.mock"
import { postToFeedItem, sortFeed, type FeedItem } from "@/lib/utils/boardFeed"
import { cn } from "@/lib/utils"

type Tab = "all" | "Article" | "Draft"

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "Article", label: "Article" },
  { key: "Draft", label: "Draft" },
]

export default function CustomBoardPage() {
  const params = useParams<{ boardId: string }>()
  const router = useRouter()
  const boards = useBoardsStore((s) => s.boards)
  const clearUnread = useBoardsStore((s) => s.clearUnread)
  const board = boards.find((b) => b.id === params.boardId)

  const [items, setItems] = useState<FeedItem[]>([])
  const [tab, setTab] = useState<Tab>("all")
  const [search, setSearch] = useState("")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_board_channel_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_board_channel_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [composerOpen, setComposerOpen] = useState(false)
  const [editPost, setEditPost] = useState<BoardPost | null>(null)
  const [crossPostId, setCrossPostId] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const showConfirm = useConfirmStore((s) => s.show)

  const refresh = useCallback(() => {
    if (!params.boardId) return
    const posts = mockBoardPosts.filter((p) => p.boardId === params.boardId).map(postToFeedItem)
    setItems(sortFeed(posts))
  }, [params.boardId])

  useEffect(() => {
    if (!params.boardId) return
    clearUnread(params.boardId)
    refresh()
  }, [params.boardId, clearUnread, refresh])

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: 0, Article: 0, Draft: 0 }
    for (const it of items) {
      c.all++
      if (it.kind === "Article") c.Article++
      if (it.kind === "Draft") c.Draft++
    }
    return c
  }, [items])

  const filtered = useMemo(() => {
    const byRange = items.filter((i) => {
      const ms = i.sortKey
      if (dateFrom && ms < dateFrom.getTime()) return false
      if (dateTo && ms > dateTo.getTime()) return false
      return true
    })
    const byTab = tab === "all" ? byRange : byRange.filter((i) => i.kind === tab)
    if (!search.trim()) return byTab
    const q = search.toLowerCase()
    return byTab.filter((i) => i.title.toLowerCase().includes(q) || i.body.toLowerCase().includes(q))
  }, [items, tab, search, dateFrom, dateTo])

  if (!board) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <p className="text-sm text-gray-500">Board not found.</p>
          <Button variant="link" onClick={() => router.push("/board")}>
            Back to Home
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">
            {board.name}{" "}
            {board.description && <span className="ml-1 text-xs font-normal text-gray-500">{board.description}</span>}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">{board.members.length} member</span>
          <button className="h-[30px] w-7 flex items-center justify-center rounded-full bg-gray-100 text-gray-500">
            <UserIcon className="h-3.5 w-3.5" />
          </button>
          <button className="h-[30px] w-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500">
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]">
            <UserPlus className="h-3.5 w-3.5 mr-1" /> Invite
          </Button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setComposerOpen(true)}
        className="w-full text-left rounded-md border bg-white px-4 py-3 text-sm text-gray-400 hover:border-gray-300 mb-4 flex items-center justify-between"
      >
        <span>Write a post...</span>
        <span className="text-[11px] border rounded px-1.5 py-0.5 text-gray-500">C</span>
      </button>

      <ArticleComposerModal
        open={composerOpen || !!editPost}
        onClose={() => {
          setComposerOpen(false)
          setEditPost(null)
        }}
        editPost={editPost}
        boardId={params.boardId}
        onSaved={() => refresh()}
      />
      <PostToBoardModal
        open={!!crossPostId}
        onClose={() => setCrossPostId(null)}
        postId={crossPostId ?? ""}
        excludeBoardIds={[params.boardId]}
        onPosted={(n) => setSuccessMessage(`Posted to ${n} board${n === 1 ? "" : "s"}.`)}
      />
      <SuccessDialog
        open={!!successMessage}
        onClose={() => setSuccessMessage(null)}
        message={successMessage ?? ""}
      />

      <div className="mb-3">
        <AdvancedDateRangePicker from={dateFrom} to={dateTo} onApply={(f, t) => { setDateFrom(f); setDateTo(t) }} />
      </div>

      <div className="flex items-center gap-4 mb-4 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "py-1 text-sm font-medium flex items-center gap-2",
              tab === t.key ? "text-gray-900" : "text-gray-500 hover:text-gray-700",
            )}
          >
            <span className={cn(tab === t.key && "font-semibold")}>{t.label}</span>
            <span
              className={cn(
                "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-medium",
                tab === t.key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600",
              )}
            >
              {counts[t.key]}
            </span>
          </button>
        ))}
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="pl-7 pr-2 h-7 text-xs rounded border border-gray-200 bg-white w-40 focus:outline-none focus:border-blue-400"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-md border bg-white p-12 text-center">
            <div className="mx-auto w-10 h-10 mb-3 text-gray-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <p className="text-sm text-gray-700 font-medium">No post yet.</p>
            <p className="text-xs text-gray-500 mt-1">
              Click <span className="font-medium">&quot;Write a post&quot;</span> or press <span className="font-medium">&quot;C&quot;</span> key to start.
            </p>
          </div>
        ) : (
          filtered.map((it) => (
            <FeedCard
              key={it.id}
              item={it}
              onEdit={() => {
                const p = mockBoardPosts.find((x) => x.id === it.sourceId)
                if (p) setEditPost(p)
              }}
              onDelete={async () => {
                const confirmed = await showConfirm(`Delete "${it.title}"?`)
                if (!confirmed) return
                deleteBoardPost(it.sourceId)
                refresh()
              }}
              onPostToBoard={it.kind === "Article" ? () => setCrossPostId(it.sourceId) : undefined}
            />
          ))
        )}
      </div>
    </div>
  )
}
