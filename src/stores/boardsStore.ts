import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface CustomBoard {
  id: string
  name: string
  description: string
  isFavorite: boolean
  unreadCount: number
  members: string[]
  createdAt: string
}

interface BoardsState {
  boards: CustomBoard[]
  createBoard: (input: { name: string; description: string; createdBy: string }) => CustomBoard
  updateBoard: (id: string, patch: Partial<Omit<CustomBoard, "id">>) => void
  deleteBoard: (id: string) => void
  toggleFavorite: (id: string) => void
  clearUnread: (id: string) => void
}

const seed: CustomBoard[] = [
  { id: "b-news", name: "News", description: "Company announcements", isFavorite: false, unreadCount: 0, members: ["Heng Hab"], createdAt: "01-01-2026" },
  { id: "b-testing", name: "Testing", description: "QA discussions", isFavorite: false, unreadCount: 0, members: ["Heng Hab"], createdAt: "01-01-2026" },
  { id: "b-wabooks", name: "我是", description: "", isFavorite: false, unreadCount: 1, members: ["Heng Hab"], createdAt: "01-01-2026" },
  { id: "b-korean", name: "korean shop", description: "", isFavorite: true, unreadCount: 0, members: ["Heng Hab"], createdAt: "01-01-2026" },
]

export const useBoardsStore = create<BoardsState>()(
  persist(
    (set) => ({
      boards: seed,
      createBoard: ({ name, description, createdBy }) => {
        const now = new Date()
        const board: CustomBoard = {
          id: `b-${Date.now()}`,
          name: name.trim(),
          description: description.trim(),
          isFavorite: false,
          unreadCount: 0,
          members: [createdBy],
          createdAt: `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`,
        }
        set((state) => ({ boards: [...state.boards, board] }))
        return board
      },
      updateBoard: (id, patch) =>
        set((state) => ({ boards: state.boards.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
      deleteBoard: (id) => set((state) => ({ boards: state.boards.filter((b) => b.id !== id) })),
      toggleFavorite: (id) =>
        set((state) => ({ boards: state.boards.map((b) => (b.id === id ? { ...b, isFavorite: !b.isFavorite } : b)) })),
      clearUnread: (id) =>
        set((state) => ({ boards: state.boards.map((b) => (b.id === id ? { ...b, unreadCount: 0 } : b)) })),
    }),
    {
      name: "wabooks_boards_store",
      version: 2,
      migrate: (persisted, version) => {
        // v1 → v2: re-seed (added 我是 board, renamed Korean Team → korean shop).
        if (version < 2) return { boards: seed }
        return persisted as { boards: CustomBoard[] }
      },
    },
  ),
)
