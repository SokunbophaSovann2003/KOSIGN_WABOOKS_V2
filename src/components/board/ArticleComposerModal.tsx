"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AtSign, Paperclip, Globe, Lock, ChevronDown, ChevronUp, Trash2, FileSpreadsheet, FileText, ImageIcon, FileIcon, UserIcon, X, BookmarkIcon, BadgeCheck, Hash, Tag, CalendarIcon, Coins, PanelRightOpen, FilterIcon, Search, ChevronRight } from "lucide-react"
import { format } from "date-fns"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  addBoardPost,
  updateBoardPost,
  type BoardAttachment,
  type BoardPost,
  type PostType,
  type PostVisibility,
} from "@/lib/mockData/boardPosts.mock"
import {
  addApproval,
  nextApprovalDocNo,
  type ApprovalLineItem,
  type ApprovalStatus,
} from "@/lib/mockData/approvals.mock"
import { useAuthStore } from "@/stores/authStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { renderMentions, getEmployeeName } from "@/lib/utils/mentions"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  onClose: () => void
  /** When set, the modal is in edit mode for this post. */
  editPost?: BoardPost | null
  /** When set, new posts go to this custom board. Otherwise main board (Home). */
  boardId?: string
  onSaved?: (post: BoardPost) => void
}

