"use client"

import { useMemo, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ChevronRight, ChevronDown, Trash2, PanelLeftClose, PanelLeftOpen, LifeBuoy } from "lucide-react"
import { detectMenuFromPath } from "@/stores/navStore"
import { useAuthStore } from "@/stores/authStore"
import { useMenuEntitlementStore } from "@/stores/menuEntitlementStore"
import { useSidebarStore } from "@/stores/sidebarStore"
import { useCompanyProfileStore } from "@/stores/companyProfileStore"
import { sidebarMenus } from "@/config/navigation"
import type { SidebarNavItem, SidebarNavGroup } from "@/config/navigation"
import { CategorySidebarSection } from "@/components/contacts/CategorySidebarSection"
import { mockContacts } from "@/lib/mockData/contacts.mock"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"

function filterItemByPerms(
  item: SidebarNavItem,
  perms: Record<string, boolean> | undefined,
): SidebarNavItem | null {
  // No entry for this user → treat as uninitialized, show everything (admin/legacy default).
  if (!perms) return item

  const children = item.children
  if (children && children.length > 0) {
    const filtered = children
      .map((c) => filterItemByPerms(c, perms))
      .filter((c): c is SidebarNavItem => c !== null)
    if (filtered.length === 0) {
      if (item.menuKey && perms[item.menuKey]) return { ...item, children: undefined }
      return null
    }
    return { ...item, children: filtered }
  }

  if (item.menuKey && !perms[item.menuKey]) return null
  return item
}

function filterGroupsByPerms(
  groups: SidebarNavGroup[],
  perms: Record<string, boolean> | undefined,
): SidebarNavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items
        .map((i) => filterItemByPerms(i, perms))
        .filter((i): i is SidebarNavItem => i !== null),
    }))
    .filter((g) => g.items.length > 0)
}

