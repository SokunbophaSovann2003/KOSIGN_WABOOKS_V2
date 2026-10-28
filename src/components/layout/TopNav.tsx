"use client"

import { useEffect, useMemo } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Globe, LogOut, User, Settings, Check, FileDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { detectMenuFromPath } from "@/stores/navStore"
import { useAuthStore } from "@/stores/authStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { topNavItems } from "@/config/navigation"
import { cn } from "@/lib/utils"
import { NotificationPanel } from "@/components/layout/NotificationPanel"
import { useTranslation } from "@/hooks/useTranslation"
import { useLanguageStore } from "@/stores/languageStore"

export function TopNav() {
  const router = useRouter()
  const pathname = usePathname()
  const activeMenu = detectMenuFromPath(pathname)
  const { t, locale } = useTranslation()
  const toggleLocale = useLanguageStore((s) => s.toggleLocale)
  const currentUser = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)
  const employees = useEmployeesStore((s) => s.employees)
  const subscribedUsers = useMemo(
    () => employees.filter((e) => e.subscribed && e.status === "Active"),
    [employees]
  )

  useEffect(() => {
    const seedIfFirstRun = () => {
      if (typeof window === "undefined") return
      if (localStorage.getItem("wabooks_auth_store")) return
      const firstEmp = useEmployeesStore.getState().employees.find(
        (e) => e.subscribed && e.status === "Active"
      )
      if (!firstEmp) return
      useAuthStore.getState().setUser({
        id: firstEmp.id,
        name: `${firstEmp.nameEn.given} ${firstEmp.nameEn.family}`,
        email: firstEmp.email,
        role: "User",
        companyId: "wabooks",
        companyName: "WABOOKS Co., Ltd.",
      })
    }
    if (useAuthStore.persist.hasHydrated()) {
      seedIfFirstRun()
      return
    }
    return useAuthStore.persist.onFinishHydration(seedIfFirstRun)
  }, [])

  const switchToUser = (id: string) => {
    const emp = employees.find((e) => e.id === id)
    if (!emp) return
    setUser({
      id: emp.id,
      name: `${emp.nameEn.given} ${emp.nameEn.family}`,
      email: emp.email,
      role: "User",
      companyId: "wabooks",
      companyName: "WABOOKS Co., Ltd.",
    })
  }

  const initials = currentUser
    ? `${currentUser.name.split(" ")[0]?.[0] ?? ""}${currentUser.name.split(" ")[1]?.[0] ?? ""}`.toUpperCase() || "?"
    : "AD"
  const displayName = currentUser?.name ?? "Admin"

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-stretch h-12 bg-[#0069B9] text-white">

      {/* Logo */}
      <div
        className="flex items-center justify-center w-[220px] shrink-0 cursor-pointer select-none"
        onClick={() => router.push("/")}
      >
        <span className="font-black text-[22px] tracking-tight leading-none text-white">
          <span style={{ fontStyle: "italic", letterSpacing: "-0.04em" }}>WA</span>
          <span style={{ fontWeight: 700, letterSpacing: "-0.01em" }}>BOOKS</span>
        </span>
      </div>


      {/* Main Nav Items */}
      <nav className="flex items-stretch flex-1 min-w-0">
        {topNavItems.map((item, idx) => {
          const isActive = activeMenu === item.menu
          const label = item.labelKey ? t(item.labelKey as Parameters<typeof t>[0]) : item.label
          const Icon = item.icon
          return (
            <div key={item.menu} className="flex items-stretch">
              <button
                onClick={() => router.push(item.defaultHref)}
                className={cn(
                  "flex items-center gap-1.5 px-4 text-[15px] font-bold transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-white !text-[#0169B9]"
                    : "!text-white hover:bg-white/10"
                )}
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                {Icon && (
                  <Icon
                    className={cn("h-[22px] w-[22px] shrink-0", isActive ? "text-[#0169B9]" : "text-white")}
                  />
                )}
                {label}
              </button>
            </div>
          )
        })}
      </nav>

      {/* Right side */}
      <div className="flex items-center shrink-0 px-2 gap-0.5">

        {/* Manual link — V1 has icon + label */}
        <Button
          variant="ghost"
          className="h-[30px] px-2 gap-1 text-white hover:bg-white/10 hover:text-white"
          title="Manual"
        >
          <FileDown className="h-[22px] w-[22px] text-white" />
          <span className="text-[13px] font-medium text-white" style={{ fontFamily: "Inter, sans-serif" }}>Manual</span>
        </Button>

        {/* Notifications */}
        <NotificationPanel />

        {/* Language */}
        <Button
          variant="ghost"
          size="icon"
          className="h-[30px] w-9 text-white hover:bg-white/10 hover:text-white [&_svg]:size-[22px]"
          onClick={toggleLocale}
          title={locale === "en" ? "Switch to Khmer" : "Switch to English"}
        >
          <Globe className="h-[22px] w-[22px] text-white" />
        </Button>

        {/* Divider */}
        <div className="w-px h-6 bg-[#E0E0E0]/60 mx-2" />

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="text-white hover:bg-white/10 hover:text-white gap-2 px-2 h-[30px]"
            >
              <span
                className="text-white font-bold hidden md:inline-block"
                style={{ fontSize: 13, lineHeight: "16px", fontFamily: "Inter, sans-serif" }}
              >
                {displayName}
              </span>
              <Avatar className="h-7 w-7">
                <AvatarFallback
                  className="text-xs font-bold"
                  style={{ background: "#FFC9C9", color: "#B8336A", fontFamily: "Inter, sans-serif" }}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuItem>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings/company")}>
              <Settings className="mr-2 h-4 w-4" />
              {t("nav.settings")}
            </DropdownMenuItem>
            {subscribedUsers.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs text-gray-500">
                  Switch user
                </DropdownMenuLabel>
                {subscribedUsers.map((u) => {
                  const isCurrent = currentUser?.id === u.id
                  return (
                    <DropdownMenuItem
                      key={u.id}
                      onClick={() => switchToUser(u.id)}
                      className="gap-2"
                    >
                      <Avatar className="h-6 w-6 shrink-0">
                        <AvatarFallback
                          className="text-[10px] font-bold border border-white"
                          style={{ background: "#D9D9D9", color: "#E97777" }}
                        >
                          {(u.nameEn.given[0] ?? "") + (u.nameEn.family[0] ?? "")}
                        </AvatarFallback>
                      </Avatar>
                      <span className="flex-1 truncate text-sm">
                        {u.nameEn.given} {u.nameEn.family}
                      </span>
                      {isCurrent && <Check className="h-3.5 w-3.5 text-[#0069B9]" />}
                    </DropdownMenuItem>
                  )
                })}
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600" onClick={() => logout()}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