export function ArticleComposerModal({ open, onClose, editPost, boardId, onSaved }: Props) {
  const me = useAuthStore((s) => s.user)
  const employees = useEmployeesStore((s) => s.employees)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [visibility, setVisibility] = useState<PostVisibility>("Public")
  const [showVisMenu, setShowVisMenu] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [important, setImportant] = useState(false)
  const [pinUntil, setPinUntil] = useState<Date | undefined>(undefined)
  const [attachments, setAttachments] = useState<BoardAttachment[]>([])
  const [mentionQuery, setMentionQuery] = useState<string | null>(null)
  const [mentionPos, setMentionPos] = useState<{ top: number; left: number } | null>(null)
  const [mentionIndex, setMentionIndex] = useState(0)
  const [mode, setMode] = useState<"Article" | "Approval">("Article")
  const [apDocNo, setApDocNo] = useState("")
  const [apRequestType, setApRequestType] = useState("Expense approval")
  const [apRequestedDate, setApRequestedDate] = useState<Date | undefined>(new Date())
  const [apScheduledDate, setApScheduledDate] = useState<Date | undefined>(new Date())
  const [apApprover, setApApprover] = useState("")
  const [apLineItems, setApLineItems] = useState<ApprovalLineItem[]>([])
  const [draftPurpose, setDraftPurpose] = useState("")
  const [draftContact, setDraftContact] = useState("")
  const [draftLineDesc, setDraftLineDesc] = useState("")
  const [draftKHR, setDraftKHR] = useState("")
  const [draftUSD, setDraftUSD] = useState("")
  const [sidePanelOpen, setSidePanelOpen] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    if (editPost) {
      setTitle(editPost.title)
      setBody(editPost.body)
      setVisibility(editPost.visibility)
      setImportant(!!editPost.pinnedAt)
      setPinUntil(editPost.pinnedUntil ? new Date(editPost.pinnedUntil) : undefined)
      setAttachments(editPost.attachments ?? [])
      setExpanded(!!editPost.pinnedAt)
    } else {
      setTitle("")
      setBody("")
      setVisibility("Public")
      setImportant(false)
      setPinUntil(undefined)
      setAttachments([])
      setExpanded(false)
    }
    setShowVisMenu(false)
    setMentionQuery(null)
    setMentionPos(null)
    setMentionIndex(0)
    setMode("Article")
    setApDocNo(nextApprovalDocNo())
    setApRequestType("Expense approval")
    setApRequestedDate(new Date())
    setApScheduledDate(new Date())
    setApApprover("")
    setApLineItems([])
    setDraftPurpose("")
    setDraftContact("")
    setDraftLineDesc("")
    setDraftKHR("")
    setDraftUSD("")
    setSidePanelOpen(false)
  }, [open, editPost?.id])

  function save(type: PostType) {
    if (!title.trim() && !body.trim()) return
    const pinnedUntilArg = important ? (pinUntil ? pinUntil.getTime() : null) : undefined
    if (editPost) {
      const updated = updateBoardPost(editPost.id, {
        title: title.trim(),
        body,
        visibility,
        type,
        pinnedAt: important ? editPost.pinnedAt ?? Date.now() : null,
        pinnedUntil: important ? pinUntil?.getTime() ?? null : null,
        attachments: attachments.length > 0 ? attachments : undefined,
      })
      if (updated && onSaved) onSaved(updated)
    } else {
      const created = addBoardPost({
        authorId: me?.id ?? "user-anon",
        author: me?.name ?? "Admin",
        type,
        title: title.trim() || "(Untitled)",
        body,
        boardId,
        visibility,
        pinnedUntil: pinnedUntilArg,
        attachments: attachments.length > 0 ? attachments : undefined,
      })
      if (onSaved) onSaved(created)
    }
    onClose()
  }

  function ddmmyyyy(d: Date | undefined): string | undefined {
    if (!d) return undefined
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
  }

  function saveApproval(status: ApprovalStatus) {
    if (!title.trim()) return
    addApproval({
      title: title.trim(),
      requestor: me?.name ?? "Admin",
      requestType: apRequestType,
      requestedDate: ddmmyyyy(apRequestedDate),
      scheduledDate: ddmmyyyy(apScheduledDate),
      approver: apApprover.trim(),
      description: body,
      lineItems: apLineItems,
      status,
    })
    onClose()
  }

  function addLineItem() {
    if (!draftPurpose.trim() && !draftContact.trim() && !draftLineDesc.trim() && !draftKHR && !draftUSD) return
    setApLineItems((prev) => [
      ...prev,
      {
        id: `li-${Date.now()}`,
        purposeAccount: draftPurpose.trim(),
        contact: draftContact.trim(),
        description: draftLineDesc.trim(),
        amountKHR: Number(draftKHR) || 0,
        amountUSD: Number(draftUSD) || 0,
      },
    ])
    setDraftPurpose("")
    setDraftContact("")
    setDraftLineDesc("")
    setDraftKHR("")
    setDraftUSD("")
  }

  function removeLineItem(id: string) {
    setApLineItems((prev) => prev.filter((li) => li.id !== id))
  }

  const apTotalKHR = apLineItems.reduce((s, li) => s + li.amountKHR, 0) + (Number(draftKHR) || 0)
  const apTotalUSD = apLineItems.reduce((s, li) => s + li.amountUSD, 0) + (Number(draftUSD) || 0)

  function onBodyChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const value = e.target.value
    setBody(value)
    const ta = e.target
    const caret = ta.selectionStart ?? value.length
    const upToCaret = value.slice(0, caret)
    const m = upToCaret.match(/(?:^|\s)@([\w-]*)$/)
    if (m) {
      setMentionQuery(m[1])
      setMentionIndex(0)
      const atPos = caret - 1 - m[1].length
      const coords = getCaretCoordinates(ta, atPos)
      setMentionPos({
        top: coords.top - ta.scrollTop + coords.height,
        left: coords.left - ta.scrollLeft,
      })
    } else {
      setMentionQuery(null)
      setMentionPos(null)
    }
  }

  const mentionMatches = useMemo(() => {
    if (mentionQuery == null) return []
    const q = mentionQuery.toLowerCase()
    return employees
      .filter((e) => {
        const name = getEmployeeName(e)
        if (name && body.includes(`@${name}`)) return false
        return name.toLowerCase().includes(q)
      })
      .slice(0, 20)
  }, [mentionQuery, employees, body])

  function insertMention(name: string) {
    const ta = bodyRef.current
    if (!ta) return
    const caret = ta.selectionStart ?? body.length
    const before = body.slice(0, caret).replace(/(?:^|\s)@([\w-]*)$/, (m) => m.replace(/@[\w-]*$/, `@${name} `))
    const after = body.slice(caret)
    const next = before + after
    setBody(next)
    setMentionQuery(null)
    setMentionPos(null)
    requestAnimationFrame(() => {
      const newCaret = before.length
      ta.focus()
      ta.setSelectionRange(newCaret, newCaret)
    })
  }

  function onBodyKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (mentionQuery == null || mentionMatches.length === 0) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setMentionIndex((i) => (i + 1) % mentionMatches.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setMentionIndex((i) => (i - 1 + mentionMatches.length) % mentionMatches.length)
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault()
      const emp = mentionMatches[mentionIndex]
      if (emp) insertMention(getEmployeeName(emp))
    } else if (e.key === "Escape") {
      e.preventDefault()
      setMentionQuery(null)
      setMentionPos(null)
    }
  }

  useEffect(() => {
    if (mentionQuery == null) return
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node
      if (popupRef.current?.contains(target)) return
      if (bodyRef.current?.contains(target)) return
      setMentionQuery(null)
      setMentionPos(null)
    }
    document.addEventListener("mousedown", onDocMouseDown)
    return () => document.removeEventListener("mousedown", onDocMouseDown)
  }, [mentionQuery])

  useEffect(() => {
    if (mentionQuery == null) return
    const item = popupRef.current?.querySelector<HTMLElement>(`[data-mention-idx="${mentionIndex}"]`)
    item?.scrollIntoView({ block: "nearest" })
  }, [mentionIndex, mentionQuery])

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setAttachments((prev) => [
      ...prev,
      ...files.map((f) => ({ name: f.name, size: f.size })),
    ])
    e.target.value = ""
  }

  function removeAttachment(idx: number) {
    setAttachments((prev) => prev.filter((_, i) => i !== idx))
  }

  const canSubmit = title.trim().length > 0 || body.trim().length > 0

  return (
    <>
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className={cn(
        "p-0 overflow-visible [&>button.absolute]:hidden",
        sidePanelOpen && mode === "Approval" ? "max-w-4xl" : "max-w-2xl",
      )}>
        <VisuallyHidden>
          <DialogTitle>{editPost ? "Edit article" : "New article"}</DialogTitle>
        </VisuallyHidden>
        <div className="flex items-center justify-between border-b px-4 h-12 text-sm">
          <div className="flex items-center gap-1 h-12">
            <button
              type="button"
              onClick={() => setMode("Article")}
              className={cn(
                "h-[30px] flex items-center gap-1.5 px-2 -mb-px",
                mode === "Article"
                  ? "text-blue-600 font-medium border-b-2 border-blue-600"
                  : "text-gray-700 hover:text-gray-900",
              )}
            >
              <BookmarkIcon className="h-4 w-4" /> Article
            </button>
            <button
              type="button"
              onClick={() => setMode("Approval")}
              className={cn(
                "h-[30px] flex items-center gap-1.5 px-2 -mb-px",
                mode === "Approval"
                  ? "text-blue-600 font-medium border-b-2 border-blue-600"
                  : "text-gray-700 hover:text-gray-900",
              )}
            >
              <BadgeCheck className="h-4 w-4" /> Approval
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-gray-500 border rounded px-1.5 py-0.5 bg-gray-50">Esc</span>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className={cn("flex", sidePanelOpen && mode === "Approval" && "divide-x")}>
        <div className={cn("px-6 py-5", sidePanelOpen && mode === "Approval" ? "flex-1 min-w-0" : "w-full")}>
          <div className="flex items-start gap-2">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className={cn(
                "w-full text-2xl font-bold text-gray-900 placeholder:text-gray-300 focus:outline-none mb-3 pb-2 px-2",
                mode === "Article"
                  ? "border-b-2 border-blue-500 bg-[#EEF4FF]"
                  : "border-b border-gray-200",
              )}
            />
            {mode === "Approval" && (
              <button
                type="button"
                onClick={() => setSidePanelOpen((v) => !v)}
                className={cn(
                  "shrink-0 p-1.5 mt-1 rounded",
                  sidePanelOpen ? "text-blue-600 bg-blue-50" : "text-gray-400 hover:text-gray-600",
                )}
                aria-label="Toggle bills panel"
              >
                <PanelRightOpen className="h-4 w-4" />
              </button>
            )}
          </div>

          {mode === "Approval" && (
            <ApprovalFields
              docNo={apDocNo}
              requestor={me?.name ?? "Admin"}
              requestType={apRequestType}
              onRequestTypeChange={setApRequestType}
              requestedDate={apRequestedDate}
              onRequestedDateChange={setApRequestedDate}
              scheduledDate={apScheduledDate}
              onScheduledDateChange={setApScheduledDate}
              approver={apApprover}
              onApproverChange={setApApprover}
              totalKHR={apTotalKHR}
              totalUSD={apTotalUSD}
              description={body}
              onDescriptionChange={setBody}
              lineItems={apLineItems}
              draftPurpose={draftPurpose}
              setDraftPurpose={setDraftPurpose}
              draftContact={draftContact}
              setDraftContact={setDraftContact}
              draftLineDesc={draftLineDesc}
              setDraftLineDesc={setDraftLineDesc}
              draftKHR={draftKHR}
              setDraftKHR={setDraftKHR}
              draftUSD={draftUSD}
              setDraftUSD={setDraftUSD}
              onAddLineItem={addLineItem}
              onRemoveLineItem={removeLineItem}
            />
          )}

          {mode === "Article" && !expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="flex items-center gap-1 text-sm text-gray-700 hover:text-gray-900 mt-2 mb-3"
            >
              More
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          )}

          {mode === "Article" && expanded && (
            <>
              <div className="mb-2 flex items-center gap-3 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={important}
                    onCheckedChange={(v) => {
                      const checked = !!v
                      setImportant(checked)
                      if (checked && !pinUntil) setPinUntil(new Date())
                      if (!checked) setPinUntil(undefined)
                    }}
                  />
                  <span className="font-semibold text-gray-800">Mark as Important</span>
                </label>
                {important && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
                      >
                        Until {pinUntil ? format(pinUntil, "dd-MM-yyyy") : "forever"}
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={pinUntil}
                        onSelect={(d) => setPinUntil(d ?? undefined)}
                        captionLayout="dropdown"
                        startMonth={new Date(2000, 0)}
                        endMonth={new Date(2100, 11)}
                        initialFocus
                      />
                      <div className="border-t px-3 py-2 flex justify-start">
                        <Button variant="outline" size="sm" onClick={() => setPinUntil(undefined)}>
                          Reset
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="ml-auto text-gray-400 hover:text-gray-600"
                  aria-label="Collapse"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="flex items-center gap-1 text-sm text-gray-700 hover:text-gray-900 mb-3"
              >
                Less
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {mode === "Article" && (
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 text-sm text-gray-800 whitespace-pre-wrap break-words leading-[1.5] overflow-hidden"
            >
              <div ref={overlayRef} className="will-change-transform">
                {renderMentions(body, employees)}
                {"​"}
              </div>
            </div>
            <textarea
              ref={bodyRef}
              value={body}
              onChange={onBodyChange}
              onKeyDown={onBodyKeyDown}
              onScroll={(e) => {
                if (overlayRef.current) {
                  overlayRef.current.style.transform = `translateY(${-e.currentTarget.scrollTop}px)`
                }
              }}
              placeholder="Write something... Type @ to mention people"
              rows={6}
              className="relative w-full text-sm text-transparent caret-gray-800 bg-transparent placeholder:text-gray-300 focus:outline-none resize-none leading-[1.5]"
            />
            {mentionQuery != null && mentionMatches.length > 0 && mentionPos && (
              <div
                ref={popupRef}
                role="listbox"
                style={{ top: mentionPos.top + 4, left: mentionPos.left }}
                className="absolute bg-white border rounded-md shadow-lg z-50 min-w-[340px] max-h-[420px] overflow-y-auto py-1"
              >
                {mentionMatches.map((emp, i) => (
                  <button
                    key={emp.id}
                    type="button"
                    role="option"
                    aria-selected={i === mentionIndex}
                    data-mention-idx={i}
                    onMouseEnter={() => setMentionIndex(i)}
                    onClick={() => insertMention(getEmployeeName(emp))}
                    className={cn(
                      "w-full px-3 py-3 text-sm text-left flex items-center gap-3",
                      i === mentionIndex ? "bg-[#EEF4FF]" : "hover:bg-gray-50",
                    )}
                  >
                    <span className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                      <UserIcon className="h-5 w-5 text-gray-400" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-gray-900 truncate">{getEmployeeName(emp)}</span>
                      {emp.email && (
                        <span className="block text-xs text-gray-500 truncate">{emp.email}</span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          )}

          {attachments.length > 0 && (
            <div className="mt-3 space-y-2">
              {attachments.map((att, i) => (
                <div
                  key={`${att.name}-${i}`}
                  className="flex items-center gap-3 px-3 py-2 border rounded-md bg-white"
                >
                  <FileTypeIcon name={att.name} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 truncate">{att.name}</p>
                    <p className="text-xs text-gray-400">{formatFileSize(att.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(i)}
                    className="text-red-500 hover:text-red-700"
                    aria-label="Remove attachment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {sidePanelOpen && mode === "Approval" && (
          <div className="w-[340px] shrink-0 px-4 py-5 bg-white">
            <ApprovalSidePanel onClose={() => setSidePanelOpen(false)} />
          </div>
        )}
        </div>

        <input
          ref={fileRef}
          type="file"
          multiple
          onChange={onPickFiles}
          className="hidden"
        />

        <div className="flex items-center justify-between border-t px-4 py-3 bg-white">
          <div className="flex items-center gap-2">
            {mode === "Article" && (
              <button
                type="button"
                onClick={() => {
                  bodyRef.current?.focus()
                  const ta = bodyRef.current
                  if (!ta) return
                  const caret = ta.selectionStart ?? body.length
                  const next = body.slice(0, caret) + "@" + body.slice(caret)
                  setBody(next)
                  requestAnimationFrame(() => {
                    ta.setSelectionRange(caret + 1, caret + 1)
                    setMentionQuery("")
                    const coords = getCaretCoordinates(ta, caret)
                    setMentionPos({
                      top: coords.top - ta.scrollTop + coords.height,
                      left: coords.left - ta.scrollLeft,
                    })
                  })
                }}
                className="text-blue-500 hover:text-blue-700 p-1"
                title="Mention someone"
              >
                <AtSign className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-blue-500 hover:text-blue-700 p-1"
              title="Attach files"
            >
              <Paperclip className="h-5 w-5" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            {mode === "Article" && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowVisMenu((v) => !v)}
                  className="flex items-center gap-1.5 text-xs px-2 py-1.5 border rounded-md text-gray-700 hover:bg-gray-50"
                >
                  {visibility === "Public" ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {visibility}
                  <ChevronDown className="h-3 w-3" />
                </button>
                {showVisMenu && (
                  <div className="absolute right-0 top-full mt-1 bg-white border rounded-md shadow-lg z-10 min-w-[120px]">
                    {(["Public", "Private"] as PostVisibility[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setVisibility(v)
                          setShowVisMenu(false)
                        }}
                        className={cn(
                          "w-full px-3 py-1.5 text-xs text-left hover:bg-gray-50 flex items-center gap-2",
                          visibility === v && "text-blue-600 font-medium",
                        )}
                      >
                        {v === "Public" ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />} {v}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {mode === "Article" ? (
              <>
                <Button variant="outline" size="sm" disabled={!canSubmit} onClick={() => save("Draft")}>
                  Save Draft
                </Button>
                <Button
                  size="sm"
                  disabled={!canSubmit}
                  onClick={() => save("Article")}
                  className="bg-[#0069B9] hover:bg-[#0057A0]"
                >
                  Post
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" disabled={!title.trim()} onClick={() => saveApproval("Draft")}>
                  Save Draft
                </Button>
                <Button
                  size="sm"
                  disabled={!title.trim()}
                  onClick={() => saveApproval("Pending")}
                  className="bg-[#0069B9] hover:bg-[#0057A0]"
                >
                  Request
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  )
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getCaretCoordinates(
  element: HTMLTextAreaElement,
  position: number,
): { top: number; left: number; height: number } {
  const div = document.createElement("div")
  document.body.appendChild(div)
  const computed = window.getComputedStyle(element)
  const style = div.style
  style.whiteSpace = "pre-wrap"
  style.wordWrap = "break-word"
  style.position = "absolute"
  style.visibility = "hidden"
  const props = [
    "boxSizing",
    "width",
    "height",
    "overflowX",
    "overflowY",
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "borderStyle",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "fontStyle",
    "fontVariant",
    "fontWeight",
    "fontStretch",
    "fontSize",
    "fontSizeAdjust",
    "lineHeight",
    "fontFamily",
    "textAlign",
    "textTransform",
    "textIndent",
    "textDecoration",
    "letterSpacing",
    "wordSpacing",
    "tabSize",
    "MozTabSize",
  ] as const
  for (const p of props) {
    style.setProperty(toKebab(p), computed.getPropertyValue(toKebab(p)))
  }
  div.textContent = element.value.substring(0, position)
  const span = document.createElement("span")
  span.textContent = element.value.substring(position) || "."
  div.appendChild(span)
  const top = span.offsetTop + parseInt(computed.borderTopWidth || "0", 10)
  const left = span.offsetLeft + parseInt(computed.borderLeftWidth || "0", 10)
  const height = parseInt(computed.lineHeight || "16", 10) || 16
  document.body.removeChild(div)
  return { top, left, height }
}

function toKebab(s: string): string {
  return s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
}


interface ApprovalFieldsProps {
  docNo: string
  requestor: string
  requestType: string
  onRequestTypeChange: (v: string) => void
  requestedDate: Date | undefined
  onRequestedDateChange: (d: Date | undefined) => void
  scheduledDate: Date | undefined
  onScheduledDateChange: (d: Date | undefined) => void
  approver: string
  onApproverChange: (v: string) => void
  totalKHR: number
  totalUSD: number
  description: string
  onDescriptionChange: (v: string) => void
  lineItems: ApprovalLineItem[]
  draftPurpose: string
  setDraftPurpose: (v: string) => void
  draftContact: string
  setDraftContact: (v: string) => void
  draftLineDesc: string
  setDraftLineDesc: (v: string) => void
  draftKHR: string
  setDraftKHR: (v: string) => void
  draftUSD: string
  setDraftUSD: (v: string) => void
  onAddLineItem: () => void
  onRemoveLineItem: (id: string) => void
}

function ApprovalFields(p: ApprovalFieldsProps) {
  const REQUEST_TYPES = ["Expense approval", "Bill approval", "Payroll approval"]
  return (
    <div className="space-y-3">
      <ApRow icon="#" label="Document No.">
        <span className="text-sm font-mono text-gray-800">{p.docNo}</span>
      </ApRow>
      <ApRow icon="user" label="Requestor">
        <span className="text-sm text-gray-800">{p.requestor}</span>
      </ApRow>
      <ApRow icon="tag" label="Request Type" required>
        <select
          value={p.requestType}
          onChange={(e) => p.onRequestTypeChange(e.target.value)}
          className="text-sm text-blue-600 bg-transparent border-0 focus:outline-none cursor-pointer"
        >
          {REQUEST_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </ApRow>
      <ApRow icon="cal" label="Requested Date" required>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="text-sm text-blue-600 inline-flex items-center gap-1 hover:underline">
              {p.requestedDate ? format(p.requestedDate, "dd MMM yyyy") : "Pick a date"}
              <ChevronDown className="h-3 w-3" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={p.requestedDate} onSelect={p.onRequestedDateChange} captionLayout="dropdown" startMonth={new Date(2000, 0)} endMonth={new Date(2100, 11)} initialFocus />
          </PopoverContent>
        </Popover>
      </ApRow>
      <ApRow icon="cal" label="Scheduled Date" required>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="text-sm text-blue-600 inline-flex items-center gap-1 hover:underline">
              {p.scheduledDate ? format(p.scheduledDate, "dd MMM yyyy") : "Pick a date"}
              <ChevronDown className="h-3 w-3" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={p.scheduledDate} onSelect={p.onScheduledDateChange} captionLayout="dropdown" startMonth={new Date(2000, 0)} endMonth={new Date(2100, 11)} initialFocus />
          </PopoverContent>
        </Popover>
      </ApRow>
      <ApRow icon="coin" label="Total Amount" required>
        <span className="inline-flex items-center gap-2">
          <span className="rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs font-medium text-gray-800">
            KHR {p.totalKHR.toLocaleString()}
          </span>
          <span className="rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs font-medium text-gray-800">
            USD {p.totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </span>
      </ApRow>
      <ApRow icon="user" label="Approver" required>
        <input
          type="text"
          value={p.approver}
          onChange={(e) => p.onApproverChange(e.target.value)}
          placeholder="Enter name"
          className="text-sm w-full border-0 focus:outline-none placeholder:text-gray-300"
        />
      </ApRow>

      <textarea
        value={p.description}
        onChange={(e) => p.onDescriptionChange(e.target.value)}
        placeholder="Enter content or description"
        rows={2}
        className="w-full text-sm text-gray-800 placeholder:text-gray-300 focus:outline-none resize-none border-t pt-3 mt-3"
      />

      {p.lineItems.length > 0 && (
        <div className="space-y-2">
          {p.lineItems.map((li) => (
            <div key={li.id} className="rounded-md border bg-gray-50 p-3 text-xs flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800">{li.purposeAccount || "(no purpose)"}</p>
                {li.contact && <p className="text-gray-700">{li.contact}</p>}
                {li.description && <p className="text-gray-500 mt-0.5">{li.description}</p>}
              </div>
              <div className="text-right shrink-0">
                {li.amountUSD > 0 && <p>${li.amountUSD.toFixed(2)}</p>}
                {li.amountKHR > 0 && <p>R{li.amountKHR.toLocaleString()}</p>}
              </div>
              <button type="button" onClick={() => p.onRemoveLineItem(li.id)} className="text-red-500 hover:text-red-700">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-md border bg-white p-3 space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={p.draftPurpose}
            onChange={(e) => p.setDraftPurpose(e.target.value)}
            placeholder="Select Purpose/Account"
            className="flex-1 text-sm text-blue-600 placeholder:text-blue-600 border-0 focus:outline-none"
          />
          <button
            type="button"
            onClick={p.onAddLineItem}
            className="text-sm text-gray-700 hover:text-gray-900 px-2"
          >
            Save
          </button>
        </div>
        <input
          type="text"
          value={p.draftContact}
          onChange={(e) => p.setDraftContact(e.target.value)}
          placeholder="Select Contact"
          className="w-full text-sm text-blue-600 placeholder:text-blue-600 border-0 focus:outline-none"
        />
        <textarea
          value={p.draftLineDesc}
          onChange={(e) => p.setDraftLineDesc(e.target.value.slice(0, 200))}
          placeholder="Description (Max 200 characters)"
          rows={2}
          className="w-full text-sm text-gray-800 placeholder:text-gray-300 focus:outline-none resize-none"
        />
        <p className="text-[11px] text-gray-400 text-right">{p.draftLineDesc.length} / 200</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 border-t pt-2 px-1 text-sm">
            <span className="text-gray-500">KHR</span>
            <input
              type="number"
              value={p.draftKHR}
              onChange={(e) => p.setDraftKHR(e.target.value)}
              placeholder="0"
              className="flex-1 text-right border-0 focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2 border-t pt-2 px-1 text-sm">
            <span className="text-gray-500">USD</span>
            <input
              type="number"
              value={p.draftUSD}
              onChange={(e) => p.setDraftUSD(e.target.value)}
              placeholder="0"
              className="flex-1 text-right border-0 focus:outline-none"
            />
          </label>
        </div>
      </div>
    </div>
  )
}

function ApRow({ icon, label, required, children }: { icon: "#" | "user" | "tag" | "cal" | "coin"; label: string; required?: boolean; children: React.ReactNode }) {
  const iconEl =
    icon === "#" ? <Hash className="h-3.5 w-3.5" /> :
    icon === "user" ? <UserIcon className="h-3.5 w-3.5" /> :
    icon === "tag" ? <Tag className="h-3.5 w-3.5" /> :
    icon === "cal" ? <CalendarIcon className="h-3.5 w-3.5" /> :
    <Coins className="h-3.5 w-3.5" />
  return (
    <div className="flex items-center gap-3">
      <span className="flex items-center gap-1.5 w-40 shrink-0 text-xs text-gray-400">
        {iconEl}
        {label}
        {required && <span className="text-red-500">*</span>}
      </span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}

type DateFilterPreset = "30d" | "90d" | "180d" | "manual"
const DATE_FILTER_LABELS: Record<DateFilterPreset, string> = {
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
  "180d": "Last 180 Days",
  "manual": "Enter Manually",
}

function ApprovalSidePanel({ onClose }: { onClose: () => void }) {
  const [preset, setPreset] = useState<DateFilterPreset>("30d")
  const [presetMenuOpen, setPresetMenuOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [expensesExpanded, setExpensesExpanded] = useState(false)

  return (
    <div className="space-y-3 text-sm">
      <button
        type="button"
        onClick={onClose}
        className="text-blue-600 hover:text-blue-700 p-1.5 rounded bg-blue-50"
        aria-label="Close panel"
      >
        <PanelRightOpen className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setPresetMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs px-2 py-1.5 border rounded text-gray-700 hover:bg-gray-50"
          >
            {DATE_FILTER_LABELS[preset]}
            <ChevronDown className="h-3 w-3" />
          </button>
          {presetMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setPresetMenuOpen(false)} />
              <div className="absolute left-0 top-full mt-1 bg-white border rounded shadow-lg z-20 min-w-[140px] py-1">
                {(Object.keys(DATE_FILTER_LABELS) as DateFilterPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPreset(p)
                      setPresetMenuOpen(false)
                    }}
                    className={cn(
                      "w-full px-3 py-1.5 text-xs text-left hover:bg-gray-50",
                      preset === p && "text-blue-600 font-medium",
                    )}
                  >
                    {DATE_FILTER_LABELS[p]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-xs px-2 py-1.5 border rounded text-gray-700 hover:bg-gray-50"
        >
          <FilterIcon className="h-3 w-3" /> Filter
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          className="pl-7 pr-2 h-8 text-xs rounded border border-gray-200 bg-white w-full focus:outline-none focus:border-blue-400"
        />
      </div>

      <div>
        <div className="flex items-center justify-between py-2">
          <button
            type="button"
            onClick={() => setExpensesExpanded((v) => !v)}
            className="flex items-center gap-2 text-sm font-medium text-gray-800"
          >
            <Checkbox checked={false} />
            <span>Expenses</span>
            <ChevronRight className={cn("h-3.5 w-3.5 text-gray-400 transition-transform", expensesExpanded && "rotate-90")} />
          </button>
          <Button size="sm" variant="outline" disabled className="h-[30px] text-xs">
            Add
          </Button>
        </div>
        {expensesExpanded && (
          <p className="text-xs text-gray-400 italic px-6 py-3">No transactions to show.</p>
        )}
      </div>
    </div>
  )
}

function FileTypeIcon({ name }: { name: string }) {
  const ext = name.toLowerCase().split(".").pop() ?? ""
  if (["xlsx", "xls", "csv"].includes(ext)) {
    return <FileSpreadsheet className="h-7 w-7 text-green-600 shrink-0" />
  }
  if (ext === "pdf") {
    return <FileText className="h-7 w-7 text-red-500 shrink-0" />
  }
  if (["doc", "docx"].includes(ext)) {
    return <FileText className="h-7 w-7 text-blue-600 shrink-0" />
  }
  if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) {
    return <ImageIcon className="h-7 w-7 text-purple-500 shrink-0" />
  }
  return <FileIcon className="h-7 w-7 text-gray-400 shrink-0" />
}
