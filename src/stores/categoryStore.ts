import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Category } from "@/types/category.types"
import { mockCategories } from "@/lib/mockData/categories.mock"

const DEFAULT_CATEGORY_IDS = ["sales", "expenses", "others"]

interface CategoryStore {
  categories: Category[]
  activeCategoryId: string | null

  fetchCategories: () => Promise<void>
  addCategory: (name: string) => Category
  deleteCategory: (id: string) => void
  renameCategory: (id: string, name: string) => void
  setActiveCategory: (id: string | null) => void
  updateContactCount: (id: string, count: number) => void
  recalculateCounts: (contacts: { categories: string[] }[]) => void

  getCategoryById: (id: string) => Category | undefined
  isDefaultCategory: (id: string) => boolean
  categoryExists: (name: string) => boolean
}

export const useCategoryStore = create<CategoryStore>()(
  persist(
    (set, get) => ({
      categories: mockCategories,
      activeCategoryId: null,

      fetchCategories: async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
        set({ categories: mockCategories })
      },

      addCategory: (name: string) => {
        const id = name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now()
        const now = new Date().toISOString()
        const newCategory: Category = {
          id,
          name,
          color: "purple",
          contactCount: 0,
          createdAt: now,
          updatedAt: now,
        }
        set((state) => ({
          categories: [...state.categories, newCategory],
        }))
        return newCategory
      },

      deleteCategory: (id: string) => {
        if (DEFAULT_CATEGORY_IDS.includes(id)) return
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
          activeCategoryId:
            state.activeCategoryId === id ? null : state.activeCategoryId,
        }))
      },

      renameCategory: (id: string, name: string) => {
        if (DEFAULT_CATEGORY_IDS.includes(id)) return
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === id ? { ...c, name, updatedAt: new Date().toISOString() } : c
          ),
        }))
      },

      setActiveCategory: (id: string | null) => {
        set({ activeCategoryId: id })
      },

      updateContactCount: (id: string, count: number) => {
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === id ? { ...c, contactCount: count } : c
          ),
        }))
      },

      recalculateCounts: (contacts: { categories: string[] }[]) => {
        set((state) => ({
          categories: state.categories.map((cat) => ({
            ...cat,
            contactCount: contacts.filter((c) =>
              c.categories.includes(cat.id)
            ).length,
          })),
        }))
      },

      getCategoryById: (id: string) => {
        return get().categories.find((c) => c.id === id)
      },

      isDefaultCategory: (id: string) => {
        return DEFAULT_CATEGORY_IDS.includes(id)
      },

      categoryExists: (name: string) => {
        return get().categories.some(
          (c) => c.name.toLowerCase() === name.toLowerCase()
        )
      },
    }),
    { name: "wabooks_category_store", version: 1 }
  )
)
