"use client"

import { useRouter } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { Button } from "@/components/ui/button"
import { Bell, Search, X, FileText, Receipt, CheckCircle, Wallet } from "lucide-react"
import { useNotificationStore } from "@/stores/notificationStore"
import type { NotificationType } from "@/lib/mockData/notifications.mock"
import { cn } from "@/lib/utils"
import { useMemo, useState } from "react"
import { useTranslation } from "@/hooks/useTranslation"

function formatDateTime(timestamp: string): { date: string; time: string } {
  const d = new Date(timestamp)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  const hh = String(d.getHours()).padStart(2, "0")
  const min = String(d.getMinutes()).padStart(2, "0")
  return { date: `${yyyy}/${mm}/${dd}`, time: `${hh}:${min}` }
}

// One entry per in-scope business domain (Invoice / Bill / Approval / Payroll).
// Icons differ per domain, but the avatar tone stays neutral gray — color is
// reserved for signalling unread state (blue title + light-blue row).
const typeConfig: Record<
  NotificationType,
  { icon: React.ComponentType<{ className?: string }> }
> = {
  invoice: { icon: FileText },
  bill: { icon: Receipt },
  approval: { icon: CheckCircle },
  payroll: { icon: Wallet },
}

type FilterTab = "unread" | "all"

export function NotificationPanel() {
  const router = useRouter()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<FilterTab>("unread")
  const [query, setQuery] = useState("")
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotificationStore()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notifications.filter((n) => {
      if (activeTab === "unread" && n.isRead) return false
      if (!q) return true
      return (
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q)
      )
    })
  }, [notifications, activeTab, query])

  // Clicking a notification goes straight to the related record (its detail
  // opens via the ?view=<docNo> deep link the target page reads).
  function handleItemClick(id: string, link: string | null) {
    markAsRead(id)
    if (link) router.push(link)
    setOpen(false)
  }

  const tabs: { value: FilterTab; label: string }[] = [
    { value: "unread", label: t("notifications.tabs.unread") },
    { value: "all", label: t("notifications.tabs.all") },
  ]

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-[30px] w-9 text-white hover:bg-white/10 hover:text-white relative [&_svg]:size-[22px]"
        >
          <Bell className="h-[22px] w-[22px] text-white" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#CB0D0D] text-[10px] font-semibold text-white px-0.5">
              {unreadCount}
            </span>
          )}
        </Button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-white shadow-2xl sm:max-w-[400px]",
            "transition ease-in-out data-[state=open]:duration-500 data-[state=closed]:duration-300",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <Dialog.Title className="text-xl font-bold text-gray-900">
              {t("notifications.title")}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                className="rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          {/* Tabs + Read All */}
          <div className="flex items-center justify-between border-b border-gray-200 px-5">
            <div className="flex items-center gap-6">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={cn(
                    "relative -mb-px border-b-2 pb-2.5 pt-1 text-sm transition-colors",
                    activeTab === tab.value
                      ? "border-[#0069B9] font-semibold text-[#0069B9]"
                      : "border-transparent font-medium text-gray-500 hover:text-gray-700"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="mb-1.5 rounded-md bg-[#0069B9] px-3 py-1.5 text-xs font-semibold !text-white transition-colors hover:bg-[#0057A0]"
              >
                {t("notifications.readAll")}
              </button>
            )}
          </div>

          {/* Search */}
          <div className="px-5 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("notifications.search")}
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-[#0069B9] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0069B9]"
              />
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <Bell className="mb-2 h-10 w-10 stroke-1" />
                <p className="text-sm font-medium text-gray-500">
                  {t("notifications.noNotifications")}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {activeTab === "unread"
                    ? t("notifications.allCaughtUp")
                    : t("notifications.noNotifications")}
                </p>
              </div>
            ) : (
              filtered.map((n) => {
                const config = typeConfig[n.type]
                const Icon = config.icon
                const { date, time } = formatDateTime(n.timestamp)
                return (
                  <button
                    key={n.id}
                    onClick={() => handleItemClick(n.id, n.link)}
                    className={cn(
                      "flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors",
                      n.isRead ? "hover:bg-gray-50" : "bg-[#EAF3FB] hover:bg-[#DEEDF9]"
                    )}
                  >
                    {/* Avatar — neutral; unread gets a subtle accent */}
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                        n.isRead
                          ? "bg-gray-100 text-gray-500"
                          : "bg-[#E1EDF8] text-[#0069B9]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            "truncate text-sm leading-tight",
                            n.isRead
                              ? "font-medium text-gray-700"
                              : "font-semibold text-[#0069B9]"
                          )}
                        >
                          {n.title}
                        </p>
                        <div className="shrink-0 text-right text-[11px] leading-tight text-gray-400">
                          <div>{date}</div>
                          <div>{time}</div>
                        </div>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">
                        {n.description}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
