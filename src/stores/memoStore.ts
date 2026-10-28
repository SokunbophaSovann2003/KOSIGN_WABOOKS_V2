import { create } from "zustand"
import { persist } from "zustand/middleware"

export type MemoColor = "yellow" | "green" | "blue" | "pink" | "purple"

export interface Memo {
  id: string
  contactId: string
  author: string
  content: string
  color: MemoColor
  createdAt: string
}

interface MemoStore {
  memos: Record<string, Memo[]>
  addMemo: (contactId: string, content: string, color: MemoColor, author: string) => void
  updateMemo: (contactId: string, id: string, content: string, color: MemoColor) => void
  deleteMemo: (contactId: string, id: string) => void
  getMemos: (contactId: string) => Memo[]
}

export const useMemoStore = create<MemoStore>()(
  persist(
    (set, get) => ({
      memos: {},
      addMemo: (contactId, content, color, author) => {
        const memo: Memo = {
          id: `memo-${Date.now()}`,
          contactId,
          author,
          content,
          color,
          createdAt: new Date().toISOString(),
        }
        set((state) => ({
          memos: { ...state.memos, [contactId]: [memo, ...(state.memos[contactId] ?? [])] },
        }))
      },
      updateMemo: (contactId, id, content, color) => {
        set((state) => ({
          memos: {
            ...state.memos,
            [contactId]: (state.memos[contactId] ?? []).map((m) =>
              m.id === id ? { ...m, content, color } : m
            ),
          },
        }))
      },
      deleteMemo: (contactId, id) => {
        set((state) => ({
          memos: {
            ...state.memos,
            [contactId]: (state.memos[contactId] ?? []).filter((m) => m.id !== id),
          },
        }))
      },
      getMemos: (contactId) => get().memos[contactId] ?? [],
    }),
    { name: "wabooks-memos" }
  )
)

export const MEMO_COLOR_BG: Record<MemoColor, string> = {
  yellow: "bg-yellow-100",
  green: "bg-green-100",
  blue: "bg-blue-100",
  pink: "bg-pink-100",
  purple: "bg-purple-100",
}

export const MEMO_COLOR_SWATCH: Record<MemoColor, string> = {
  yellow: "bg-yellow-200",
  green: "bg-green-200",
  blue: "bg-blue-200",
  pink: "bg-pink-200",
  purple: "bg-purple-200",
}
