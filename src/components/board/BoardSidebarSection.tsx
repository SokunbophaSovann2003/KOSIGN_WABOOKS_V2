"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Folder, Settings, Star, Plus } from "lucide-react"
import { useBoardsStore } from "@/stores/boardsStore"
import { NewBoardModal } from "@/components/board/NewBoardModal"
import { useTranslation } from "@/hooks/useTranslation"
import { cn } from "@/lib/utils"

function BoardRow({
  id,
  name,
  unreadCount,
  isFavorite,
  active,
  onToggleFavorite,
}: {
  id: string
  name: string
  unreadCount: number
  isFavorite: boolean
  active: boolean
  onToggleFavorite: () => void
}) {
  return (
    <Link
      href={`/board/c/${id}`}
      className={cn(
        "group flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 text-sm rounded-md",
        active ? "bg-blue-50 text-blue-600 font-medium" : "text-gray-700 hover:bg-gray-100",
      )}
    >
      <Folder className="h-3.5 w-3.5 shrink-0 text-gray-400" />
      <span className="flex-1 truncate text-xs">{name}</span>
      {unreadCount > 0 && (
        <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold">
          {unreadCount}
        </span>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
        }}
        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-gray-400 hover:text-gray-600"
        aria-label="Settings"
      >
        <Settings className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onToggleFavorite()
        }}
        className={cn(
          "p-0.5 transition-colors",
          isFavorite ? "text-yellow-400 hover:text-yellow-500" : "text-gray-300 hover:text-gray-500 opacity-0 group-hover:opacity-100",
        )}
        aria-label="Toggle favorite"
      >
        <Star className="h-3 w-3" fill={isFavorite ? "currentColor" : "none"} />
      </button>
    </Link>
  )
}

export function BoardSidebarSection() {
  const pathname = usePathname()
  const { boards, toggleFavorite } = useBoardsStore()
  const [showModal, setShowModal] = useState(false)
  const { t } = useTranslation()

  const favorites = boards.filter((b) => b.isFavorite)
  const all = boards.filter((b) => !b.isFavorite)

  return (
    <>
      {favorites.length > 0 && (
        <div className="mb-1">
          <div className="px-3 pt-3 pb-1">
            <span className="text-[11px] font-semibold text-gray-500 tracking-wide">{t("sidebar.boardFavorite")}</span>
          </div>
          <div className="space-y-0.5 px-1">
            {favorites.map((b) => (
              <BoardRow
                key={b.id}
                id={b.id}
                name={b.name}
                unreadCount={b.unreadCount}
                isFavorite={b.isFavorite}
                active={pathname === `/board/c/${b.id}`}
                onToggleFavorite={() => toggleFavorite(b.id)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mb-1">
        <div className="px-3 pt-3 pb-1">
          <span className="text-[11px] font-semibold text-gray-500 tracking-wide">{t("sidebar.boardWabooksBoards")}</span>
        </div>
        <div className="space-y-0.5 px-1">
          {all.length === 0 ? (
            <p className="px-3 py-1 text-[11px] text-gray-400 italic">{t("sidebar.boardNoBoards")}</p>
          ) : (
            all.map((b) => (
              <BoardRow
                key={b.id}
                id={b.id}
                name={b.name}
                unreadCount={b.unreadCount}
                isFavorite={b.isFavorite}
                active={pathname === `/board/c/${b.id}`}
                onToggleFavorite={() => toggleFavorite(b.id)}
              />
            ))
          )}
        </div>
      </div>

      <div className="px-2 py-2">
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="w-full flex items-center gap-1.5 px-3 py-1.5 text-xs text-blue-600 hover:bg-blue-50 rounded-md font-medium"
        >
          <Plus className="h-3.5 w-3.5" /> {t("sidebar.boardNewBoard")}
        </button>
      </div>

      <NewBoardModal open={showModal} onClose={() => setShowModal(false)} />
    </>
  )
}
