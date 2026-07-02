"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Globe, Power, Settings, Check, Lock, UserCog, Pencil } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { detectMenuFromPath } from "@/stores/navStore"
import { useAuthStore } from "@/stores/authStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { topNavItems } from "@/config/navigation"
import { cn } from "@/lib/utils"
import { NotificationPanel } from "@/components/layout/NotificationPanel"
import { ChangePasswordDialog } from "@/components/layout/ChangePasswordDialog"
import { DEMO_LOGINS } from "@/constants/demoLogins"
import { useTranslation } from "@/hooks/useTranslation"
import { useLanguageStore, type Locale } from "@/stores/languageStore"

const LANGUAGES: { code: Locale; label: string }[] = [
  { code: "en", label: "English" },
  { code: "km", label: "ខ្មែរ" },
  { code: "ko", label: "한국어" },
]

export function TopNav() {
  const router = useRouter()
  const pathname = usePathname()
  const activeMenu = detectMenuFromPath(pathname)
  const { t, locale } = useTranslation()
  const setLocale = useLanguageStore((s) => s.setLocale)
  const currentUser = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setAvatarUrl(reader.result as string)
      toast.success("Profile picture updated.")
    }
    reader.readAsDataURL(file)
    // allow re-selecting the same file later
    e.target.value = ""
  }

  // Opening a Dialog from a DropdownMenuItem makes Radix leave `pointer-events: none`
  // stuck on <body> after the dialog closes (both layers lock it, and the dialog's
  // restore captures the dropdown's locked value). Clear it once the dialog is closed.
  useEffect(() => {
    if (changePasswordOpen) return
    const id = window.setTimeout(() => {
      if (document.body.style.pointerEvents === "none") {
        document.body.style.pointerEvents = ""
      }
    }, 0)
    return () => window.clearTimeout(id)
  }, [changePasswordOpen])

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
        companyName: "WeBOOKS Co., Ltd.",
      })
    }
    if (useAuthStore.persist.hasHydrated()) {
      seedIfFirstRun()
      return
    }
    return useAuthStore.persist.onFinishHydration(seedIfFirstRun)
  }, [])

  const switchRole = (role: "Administrator" | "User" | "Employee") => {
    const demo = DEMO_LOGINS.find((d) => d.role === role)
    if (!demo) return
    setUser({
      id: demo.id,
      name: demo.name,
      email: demo.email,
      role: demo.role,
      companyId: "wabooks",
      companyName: "WeBOOKS Co., Ltd.",
    })
  }

  const initials = currentUser
    ? `${currentUser.name.split(" ")[0]?.[0] ?? ""}${currentUser.name.split(" ")[1]?.[0] ?? ""}`.toUpperCase() || "?"
    : "AD"
  const displayName = currentUser?.name ?? "Admin"

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-stretch h-12 bg-[#0069B9] text-white">

      {/* Logo block — 220px, matches sidebar width */}
      <div
        className="flex items-center justify-center w-[220px] shrink-0 cursor-pointer select-none"
        onClick={() => router.push("/")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/webooks-logo.svg" alt="WeBOOKS" className="h-[18px] w-auto" />
      </div>

      {/* Primary nav tabs — flex-1 so they fill the middle */}
      <nav className="flex items-stretch flex-1 min-w-0">
        {topNavItems.map((item) => {
          const isActive = activeMenu === item.menu
          const label = item.labelKey ? t(item.labelKey as Parameters<typeof t>[0]) : item.label
          const Icon = item.icon
          return (
            <button
              key={item.menu}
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
          )
        })}
      </nav>

      {/* Right action cluster */}
      <div className="flex items-center shrink-0 px-2 gap-0.5">

        {/* Notifications */}
        <NotificationPanel />

        {/* Language selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-[30px] w-9 text-white hover:bg-white/10 hover:text-white [&_svg]:size-[22px]"
              title="Change language"
            >
              <Globe className="h-[22px] w-[22px] text-white" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {LANGUAGES.map((lang) => (
              <DropdownMenuItem
                key={lang.code}
                onClick={() => setLocale(lang.code)}
                className="flex items-center justify-between"
              >
                <span>{lang.label}</span>
                {locale === lang.code && <Check className="h-3.5 w-3.5 text-[#0069B9]" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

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
                {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
                <AvatarFallback
                  className="text-xs font-bold"
                  style={{ background: "#FFC9C9", color: "#B8336A", fontFamily: "Inter, sans-serif" }}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 p-0 overflow-hidden">
            {/* Profile header */}
            <div className="flex flex-col items-center px-6 pt-6 pb-5">
              <div className="relative">
                <Avatar className="h-20 w-20 shadow-lg ring-2 ring-white">
                  {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
                  <AvatarFallback
                    className="text-3xl font-bold"
                    style={{ background: "#FFC9C9", color: "#B8336A", fontFamily: "Inter, sans-serif" }}
                  >
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-600 shadow-md ring-1 ring-gray-200 hover:text-gray-900"
                  title="Change profile picture"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarFile}
                />
              </div>
              <p className="mt-3 text-lg font-semibold text-gray-900">{displayName}</p>
              {currentUser?.email && (
                <p className="text-sm text-gray-400">{currentUser.email}</p>
              )}
            </div>

            <DropdownMenuSeparator className="my-0" />
            <DropdownMenuItem
              onClick={() => router.push("/settings/company")}
              className="gap-3 px-6 py-3.5 text-[15px]"
            >
              <Settings className="h-5 w-5 text-gray-500" />
              {t("nav.settings")}
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-0" />
            <DropdownMenuItem
              onClick={() => setChangePasswordOpen(true)}
              className="gap-3 px-6 py-3.5 text-[15px]"
            >
              <Lock className="h-5 w-5 text-gray-500" />
              Change Password
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-0" />
            <DropdownMenuLabel className="px-6 pt-3 pb-1 text-xs font-normal text-gray-400">
              Switch User Role
            </DropdownMenuLabel>
            {DEMO_LOGINS.map((d) => {
              const isCurrent = currentUser?.role === d.role
              return (
                <DropdownMenuItem
                  key={d.role}
                  disabled={!d.available}
                  onSelect={(e) => {
                    if (!d.available) {
                      e.preventDefault()
                      return
                    }
                    switchRole(d.role)
                  }}
                  className="gap-3 px-6 py-2 text-[15px]"
                >
                  <UserCog className="h-5 w-5 shrink-0 text-gray-500" />
                  <span className="flex-1 truncate">{d.label}</span>
                  {isCurrent && <Check className="h-4 w-4 text-[#0069B9]" />}
                  {!d.available && (
                    <span className="text-[10px] text-gray-400">Soon</span>
                  )}
                </DropdownMenuItem>
              )
            })}

            <DropdownMenuSeparator className="my-0" />
            <DropdownMenuItem
              className="gap-3 px-6 py-3.5 text-[15px] font-medium text-red-600 focus:text-red-600"
              onClick={() => logout()}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white">
                <Power className="h-3 w-3" />
              </span>
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ChangePasswordDialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </header>
  )
}
