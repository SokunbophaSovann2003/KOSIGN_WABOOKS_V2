import type { Category } from "@/types/category.types"

export const mockCategories: Category[] = [
  {
    id: "sales",
    name: "Sales",
    color: "blue",
    contactCount: 83,
    isDefault: true,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "expenses",
    name: "Expenses",
    color: "orange",
    contactCount: 57,
    isDefault: true,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "others",
    name: "Others",
    color: "gray",
    contactCount: 16,
    isDefault: true,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "excel-2024",
    name: "Excel_20240322",
    color: "purple",
    contactCount: 1,
    createdAt: "2024-03-22T00:00:00Z",
    updatedAt: "2024-03-22T00:00:00Z",
  },
  {
    id: "takeo",
    name: "takeo",
    color: "purple",
    contactCount: 2,
    createdAt: "2025-01-15T00:00:00Z",
    updatedAt: "2025-01-15T00:00:00Z",
  },
]
