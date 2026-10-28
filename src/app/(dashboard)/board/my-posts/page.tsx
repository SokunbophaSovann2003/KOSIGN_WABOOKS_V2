"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { FeedCard } from "@/components/board/FeedCard"
import { ArticleComposerModal } from "@/components/board/ArticleComposerModal"
import { PostToBoardModal } from "@/components/board/PostToBoardModal"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { SuccessDialog } from "@/components/shared/SuccessDialog"
import { useAuthStore } from "@/stores/authStore"
import { usePersistedState } from "@/hooks/usePersistedState"
import { deleteApproval, mockApprovals } from "@/lib/mockData/approvals.mock"
import { deleteBoardPost, mockBoardPosts, type BoardPost } from "@/lib/mockData/boardPosts.mock"
import { approvalToFeedItem, postToFeedItem, sortFeed, type FeedItem, type FeedKind } from "@/lib/utils/boardFeed"
import { cn } from "@/lib/utils"

type FeedTab = "all" | "Article" | "Approval" | "Draft"

const TABS: { key: FeedTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "Article", label: "Article" },
  { key: "Approval", label: "Approval" },
  { key: "Draft", label: "Draft" },
]

export default function BoardMyPostsPage() {
  const router = useRouter()
  const me = useAuthStore((s) => s.user?.name)
  const [items, setItems] = useState<FeedItem[]>([])
  const [tab, setTab] = useState<FeedTab>("all")
  const [search, setSearch] = useState("")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_board_myposts_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_board_myposts_filter_date_to", null)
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
    if (!me) return
    const approvalItems = mockApprovals.filter((a) => a.requestor === me).map(approvalToFeedItem)
    const postItems = mockBoardPosts.filter((p) => p.author === me && !p.boardId).map(postToFeedItem)
    setItems(sortFeed([...approvalItems, ...postItems]))
  }, [me])

  useEffect(() => {
    refresh()
  }, [refresh])

  const counts = useMemo(() => {
    const c: Record<FeedTab, number> = { all: 0, Article: 0, Approval: 0, Draft: 0 }
    for (const it of items) {
      c.all++
      c[it.kind as FeedKind]++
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
    return byTab.filter(
      (i) => i.title.toLowerCase().includes(q) || i.body.toLowerCase().includes(q),
    )
  }, [items, tab, search, dateFrom, dateTo])

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="My Posts" />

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
        onSaved={() => refresh()}
      />
      <PostToBoardModal
        open={!!crossPostId}
        onClose={() => setCrossPostId(null)}
        postId={crossPostId ?? ""}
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
            <p className="text-sm text-gray-500">No posts yet.</p>
          </div>
        ) : (
          filtered.map((it) => {
            const isFinalized = !it.isPost && (it.status === "Completed" || it.status === "Rejected")
            return (
              <FeedCard
                key={it.id}
                item={it}
                onEdit={isFinalized ? undefined : () => {
                  if (it.isPost) {
                    const p = mockBoardPosts.find((x) => x.id === it.sourceId)
                    if (p) setEditPost(p)
                  } else {
                    router.push(it.href)
                  }
                }}
                onDelete={isFinalized ? undefined : async () => {
                  const confirmed = await showConfirm(`Delete "${it.title}"?`)
                  if (!confirmed) return
                  if (it.isPost) deleteBoardPost(it.sourceId)
                  else deleteApproval(it.sourceId)
                  refresh()
                }}
                onPostToBoard={it.isPost && it.kind === "Article" ? () => setCrossPostId(it.sourceId) : undefined}
              />
            )
          })
        )}
      </div>
    </div>
  )
}
