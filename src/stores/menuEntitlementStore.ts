import { create } from "zustand"
import { persist } from "zustand/middleware"

type UserPermissions = Record<string, boolean>

interface MenuEntitlementStore {
  permissionsByUser: Record<string, UserPermissions>
  setUserMenu: (userId: string, menuKey: string, value: boolean) => void
  setUserAll: (userId: string, perms: UserPermissions) => void
}

export const useMenuEntitlementStore = create<MenuEntitlementStore>()(
  persist(
    (set) => ({
      permissionsByUser: {},
      setUserMenu: (userId, menuKey, value) =>
        set((state) => ({
          permissionsByUser: {
            ...state.permissionsByUser,
            [userId]: { ...state.permissionsByUser[userId], [menuKey]: value },
          },
        })),
      setUserAll: (userId, perms) =>
        set((state) => ({
          permissionsByUser: { ...state.permissionsByUser, [userId]: perms },
        })),
    }),
    { name: "wabooks_menu_entitlement_store", version: 1 }
  )
)
