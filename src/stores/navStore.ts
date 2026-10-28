export type MainMenu =
  | "contacts"
  | "sales-expenses"
  | "banking"
  | "reports"
  | "settings"
  | "board"

// Order matters: longest/most-specific paths first so they win over shorter prefixes.
// e.g. "/sales/quotation" must be checked before "/sales".
export const pathToMenu: Array<[string, MainMenu]> = [
  ["/sales/quotation", "contacts"],
  ["/purchases/purchase-order", "contacts"],
  ["/contacts", "contacts"],
  ["/sales", "sales-expenses"],
  ["/purchases", "sales-expenses"],
  ["/expenses", "sales-expenses"],
  ["/banking", "banking"],
  ["/reports", "reports"],
  ["/settings", "settings"],
  ["/board", "board"],
]

export function detectMenuFromPath(pathname: string): MainMenu {
  const match = pathToMenu.find(([path]) => pathname.startsWith(path))
  return match?.[1] ?? "contacts"
}
