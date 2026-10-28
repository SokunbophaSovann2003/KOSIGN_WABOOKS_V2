"use client"

import Link from "next/link"
import { useState } from "react"
import { Clock, CheckCircle2, XCircle, FileText, MoreHorizontal, Pin, Globe, Lock, Share2, Edit, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { type FeedItem, pinDaysAgo } from "@/lib/utils/boardFeed"
import { renderMentions } from "@/lib/utils/mentions"
import { useEmployeesStore } from "@/stores/employeesStore"
import { cn } from "@/lib/utils"

const statusConfig: Record<NonNullable<FeedItem["status"]>, { icon: React.ReactNode; label: string; className: string }> = {
  Pending: { icon: <Clock className="h-3 w-3" />, label: "Pending", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  Completed: { icon: <CheckCircle2 className="h-3 w-3" />, label: "Completed", className: "bg-green-100 text-green-700 border-green-200" },
  Rejected: { icon: <XCircle className="h-3 w-3" />, label: "Rejected", className: "bg-red-100 text-red-700 border-red-200" },
  Draft: { icon: <FileText className="h-3 w-3" />, label: "Draft", className: "bg-gray-100 text-gray-600 border-gray-200" },
}

function initials(name: string): string {
  if (!name) return "?"
  return name.split(/\s+/).map((p) => p[0]?.toUpperCase()).filter(Boolean).slice(0, 2).join("")
}

interface FeedCardProps {
  item: FeedItem
  onEdit?: () => void
  onDelete?: () => void
  onPostToBoard?: () => void
}

export function FeedCard({ item, onEdit, onDelete, onPostToBoard }: FeedCardProps) {
  const sc = item.status ? statusConfig[item.status] : null
  const isClickable = item.href !== "#"
  const days = pinDaysAgo(item.pinnedAt)
  const [menuOpen, setMenuOpen] = useState(false)
  const hasMenu = !!(onEdit || onDelete || onPostToBoard)
  const employees = useEmployeesStore((s) => s.employees)

  function stop(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
  }

  const inner = (
    <div className="rounded-md border bg-white p-4 hover:border-blue-300 hover:shadow-sm transition-all">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-xs font-semibold shrink-0">
          {initials(item.author)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-800">{item.author}</span>
            <span className="text-xs text-gray-500">{item.date}</span>
            <div className="ml-auto flex items-center gap-2">
              {days !== null && (
                <span className="inline-flex items-center gap-1 text-[11px] text-red-600 font-medium">
                  <Pin className="h-3 w-3 fill-red-600" />
                  {days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"}`}
                </span>
              )}
              {hasMenu && (
                <div className="relative">
                  <button
                    type="button"
                    className="text-gray-400 hover:text-gray-600"
                    onClick={(e) => {
                      stop(e)
                      setMenuOpen((v) => !v)
                    }}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                  {menuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={(e) => {
                          stop(e)
                          setMenuOpen(false)
                        }}
                      />
                      <div className="absolute right-0 top-full mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[160px] py-1">
                        {onPostToBoard && (
                          <button
                            type="button"
                            onClick={(e) => {
                              stop(e)
                              setMenuOpen(false)
                              onPostToBoard()
                            }}
                            className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                          >
                            <Share2 className="h-3.5 w-3.5" /> Post to board
                          </button>
                        )}
                        {onEdit && (
                          <button
                            type="button"
                            onClick={(e) => {
                              stop(e)
                              setMenuOpen(false)
                              onEdit()
                            }}
                            className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                          >
                            <Edit className="h-3.5 w-3.5" /> Edit
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              stop(e)
                              setMenuOpen(false)
                              onDelete()
                            }}
                            className="w-full px-3 py-2 text-sm text-left hover:bg-red-50 flex items-center gap-2 text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
            <span>{item.subtitle}</span>
            {item.visibility && (
              <span className="inline-flex items-center gap-1 text-gray-500">
                ·{" "}
                {item.visibility === "Public" ? (
                  <Globe className="h-3 w-3" />
                ) : (
                  <Lock className="h-3 w-3" />
                )}
                {item.visibility}
              </span>
            )}
          </p>
          <div className="mt-2 flex items-center gap-2">
            {sc && (
              <Badge className={cn("inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium border", sc.className)}>
                {sc.icon} {sc.label}
              </Badge>
            )}
            <h3 className="text-base font-semibold text-gray-900 truncate">{item.title}</h3>
          </div>
          {item.body && <p className="text-sm text-gray-700 mt-2 line-clamp-2 whitespace-pre-wrap">{renderMentions(item.body, employees)}</p>}
          <p className="text-xs text-gray-500 mt-2">
            {item.commentsCount === 0 ? "0 comment" : `${item.commentsCount} ${item.commentsCount === 1 ? "comment" : "Comments"}`}
          </p>
        </div>
      </div>
    </div>
  )

  return isClickable ? <Link href={item.href} className="block">{inner}</Link> : inner
}
