"use client"

import { useEffect, useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, MoreHorizontal, Pin, Globe, Lock, Share2, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CommentsThread } from "@/components/board/CommentsThread"
import { ArticleComposerModal } from "@/components/board/ArticleComposerModal"
import { PostToBoardModal } from "@/components/board/PostToBoardModal"
import { SuccessDialog } from "@/components/shared/SuccessDialog"
import {
  mockBoardPosts,
  togglePinBoardPost,
  deleteBoardPost,
  type BoardPost,
} from "@/lib/mockData/boardPosts.mock"
import { useBoardsStore } from "@/stores/boardsStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { pinDaysAgo } from "@/lib/utils/boardFeed"
import { renderMentions } from "@/lib/utils/mentions"
import { cn } from "@/lib/utils"

function initials(name: string): string {
  if (!name) return "?"
  return name.split(/\s+/).map((p) => p[0]?.toUpperCase()).filter(Boolean).slice(0, 2).join("")
}

export default function ArticleDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const boards = useBoardsStore((s) => s.boards)
  const employees = useEmployeesStore((s) => s.employees)
  const [post, setPost] = useState<BoardPost | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [postToBoardOpen, setPostToBoardOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const showConfirm = useConfirmStore((s) => s.show)

  useEffect(() => {
    const p = mockBoardPosts.find((x) => x.id === params.id)
    setPost(p ?? null)
  }, [params.id, tick])

  const breadcrumb = useMemo(() => {
    if (!post) return null
    if (post.boardId) {
      const b = boards.find((bb) => bb.id === post.boardId)
      return b ? { label: b.name, href: `/board/c/${b.id}` } : { label: "Board", href: "/board" }
    }
    return { label: "Home", href: "/board" }
  }, [post, boards])

  if (!post) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <p className="text-sm text-gray-500">Post not found.</p>
          <Button variant="link" onClick={() => router.push("/board")}>
            Back to Home
          </Button>
        </div>
      </div>
    )
  }

  const days = pinDaysAgo(post.pinnedAt)
  const isPinned = !!post.pinnedAt

  function pin() {
    togglePinBoardPost(post!.id)
    setMenuOpen(false)
    setTick((t) => t + 1)
  }
  async function remove() {
    const confirmed = await showConfirm("Delete this post?")
    if (!confirmed) return
    deleteBoardPost(post!.id)
    router.push(breadcrumb?.href ?? "/board")
  }

  return (
    <div className="-m-6 grid grid-cols-[1fr_320px] min-h-[calc(100vh-56px)]">
      {/* Main content */}
      <div className="bg-white">
        <div className="h-12 px-6 flex items-center border-b text-sm">
          {breadcrumb && (
            <>
              <Link href={breadcrumb.href} className="text-gray-500 hover:text-gray-700">
                {breadcrumb.label}
              </Link>
              <span className="mx-2 text-gray-300">{">"}</span>
              <span className="text-gray-800 font-medium truncate">{post.title}</span>
            </>
          )}
        </div>

        <div className="px-8 py-6 max-w-5xl">
          <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-blue-600 hover:underline mb-6">
            <ChevronLeft className="h-4 w-4" /> Back
          </button>

          <div className="flex items-start gap-3 mb-4">
            <div className="h-9 w-9 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-xs font-semibold">
              {initials(post.author)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-800">{post.author}</span>
                <span className="text-xs text-gray-500">
                  {post.createdDate}
                  {post.createdTime && ` @${post.createdTime}`}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
                <span>{post.type}</span>
                <span className="inline-flex items-center gap-1">
                  ·{" "}
                  {post.visibility === "Public" ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {post.visibility}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              {days !== null && (
                <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium">
                  <Pin className="h-3 w-3 fill-red-600" />
                  {days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"}`}
                </span>
              )}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 top-full mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[180px] py-1">
                      <button
                        onClick={() => {
                          setMenuOpen(false)
                          setPostToBoardOpen(true)
                        }}
                        className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                      >
                        <Share2 className="h-3.5 w-3.5" /> Post to board
                      </button>
                      <button
                        onClick={pin}
                        className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                      >
                        <Pin className={cn("h-3.5 w-3.5", isPinned && "fill-red-600 text-red-600")} />
                        {isPinned ? "Unpin" : "Pin"}
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false)
                          setEditOpen(true)
                        }}
                        className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                      >
                        <Edit className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        onClick={remove}
                        className="w-full px-3 py-2 text-sm text-left hover:bg-red-50 flex items-center gap-2 text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-4">{post.title}</h1>

          {post.body ? (
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{renderMentions(post.body, employees)}</p>
          ) : (
            <p className="text-sm text-gray-400 italic">No content</p>
          )}

          <hr className="mt-6 border-gray-200" />
        </div>
      </div>

      {/* Comments column */}
      <div className="border-l bg-white flex flex-col">
        <CommentsThread threadKey={`article-${post.id}`} />
      </div>

      <ArticleComposerModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editPost={post}
        onSaved={() => setTick((t) => t + 1)}
      />
      <PostToBoardModal
        open={postToBoardOpen}
        onClose={() => setPostToBoardOpen(false)}
        postId={post.id}
        excludeBoardIds={post.boardId ? [post.boardId] : []}
        onPosted={(n) => setSuccessMessage(`Posted to ${n} board${n === 1 ? "" : "s"}.`)}
      />
      <SuccessDialog
        open={!!successMessage}
        onClose={() => setSuccessMessage(null)}
        message={successMessage ?? ""}
      />
    </div>
  )
}
