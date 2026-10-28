export type PostType = "Article" | "Draft"
export type PostVisibility = "Public" | "Private"

export interface BoardAttachment {
  name: string
  size: number
}

export interface BoardPost {
  id: string
  authorId: string
  author: string
  type: PostType
  title: string
  body: string
  createdDate: string
  /** Time string like "10:03 am" — populated for new posts; legacy seed may omit. */
  createdTime?: string
  /** undefined = main board (Home / My Posts). Otherwise a custom board id. */
  boardId?: string
  visibility: PostVisibility
  /** Epoch ms when pinned (sorts to top of feed). null = not pinned. */
  pinnedAt: number | null
  /** Epoch ms when the pin expires; null = forever (when pinned). */
  pinnedUntil: number | null
  attachments?: BoardAttachment[]
  commentsCount: number
}

const seed: BoardPost[] = [
  {
    id: "p1",
    authorId: "user-1",
    author: "Heng Hab",
    type: "Article",
    title: "Workshop 2026",
    body: "Reminder: Annual workshop next Friday at 9 AM in the main hall.",
    createdDate: "07-05-2026",
    createdTime: "09:15 am",
    visibility: "Public",
    pinnedAt: null,
    pinnedUntil: null,
    commentsCount: 0,
  },
  {
    id: "p2",
    authorId: "u-001",
    author: "Admin",
    type: "Draft",
    title: "Q2 2026 Financial Update",
    body: "Draft: Summary of Q2 financial performance — to be reviewed before publishing.",
    createdDate: "19-05-2026",
    createdTime: "10:30 am",
    visibility: "Private",
    pinnedAt: null,
    pinnedUntil: null,
    commentsCount: 0,
  },
]

import { createPersistedArray } from "@/lib/api/persisted-store"

const persist = createPersistedArray<BoardPost>("wabooks-board-posts", seed, 3)

export const mockBoardPosts: BoardPost[] = persist.data
export const saveBoardPosts = persist.save

function nowDateTime(): { date: string; time: string } {
  const now = new Date()
  const date = `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`
  const h24 = now.getHours()
  const period = h24 >= 12 ? "pm" : "am"
  const h12 = h24 % 12 || 12
  const time = `${String(h12).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} ${period}`
  return { date, time }
}

export function addBoardPost(input: {
  authorId: string
  author: string
  type: PostType
  title: string
  body: string
  boardId?: string
  visibility: PostVisibility
  /** When set, marks post as Important (pinned). null = pin forever, number = pin until ms. */
  pinnedUntil?: number | null
  attachments?: BoardAttachment[]
}): BoardPost {
  const { date, time } = nowDateTime()
  const isImportant = input.pinnedUntil !== undefined
  const created: BoardPost = {
    id: `p-${Date.now()}`,
    createdDate: date,
    createdTime: time,
    pinnedAt: isImportant ? Date.now() : null,
    pinnedUntil: isImportant ? input.pinnedUntil ?? null : null,
    commentsCount: 0,
    ...input,
  }
  mockBoardPosts.unshift(created)
  saveBoardPosts()
  return created
}

export function updateBoardPost(id: string, patch: Partial<BoardPost>): BoardPost | null {
  const idx = mockBoardPosts.findIndex((p) => p.id === id)
  if (idx === -1) return null
  mockBoardPosts[idx] = { ...mockBoardPosts[idx], ...patch }
  saveBoardPosts()
  return mockBoardPosts[idx]
}

export function deleteBoardPost(id: string): boolean {
  const idx = mockBoardPosts.findIndex((p) => p.id === id)
  if (idx === -1) return false
  mockBoardPosts.splice(idx, 1)
  saveBoardPosts()
  return true
}

export function togglePinBoardPost(id: string): BoardPost | null {
  const post = mockBoardPosts.find((p) => p.id === id)
  if (!post) return null
  if (post.pinnedAt) {
    post.pinnedAt = null
    post.pinnedUntil = null
  } else {
    post.pinnedAt = Date.now()
    post.pinnedUntil = null
  }
  saveBoardPosts()
  return post
}

/** Pin actively until `until` (epoch ms; null = forever). Pass `false` to unpin. */
export function setImportantBoardPost(id: string, until: number | null | false): BoardPost | null {
  const post = mockBoardPosts.find((p) => p.id === id)
  if (!post) return null
  if (until === false) {
    post.pinnedAt = null
    post.pinnedUntil = null
  } else {
    post.pinnedAt = Date.now()
    post.pinnedUntil = until
  }
  saveBoardPosts()
  return post
}

/** Cross-post: copy `id` to each board in `boardIds`, returning the new posts. */
export function crossPostToBoards(id: string, boardIds: string[]): BoardPost[] {
  const source = mockBoardPosts.find((p) => p.id === id)
  if (!source) return []
  const { date, time } = nowDateTime()
  const created: BoardPost[] = boardIds.map((boardId, i) => {
    const copy: BoardPost = {
      ...source,
      id: `p-${Date.now()}-${i}`,
      boardId,
      createdDate: date,
      createdTime: time,
      pinnedAt: null,
      pinnedUntil: null,
      commentsCount: 0,
      attachments: source.attachments ? source.attachments.map((a) => ({ ...a })) : undefined,
    }
    mockBoardPosts.unshift(copy)
    return copy
  })
  saveBoardPosts()
  return created
}