function SidebarItem({
  item,
  pathname,
  isActiveOverride,
  collapsed,
  onExpandSidebar,
}: {
  item: SidebarNavItem
  pathname: string
  isActiveOverride?: boolean
  collapsed: boolean
  onExpandSidebar: () => void
}) {
  const { t } = useTranslation()
  const isActive = isActiveOverride !== undefined ? isActiveOverride : pathname === item.href
  const hasChildren = item.children && item.children.length > 0
  const isChildActive = hasChildren && item.children!.some((c) => pathname === c.href)
  const [isExpanded, setIsExpanded] = useState(isChildActive)
  const Icon = item.icon
  const label = item.labelKey ? t(item.labelKey as TranslationKey) : item.label

  if (collapsed) {
    const iconNode = Icon ? <Icon className="h-4 w-4 shrink-0" /> : null
    const isHighlighted = isActive || isChildActive

    if (hasChildren) {
      return (
        <button
          title={label}
          onClick={onExpandSidebar}
          className={cn(
            "w-full flex items-center justify-center py-2 rounded-md transition-colors",
            isHighlighted ? "bg-primary/10 text-primary" : "text-gray-700 hover:bg-gray-100"
          )}
        >
          {iconNode}
        </button>
      )
    }

    return (
      <Link
        href={item.href}
        title={label}
        className={cn(
          "flex items-center justify-center py-2 rounded-md transition-colors",
          isActive ? "bg-primary/10 text-primary" : "text-gray-700 hover:bg-gray-100"
        )}
      >
        {iconNode}
      </Link>
    )
  }

  if (hasChildren) {
    return (
      <div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors",
            isActive || isChildActive
              ? "bg-primary/10 text-primary font-medium"
              : "text-gray-700 hover:bg-gray-100"
          )}
        >
          {Icon && <Icon className="h-4 w-4 shrink-0" />}
          <span className="flex-1 text-left truncate">{label}</span>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-gray-400" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gray-400" />
          )}
        </button>
        {isExpanded && (
          <div className="ml-4 mt-0.5 space-y-0.5">
            {item.children!.map((child) => {
              const childActive = pathname === child.href
              const childLabel = child.labelKey ? t(child.labelKey as TranslationKey) : child.label
              return (
                <Link
                  key={child.href}
                  href={child.href}
                  className={cn(
                    "block pl-5 pr-3 py-1.5 text-xs rounded-md transition-colors",
                    childActive
                      ? "bg-primary/10 text-primary font-medium border-l-2 border-primary"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-800"
                  )}
                >
                  {childLabel}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-2 px-3 py-2 text-sm font-bold rounded-md transition-colors",
        isActive
          ? "bg-primary/10 text-primary border-l-2 border-primary"
          : "text-gray-700 hover:bg-gray-100"
      )}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" />}
      <span className="flex-1 truncate">{label}</span>
      {item.badge !== undefined && (
        <span className="text-xs font-normal text-gray-400 ml-auto">{item.badge}</span>
      )}
    </Link>
  )
}

function SidebarGroup({
  group,
  pathname,
  collapsed,
  onExpandSidebar,
}: {
  group: SidebarNavGroup
  pathname: string
  collapsed: boolean
  onExpandSidebar: () => void
}) {
  const { t } = useTranslation()
  const groupLabel = group.labelKey ? t(group.labelKey as TranslationKey) : group.label
  const GroupIcon = group.icon

  // Card variant — Admin section with bordered box
  if (group.variant === "card") {
    return (
      <div className="mx-2 my-3 rounded-md border border-gray-200 bg-white overflow-hidden">
        {!collapsed && groupLabel && (
          <div className="px-3 py-1.5 border-b border-gray-100 bg-gray-50">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              {groupLabel}
            </span>
          </div>
        )}
        <div className="py-1 px-1 space-y-0.5">
          {group.items.map((item) => (
            <SidebarItem
              key={item.href}
              item={item}
              pathname={pathname}
              collapsed={collapsed}
              onExpandSidebar={onExpandSidebar}
            />
          ))}
        </div>
      </div>
    )
  }

  // Icon variant — prominent section header (e.g. Current & Savings, Sales, Reports)
  if (GroupIcon) {
    const isAnyChildActive = group.items.some(
      (item) => pathname === item.href || item.children?.some((c) => pathname === c.href)
    )

    if (collapsed) {
      return (
        <div className="mb-1 pt-2 px-1 space-y-0.5">
          <button
            title={groupLabel}
            onClick={onExpandSidebar}
            className={cn(
              "w-full flex items-center justify-center py-2 rounded-md transition-colors",
              isAnyChildActive ? "bg-primary/10 text-primary" : "text-gray-700 hover:bg-gray-100"
            )}
          >
            <GroupIcon className="h-4 w-4 shrink-0" />
          </button>
        </div>
      )
    }

    return (
      <div className="mb-1">
        <div className="px-3 pt-4 pb-1.5 flex items-center gap-2">
          <GroupIcon className="h-4 w-4 shrink-0 text-gray-800" />
          <span className="text-sm font-semibold text-gray-800">{groupLabel}</span>
        </div>
        <div className="space-y-0.5 px-1">
          {group.items.map((item) => {
            if (item.children && item.children.length > 0) {
              return (
                <SidebarItem
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  collapsed={collapsed}
                  onExpandSidebar={onExpandSidebar}
                />
              )
            }
            const isActive = pathname === item.href
            const childLabel = item.labelKey ? t(item.labelKey as TranslationKey) : item.label
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block pl-7 pr-3 py-1.5 text-sm rounded-md transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary font-medium border-l-2 border-primary"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-800"
                )}
              >
                {childLabel}
              </Link>
            )
          })}
        </div>
      </div>
    )
  }

  // Default variant — section label (CONTACTS, SALES, etc.)
  return (
    <div className={cn("mb-1", !groupLabel && "mt-4")}>
      {groupLabel && !collapsed && (
        <div className="px-3 pt-4 pb-1">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
            {groupLabel}
          </span>
        </div>
      )}
      {collapsed && groupLabel && <div className="pt-3" />}
      <div className={cn("space-y-0.5", collapsed ? "px-1" : "px-1")}>
        {group.items.map((item) => (
          <SidebarItem
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={collapsed}
            onExpandSidebar={onExpandSidebar}
          />
        ))}
      </div>
    </div>
  )
}

