import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SidebarState {
  isCollapsed: boolean
  activeSection: string | null
  toggleCollapsed: () => void
  setActiveSection: (section: string | null) => void
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      isCollapsed: false,
      activeSection: null,
      toggleCollapsed: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
      setActiveSection: (activeSection) => set({ activeSection }),
    }),
    { name: 'wabooks_sidebar_store', version: 1 }
  )
)
