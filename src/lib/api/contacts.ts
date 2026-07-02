import { mockContacts } from "@/lib/mockData/contacts.mock"
import type { Contact } from "@/types/contact.types"
import type { PaginatedResponse } from "@/types/common"

const STORAGE_KEY = "wabooks-contacts"
const STORAGE_VERSION = 3
const VERSION_KEY = "wabooks-contacts-version"

function loadFromStorage(): Contact[] {
  if (typeof window === "undefined") return [...mockContacts]
  try {
    const ver = Number(window.localStorage.getItem(VERSION_KEY) ?? "0")
    if (ver !== STORAGE_VERSION) {
      window.localStorage.setItem(VERSION_KEY, String(STORAGE_VERSION))
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mockContacts))
      return [...mockContacts]
    }
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...mockContacts]
    const parsed = JSON.parse(raw) as Contact[]
    if (!Array.isArray(parsed)) return [...mockContacts]
    return parsed
  } catch {
    return [...mockContacts]
  }
}

function saveToStorage() {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(contactsStore))
  } catch {
    // ignore quota errors
  }
}

// Mutable in-memory store, seeded from localStorage (or mock data on first load)
const contactsStore: Contact[] = loadFromStorage()

export function listContactsSync(options?: { includeDeleted?: boolean }): Contact[] {
  if (options?.includeDeleted) return [...contactsStore]
  return contactsStore.filter((c) => !c.isDeleted)
}

export async function getContacts(params?: {
  page?: number
  pageSize?: number
  search?: string
  categoryId?: string
  status?: string
  isDeleted?: boolean
}): Promise<PaginatedResponse<Contact>> {
  await new Promise((resolve) => setTimeout(resolve, 300))

  let filtered = [...contactsStore]

  // Filter by deleted status
  const showDeleted = params?.isDeleted ?? false
  filtered = filtered.filter((c) => (c.isDeleted ?? false) === showDeleted)

  if (params?.search) {
    const search = params.search.toLowerCase()
    filtered = filtered.filter(
      (c) =>
        c.displayName.toLowerCase().includes(search) ||
        c.companyNameEn.toLowerCase().includes(search) ||
        c.email?.toLowerCase().includes(search)
    )
  }

  if (params?.categoryId) {
    filtered = filtered.filter((c) =>
      c.categories.includes(params.categoryId!)
    )
  }

  if (params?.status) {
    filtered = filtered.filter((c) => c.status === params.status)
  }

  const page = params?.page || 1
  const pageSize = params?.pageSize || 15
  const start = (page - 1) * pageSize
  const end = start + pageSize

  return {
    data: filtered.slice(start, end),
    total: filtered.length,
    page,
    pageSize,
    totalPages: Math.ceil(filtered.length / pageSize),
  }
}

export async function getContact(id: string): Promise<Contact | null> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  return contactsStore.find((c) => c.id === id) || null
}

export async function createContact(data: Omit<Contact, "id" | "registeredDate" | "lastUpdate" | "status" | "totalReceivable" | "totalPayable" | "accountInfo" | "employeeInfo"> & { employeeInfo?: Contact["employeeInfo"] }): Promise<Contact> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const now = new Date().toISOString().split("T")[0]
  const newContact: Contact = {
    id: `c${String(contactsStore.length + 1).padStart(3, "0")}`,
    companyNameEn: data.companyNameEn,
    companyNameKh: data.companyNameKh,
    displayName: data.displayName,
    typeOfSupplier: data.typeOfSupplier,
    representative: data.representative,
    tel: data.tel,
    address: data.address,
    categories: data.categories,
    currency: data.currency,
    taxId: data.taxId,
    email: data.email,
    memo: data.memo,
    picName: data.picName,
    picPhone: data.picPhone,
    accountInfo: { accountId: "", accountNo: "" },
    employeeInfo: data.employeeInfo ?? [],
    mocBusinessInfo: data.mocBusinessInfo,
    registeredDate: now,
    lastUpdate: now,
    status: "active",
    totalReceivable: 0,
    totalPayable: 0,
  }
  contactsStore.unshift(newContact)
  saveToStorage()
  return newContact
}

export async function updateContact(id: string, data: Partial<Contact>): Promise<Contact | null> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const idx = contactsStore.findIndex((c) => c.id === id)
  if (idx === -1) return null
  const now = new Date().toISOString().split("T")[0]
  contactsStore[idx] = { ...contactsStore[idx], ...data, lastUpdate: now }
  saveToStorage()
  return contactsStore[idx]
}

export async function getDeletedContactsCount(): Promise<number> {
  return contactsStore.filter((c) => c.isDeleted).length
}

export async function setContactCategories(contactIds: string[], categoryIds: string[]): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const now = new Date().toISOString().split("T")[0]
  for (const id of contactIds) {
    const idx = contactsStore.findIndex((c) => c.id === id)
    if (idx === -1) continue
    contactsStore[idx] = { ...contactsStore[idx], categories: [...categoryIds], lastUpdate: now }
    const mIdx = mockContacts.findIndex((c) => c.id === id)
    if (mIdx !== -1) mockContacts[mIdx] = contactsStore[idx]
  }
  saveToStorage()
}

export async function softDeleteContact(id: string): Promise<Contact | null> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const idx = contactsStore.findIndex((c) => c.id === id)
  if (idx === -1) return null
  const now = new Date().toISOString().split("T")[0]
  contactsStore[idx] = { ...contactsStore[idx], isDeleted: true, deletedAt: now, lastUpdate: now }
  // Keep mockContacts in sync so the Trash page (seeded from mockContacts) reflects the change.
  const mIdx = mockContacts.findIndex((c) => c.id === id)
  if (mIdx !== -1) mockContacts[mIdx] = contactsStore[idx]
  saveToStorage()
  return contactsStore[idx]
}

export function adjustContactBalance(contactId: string, arDelta: number, apDelta: number): void {
  const idx = contactsStore.findIndex((c) => c.id === contactId)
  if (idx === -1) return
  const now = new Date().toISOString().split("T")[0]
  contactsStore[idx] = {
    ...contactsStore[idx],
    totalReceivable: Math.max(0, contactsStore[idx].totalReceivable + arDelta),
    totalPayable: Math.max(0, contactsStore[idx].totalPayable + apDelta),
    lastUpdate: now,
  }
  saveToStorage()
}

export async function restoreContact(id: string): Promise<Contact | null> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const idx = contactsStore.findIndex((c) => c.id === id)
  if (idx === -1) return null
  const now = new Date().toISOString().split("T")[0]
  contactsStore[idx] = { ...contactsStore[idx], isDeleted: false, deletedAt: undefined, lastUpdate: now }
  const mIdx = mockContacts.findIndex((c) => c.id === id)
  if (mIdx !== -1) mockContacts[mIdx] = contactsStore[idx]
  saveToStorage()
  return contactsStore[idx]
}

export async function permanentDeleteContact(id: string): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const idx = contactsStore.findIndex((c) => c.id === id)
  if (idx !== -1) contactsStore.splice(idx, 1)
  const mIdx = mockContacts.findIndex((c) => c.id === id)
  if (mIdx !== -1) mockContacts.splice(mIdx, 1)
  saveToStorage()
}
