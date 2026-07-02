import { create } from "zustand"
import { persist } from "zustand/middleware"
import { mockUsers, type SystemUser, type UserRole } from "@/lib/mockData/users.mock"

interface UsersStore {
  users: SystemUser[]
  addUser: (u: SystemUser) => void
  updateUser: (id: string, patch: Partial<SystemUser>) => void
  removeUser: (id: string) => void
  setRole: (id: string, role: UserRole) => void
}

export const useUsersStore = create<UsersStore>()(
  persist(
    (set) => ({
      users: mockUsers,
      addUser: (u) => set((state) => ({ users: [...state.users, u] })),
      updateUser: (id, patch) =>
        set((state) => ({
          users: state.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        })),
      removeUser: (id) =>
        set((state) => ({ users: state.users.filter((u) => u.id !== id) })),
      setRole: (id, role) =>
        set((state) => ({
          users: state.users.map((u) => (u.id === id ? { ...u, role } : u)),
        })),
    }),
    { name: "wabooks_users_store", version: 1 }
  )
)
