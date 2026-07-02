import { create } from "zustand"
import { persist } from "zustand/middleware"
import {
  mockNotifications,
  type Notification,
} from "@/lib/mockData/notifications.mock"

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  addNotification: (notification: Notification) => void
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: mockNotifications,
      unreadCount: mockNotifications.filter((n) => !n.isRead).length,

      markAsRead: (id) =>
        set((state) => {
          const notifications = state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          )
          return {
            notifications,
            unreadCount: notifications.filter((n) => !n.isRead).length,
          }
        }),

      markAllAsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
          unreadCount: 0,
        })),

      addNotification: (notification) =>
        set((state) => {
          const notifications = [notification, ...state.notifications]
          return {
            notifications,
            unreadCount: notifications.filter((n) => !n.isRead).length,
          }
        }),
    }),
    {
      name: "wabooks_notification_store",
      version: 6,
      // v2 realigned the taxonomy to the in-scope business domains; v3 dropped
      // the Banking events; v4 deep-linked each item to a real record; v5 made
      // the bill items status-consistent; v6 removed the mobile-notification
      // preferences (the Mobile Notification settings screen was deleted — it is
      // out of scope per CLAUDE.md §3). Re-seed the feed from the current mock.
      migrate: () => ({
        notifications: mockNotifications,
        unreadCount: mockNotifications.filter((n) => !n.isRead).length,
      }) as NotificationState,
    }
  )
)
