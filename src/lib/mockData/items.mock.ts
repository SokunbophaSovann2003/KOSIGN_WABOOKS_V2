export interface Item {
  id: string
  code: string
  name: string
  specification: string
  uom: string
  unitPrice: number
  currency: "USD" | "KHR"
  type: "Service" | "Product"
  description: string
  taxation?: string
  purchaseCost?: number
  salesPrice?: number
  properStock?: number
}

const itemsSeed: Item[] = [
  { id: "i1", code: "SW-001", name: "WeBOOKS License", specification: "Annual", uom: "Year", unitPrice: 1200.00, currency: "USD", type: "Service", description: "Annual WeBOOKS software license", taxation: "VAT 10%", purchaseCost: 800, salesPrice: 1200, properStock: 0 },
  { id: "i2", code: "SW-002", name: "WeBOOKS Monthly", specification: "Monthly", uom: "Month", unitPrice: 120.00, currency: "USD", type: "Service", description: "Monthly subscription", taxation: "VAT 10%", purchaseCost: 80, salesPrice: 120, properStock: 0 },
  { id: "i3", code: "IT-001", name: "IT Support Basic", specification: "Per Month", uom: "Month", unitPrice: 250.00, currency: "USD", type: "Service", description: "Basic IT support package", taxation: "VAT 10%", purchaseCost: 180, salesPrice: 250, properStock: 0 },
  { id: "i4", code: "IT-002", name: "IT Support Premium", specification: "Per Month", uom: "Month", unitPrice: 500.00, currency: "USD", type: "Service", description: "Premium IT support", taxation: "VAT 10%", purchaseCost: 350, salesPrice: 500, properStock: 0 },
  { id: "i5", code: "HW-001", name: "Laptop", specification: "Dell XPS 15", uom: "Unit", unitPrice: 1500.00, currency: "USD", type: "Product", description: "Dell XPS 15 laptop", taxation: "VAT 10%", purchaseCost: 1200, salesPrice: 1500, properStock: 5 },
  { id: "i6", code: "HW-002", name: "Monitor", specification: "27 inch", uom: "Unit", unitPrice: 350.00, currency: "USD", type: "Product", description: "27-inch monitor", taxation: "VAT 10%", purchaseCost: 250, salesPrice: 350, properStock: 10 },
  { id: "i7", code: "HW-003", name: "Keyboard", specification: "Mechanical", uom: "Unit", unitPrice: 80.00, currency: "USD", type: "Product", description: "Mechanical keyboard", taxation: "VAT 10%", purchaseCost: 50, salesPrice: 80, properStock: 20 },
  { id: "i8", code: "SV-001", name: "Consulting", specification: "Per Hour", uom: "Hour", unitPrice: 50.00, currency: "USD", type: "Service", description: "Consulting service", taxation: "Exclusive of VAT", purchaseCost: 30, salesPrice: 50, properStock: 0 },
  { id: "i9", code: "SV-002", name: "Training", specification: "Per Day", uom: "Day", unitPrice: 200.00, currency: "USD", type: "Service", description: "Training session", taxation: "VAT 10%", purchaseCost: 120, salesPrice: 200, properStock: 0 },
  { id: "i10", code: "SV-003", name: "Network Setup", specification: "Per Project", uom: "Project", unitPrice: 800.00, currency: "USD", type: "Service", description: "Network setup", taxation: "VAT 10%", purchaseCost: 500, salesPrice: 800, properStock: 0 },
]

import { createPersistedArray } from "@/lib/api/persisted-store"

const itemsPersist = createPersistedArray<Item>("wabooks-items", itemsSeed, 1)

export const mockItems: Item[] = itemsPersist.data
export const saveItems = itemsPersist.save
