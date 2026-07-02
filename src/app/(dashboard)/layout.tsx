"use client"

import { Suspense, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { TopNav } from "@/components/layout/TopNav"
import { AppSidebar } from "@/components/layout/Sidebar"
import { LanguageHydration } from "@/providers/language-provider"
import { useAuthStore } from "@/stores/authStore"
import { useMenuEntitlementStore } from "@/stores/menuEntitlementStore"
import { useSidebarStore } from "@/stores/sidebarStore"
import { sidebarMenus } from "@/config/navigation"

// Flat map of href → menuKey built once from navigation config
const hrefToMenuKey = new Map<string, string>()
for (const groups of Object.values(sidebarMenus)) {
  for (const group of groups) {
    for (const item of group.items) {
      if (item.href && item.menuKey) hrefToMenuKey.set(item.href, item.menuKey)
      for (const child of item.children ?? []) {
        if (child.href && child.menuKey) hrefToMenuKey.set(child.href, child.menuKey)
      }
    }
  }
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const hasHydrated = useAuthStore((s) => s._hasHydrated)
  const currentUserId = useAuthStore((s) => s.user?.id)
  const permissionsByUser = useMenuEntitlementStore((s) => s.permissionsByUser)
  const isCollapsed = useSidebarStore((s) => s.isCollapsed)

  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.replace("/login")
    }
  }, [hasHydrated, isAuthenticated, router])

  // URL-level menu entitlement guard (BUG-019)
  useEffect(() => {
    if (!hasHydrated || !isAuthenticated || !currentUserId) return
    const userPerms = permissionsByUser[currentUserId]
    if (!userPerms) return // no restrictions configured — allow all
    const menuKey = hrefToMenuKey.get(pathname)
    if (menuKey && userPerms[menuKey] === false) {
      router.replace("/sales/invoice")
    }
  }, [hasHydrated, isAuthenticated, pathname, permissionsByUser, currentUserId, router])

  // Wait for Zustand persist to rehydrate before rendering or redirecting
  if (!hasHydrated) return null

  if (!isAuthenticated) return null

  return (
    <LanguageHydration>
      <div className="min-h-screen bg-white print:min-h-0">
        {/* Print isolation (spec §4.8): hide all app chrome (TopNav + Sidebar) in print mode.
            Each page's print-only voucher template renders inside its own `print:block` block. */}
        <div className="print:hidden">
          <Suspense>
            <TopNav />
          </Suspense>
        </div>
        <div className="flex pt-12 print:pt-0 print:block">
          <div className="print:hidden">
            <Suspense>
              <AppSidebar />
            </Suspense>
          </div>
          <main className={`flex-1 min-w-0 p-6 h-[calc(100vh-48px)] overflow-auto transition-[margin-left] duration-200 print:!p-0 print:!ml-0 print:h-auto print:overflow-visible ${isCollapsed ? "ml-14" : "ml-[220px]"}`}>
            {children}
          </main>
        </div>
      </div>
    </LanguageHydration>
  )
}
