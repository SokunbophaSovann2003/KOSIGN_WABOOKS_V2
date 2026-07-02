import { mockCategories } from "@/lib/mockData/categories.mock"
import type { Category } from "@/types/category.types"

export async function getCategories(): Promise<Category[]> {
  await new Promise((resolve) => setTimeout(resolve, 100))
  return [...mockCategories]
}

export async function createCategory(name: string): Promise<Category> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const id = name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now()
  return {
    id,
    name,
    color: "purple",
    contactCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteCategory(id: string): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 200))
}

export async function renameCategory(
  id: string,
  name: string
): Promise<Category> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const cat = mockCategories.find((c) => c.id === id)
  return {
    ...(cat || { id, contactCount: 0, createdAt: new Date().toISOString() }),
    name,
    updatedAt: new Date().toISOString(),
  }
}
