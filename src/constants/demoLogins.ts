// Single source of demo logins for the prototype — one per permission-matrix role.
// Keep the roles in sync with the PRD permission matrix. Prototype only; no real auth.
export interface DemoLogin {
  id: string
  role: "Administrator" | "User" | "Employee"
  label: string
  name: string
  email: string
  password: string
  /** Whether this role is usable yet. User/Employee are not built — flip to true when ready. */
  available: boolean
}

export const DEMO_PASSWORD = "password123"

export const DEMO_LOGINS: DemoLogin[] = [
  { id: "u-admin", role: "Administrator", label: "Administrator", name: "Heng Hab",  email: "admin@kosign.com.kh",    password: DEMO_PASSWORD, available: true },
  { id: "u-user",  role: "User",          label: "User",          name: "Sum Taimo", email: "user@kosign.com.kh",     password: DEMO_PASSWORD, available: false },
  { id: "u-emp",   role: "Employee",      label: "Employee",      name: "Kol Boran", email: "employee@kosign.com.kh", password: DEMO_PASSWORD, available: false },
]

// Already-registered login IDs — the signup ID availability check rejects these as
// duplicates (prototype mock; real build queries USER_INFM). Compared case-insensitively.
export const REGISTERED_IDS: string[] = [
  ...DEMO_LOGINS.map((d) => d.email),
  "taken@gmail.com",
  "test@gmail.com",
  "info@kosign.com.kh",
]

export function isIdTaken(id: string): boolean {
  return REGISTERED_IDS.some((existing) => existing.toLowerCase() === id.trim().toLowerCase())
}
