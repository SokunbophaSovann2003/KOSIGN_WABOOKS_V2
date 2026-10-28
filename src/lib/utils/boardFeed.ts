import type { BoardAttachment, BoardPost, PostVisibility } from "@/lib/mockData/boardPosts.mock"
import type { Approval } from "@/lib/mockData/approvals.mock"
import { parseDDMMYYYYMs } from "@/lib/utils"

export type FeedKind = "Article" | "Approval" | "Draft"

export interface FeedItem {
  id: string
  kind: FeedKind
  authorId: string
  author: string
  /** DD-MM-YYYY string from source */
  date: string
  time?: string
  /** Sortable epoch derived from `date` (latest first). */
  sortKey: number
  title: string
  body: string
  subtitle: string
  status?: "Pending" | "Completed" | "Rejected" | "Draft"
  visibility?: PostVisibility
  pinnedAt?: number | null
  attachments?: BoardAttachment[]
  documentNo?: string
  commentsCount: number
  href: string
  /** undefined = main board, otherwise custom board id. */
  boardId?: string
  /** Original source id for actions (post id or approval id). */
  sourceId: string
  isPost: boolean
}


export function approvalToFeedItem(a: Approval): FeedItem {
  return {
    id: `approval-${a.id}`,
    kind: a.status === "Draft" ? "Draft" : "Approval",
    authorId: a.requestor,
    author: a.requestor,
    date: a.requestedDate,
    sortKey: parseDDMMYYYYMs(a.requestedDate),
    title: a.title || a.documentType,
    body: a.description,
    subtitle: `${a.requestType}  ·  ${a.documentNo}`,
    status: a.status,
    documentNo: a.documentNo,
    commentsCount: 0,
    href: `/board/approval/${encodeURIComponent(a.documentNo)}`,
    sourceId: a.id,
    isPost: false,
  }
}

export function isPinActive(post: { pinnedAt: number | null; pinnedUntil?: number | null }): boolean {
  if (!post.pinnedAt) return false
  if (post.pinnedUntil != null && post.pinnedUntil < Date.now()) return false
  return true
}

export function postToFeedItem(p: BoardPost): FeedItem {
  const pinned = isPinActive(p)
  return {
    id: `post-${p.id}`,
    kind: p.type,
    authorId: p.authorId,
    author: p.author,
    date: p.createdDate,
    time: p.createdTime,
    sortKey: parseDDMMYYYYMs(p.createdDate),
    title: p.title,
    body: p.body,
    subtitle: p.type === "Draft" ? "Draft" : "Article",
    visibility: p.visibility,
    pinnedAt: pinned ? p.pinnedAt : null,
    attachments: p.attachments,
    commentsCount: p.commentsCount,
    href: `/board/article/${p.id}`,
    boardId: p.boardId,
    sourceId: p.id,
    isPost: true,
  }
}

/** Sort: pinned first (newest pin first), then by date. */
export function sortFeed(items: FeedItem[]): FeedItem[] {
  return [...items].sort((a, b) => {
    const ap = a.pinnedAt ?? 0
    const bp = b.pinnedAt ?? 0
    if (ap !== bp) return bp - ap
    return b.sortKey - a.sortKey
  })
}

/** Days since `pinnedAt` (epoch ms), used for the pin badge. */
export function pinDaysAgo(pinnedAt: number | null | undefined): number | null {
  if (!pinnedAt) return null
  const days = Math.floor((Date.now() - pinnedAt) / (1000 * 60 * 60 * 24))
  return Math.max(0, days)
}
