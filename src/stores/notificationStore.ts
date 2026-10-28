import { create } from "zustand"
import { persist } from "zustand/middleware"
import {
  mockNotifications,
  type Notification,
} from "@/lib/mockData/notifications.mock"

export const INITIAL_MOBILE_PREFS: Record<string, boolean> = {
  inv_new: true, inv_payment: true, inv_overdue: true,
  bill_new: true, bill_due: true, bill_overdue: false,
  appr_new: true, appr_approved: true, appr_rejected: true,
  cash_large: false, cash_low: false,
  pay_processed: true, pay_slip: true,
}

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  mobilePrefs: Record<string, boolean>
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  addNotification: (notification: Notification) => void
  saveMobilePrefs: (prefs: Record<string, boolean>) => void
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: mockNotifications,
      unreadCount: mockNotifications.filter((n) => !n.isRead).length,
      mobilePrefs: INITIAL_MOBILE_PREFS,
      saveMobilePrefs: (prefs) => set({ mobilePrefs: prefs }),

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
    { name: "wabooks_notification_store", version: 1 }
  )
)
