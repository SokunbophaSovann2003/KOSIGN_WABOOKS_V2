import { create } from "zustand"
import { persist } from "zustand/middleware"
import { mockEmployees, type Employee } from "@/lib/mockData/employees.mock"

interface EmployeesStore {
  employees: Employee[]
  _hasHydrated: boolean
  setHasHydrated: (value: boolean) => void
  updateEmployee: (id: string, patch: Partial<Employee>) => void
  addEmployee: (e: Employee) => void
  removeEmployee: (id: string) => void
}

export const useEmployeesStore = create<EmployeesStore>()(
  persist(
    (set) => ({
      employees: mockEmployees,
      _hasHydrated: false,
      setHasHydrated: (value) => set({ _hasHydrated: value }),
      updateEmployee: (id, patch) =>
        set((state) => ({
          employees: state.employees.map((e) =>
            e.id === id ? { ...e, ...patch } : e
          ),
        })),
      addEmployee: (e) =>
        set((state) => ({ employees: [...state.employees, e] })),
      removeEmployee: (id) =>
        set((state) => ({ employees: state.employees.filter((e) => e.id !== id) })),
    }),
    {
      name: "wabooks_employees_store",
      version: 2,
      // On version bump, reseed from the (updated) mock roster.
      migrate: () => ({ employees: mockEmployees }),
      partialize: (state) => ({ employees: state.employees }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)
