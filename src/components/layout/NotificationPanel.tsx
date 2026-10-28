"use client"

import { useRouter } from "next/navigation"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Bell, FileText, DollarSign, CheckCircle, AlertTriangle, Settings } from "lucide-react"
import { useNotificationStore } from "@/stores/notificationStore"
import type { NotificationType } from "@/lib/mockData/notifications.mock"
import { cn } from "@/lib/utils"
import { useMemo, useState } from "react"
import { useTranslation } from "@/hooks/useTranslation"

function formatRelativeTime(timestamp: string): string {
  const now = new Date("2026-04-10T12:00:00Z")
  const date = new Date(timestamp)
  const diffMs = now.getTime() - date.getTime()
  const diffMinutes = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMinutes < 1) return "Just now"
  if (diffMinutes < 60) return `${diffMinutes} min ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? "s" : ""} ago`
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

const typeConfig: Record<
  NotificationType,
  { bg: string; icon: React.ComponentType<{ className?: string }>; labelKey: string }
> = {
  invoice: { bg: "bg-blue-100 text-blue-600", icon: FileText, labelKey: "notifications.tabs.invoice" },
  payment: { bg: "bg-green-100 text-green-600", icon: DollarSign, labelKey: "notifications.tabs.payment" },
  approval: { bg: "bg-orange-100 text-orange-600", icon: CheckCircle, labelKey: "notifications.tabs.approval" },
  overdue: { bg: "bg-red-100 text-red-600", icon: AlertTriangle, labelKey: "notifications.tabs.overdue" },
  system: { bg: "bg-gray-100 text-gray-600", icon: Settings, labelKey: "notifications.tabs.system" },
}

type FilterTab = "all" | "unread" | NotificationType

export function NotificationPanel() {
  const router = useRouter()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<FilterTab>("all")
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotificationStore()

  const filterTabs: { value: FilterTab; labelKey: string }[] = [
    { value: "all", labelKey: "notifications.tabs.all" },
    { value: "unread", labelKey: "notifications.tabs.unread" },
    { value: "invoice", labelKey: "notifications.tabs.invoice" },
    { value: "payment", labelKey: "notifications.tabs.payment" },
    { value: "approval", labelKey: "notifications.tabs.approval" },
    { value: "overdue", labelKey: "notifications.tabs.overdue" },
    { value: "system", labelKey: "notifications.tabs.system" },
  ]

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (activeTab === "all") return true
      if (activeTab === "unread") return !n.isRead
      return n.type === activeTab
    })
  }, [notifications, activeTab])

  function handleItemClick(id: string, link: string | null) {
    markAsRead(id)
    if (link) {
      router.push(link)
    }
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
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
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        avoidCollisions
        className="w-[420px] p-0 shadow-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="text-sm font-semibold text-gray-900">{t("notifications.title")}</h3>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-xs text-[#0069B9] hover:text-[#0057A0] font-medium transition-colors"
            >
              {t("notifications.markAllAsRead")}
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-0.5 px-3 py-2 border-b overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap",
                activeTab === tab.value
                  ? "bg-[#0069B9] text-white font-medium"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              )}
            >
              {t(tab.labelKey as Parameters<typeof t>[0])}
              {tab.value === "unread" && unreadCount > 0 && (
                <span className="ml-1 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-[#CB0D0D] text-white text-[10px] font-semibold px-1">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="max-h-[460px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-gray-400">
              <Bell className="h-10 w-10 mb-2 stroke-1" />
              <p className="text-sm font-medium text-gray-500">{t("notifications.noNotifications")}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {activeTab === "unread"
                  ? t("notifications.allCaughtUp")
                  : t("notifications.noNotifications")}
              </p>
            </div>
          ) : (
            filtered.map((n) => {
              const config = typeConfig[n.type]
              const Icon = config.icon
              return (
                <button
                  key={n.id}
                  onClick={() => handleItemClick(n.id, n.link)}
                  className={cn(
                    "w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 border-b border-gray-100 last:border-0",
                    !n.isRead && "bg-blue-50/40"
                  )}
                >
                  {/* Icon */}
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full mt-0.5",
                      config.bg
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={cn(
                          "text-sm leading-tight",
                          !n.isRead
                            ? "font-semibold text-gray-900"
                            : "font-medium text-gray-700"
                        )}
                      >
                        {n.title}
                      </p>
                      <span
                        className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0",
                          config.bg
                        )}
                      >
                        {t(config.labelKey as Parameters<typeof t>[0])}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {n.description}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">
                      {formatRelativeTime(n.timestamp)}
                    </p>
                  </div>

                  {/* Unread dot */}
                  {!n.isRead && (
                    <div className="shrink-0 mt-2">
                      <div className="h-2 w-2 rounded-full bg-[#0069B9]" />
                    </div>
                  )}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