export function AppSidebar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const activeMenu = detectMenuFromPath(pathname)
  const { t } = useTranslation()
  const currentUserId = useAuthStore((s) => s.user?.id)
  const permissionsByUser = useMenuEntitlementStore((s) => s.permissionsByUser)
  const userPerms = currentUserId ? permissionsByUser[currentUserId] : undefined
  const rawGroups = sidebarMenus[activeMenu] || []
  const groups = useMemo(
    () => filterGroupsByPerms(rawGroups, userPerms),
    [rawGroups, userPerms]
  )
  const trashCount = mockContacts.filter((c) => c.isDeleted).length
  const contactsInquiryCount = mockContacts.filter((c) => !c.isDeleted).length
  const hasCategory = searchParams.get("category")
  const isContactsInquiryActive = pathname === "/contacts" && !hasCategory

  const { isCollapsed, toggleCollapsed } = useSidebarStore()
  // Company name reflects what's configured in Settings → Company (English name),
  // not the product/brand name. Falls back to the brand label only if unset.
  const companyNameEn = useCompanyProfileStore((s) => s.form.nameEn)

  return (
    <aside
      className={cn(
        "fixed top-12 left-0 h-[calc(100vh-48px)] bg-white border-r border-gray-200 z-40 transition-[width] duration-200 flex flex-col",
        isCollapsed ? "w-14" : "w-[220px]"
      )}
    >
      <div className="flex-1 overflow-y-auto min-h-0">
      {/* Header row: company name + collapse toggle */}
      <div className="h-12 px-2 flex items-center border-b border-gray-100 gap-1">
        {!isCollapsed && (
          <p className="flex-1 text-xs font-bold text-gray-700 truncate px-1">
            {companyNameEn || t("sidebar.companyName")}
          </p>
        )}
      </div>

      {/* Dynamic sidebar groups */}
      <div className="py-1">
        {groups.map((group) => {
          const groupLabel = group.labelKey ? t(group.labelKey as TranslationKey) : group.label

          if (activeMenu === "contacts") {
            // V1-style: render "Contacts Inquiry" as a flat top-level item (no group header)
            return (
              <div key={group.label} className="mb-1 pt-2">
                <div className="space-y-0.5 px-1">
                  {group.items.map((item) => {
                    const itemWithBadge = item.href === "/contacts"
                      ? { ...item, badge: contactsInquiryCount }
                      : item
                    return (
                      <SidebarItem
                        key={item.href}
                        item={itemWithBadge}
                        pathname={pathname}
                        isActiveOverride={item.href === "/contacts" ? isContactsInquiryActive : undefined}
                        collapsed={isCollapsed}
                        onExpandSidebar={toggleCollapsed}
                      />
                    )
                  })}
                </div>
              </div>
            )
          }

          return (
            <SidebarGroup
              key={group.label}
              group={group}
              pathname={pathname}
              collapsed={isCollapsed}
              onExpandSidebar={toggleCollapsed}
            />
          )
        })}
      </div>

      {/* Contacts-specific: Category section + Trash */}
      {activeMenu === "contacts" && (
        <>
          <div className="border-t border-gray-100 mx-3 my-1" />
          {!isCollapsed && <CategorySidebarSection />}
          <div className="border-t border-gray-100 mx-3 my-1" />
          <div className="px-1 py-1">
            {isCollapsed ? (
              <Link
                href="/contacts/trash"
                title="Trash"
                className={cn(
                  "flex items-center justify-center py-2 rounded-md transition-colors",
                  pathname === "/contacts/trash"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                <Trash2 className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href="/contacts/trash"
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-sm font-bold rounded-md",
                  pathname === "/contacts/trash"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                <Trash2 className="h-4 w-4" />
                <span className="flex-1">{t("sidebar.trash")}</span>
                {trashCount > 0 && (
                  <span className="text-xs font-normal text-gray-400">{trashCount}</span>
                )}
              </Link>
            )}
          </div>
        </>
      )}
      </div>{/* end flex-1 scroll area */}
      {/* Support button — pinned to sidebar bottom (V1: yellow CTA) */}
      <div className="bg-[#FFC107] shrink-0">
        {isCollapsed ? (
          <button
            title="WeBOOKS Support"
            className="w-full flex items-center justify-center py-3 text-gray-900 hover:bg-[#FFB300] transition-colors"
          >
            <LifeBuoy className="h-4 w-4" />
          </button>
        ) : (
          <button className="w-full flex items-center gap-2 px-4 py-3 text-sm font-bold text-gray-900 hover:bg-[#FFB300] transition-colors">
            <LifeBuoy className="h-4 w-4 shrink-0" />
            <span>WeBOOKS Support</span>
          </button>
        )}
      </div>
    </aside>
  )
}
