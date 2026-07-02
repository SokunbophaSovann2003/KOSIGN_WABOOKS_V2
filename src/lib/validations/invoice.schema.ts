import { z } from "zod"

export const lineItemSchema = z.object({
  item: z.string().min(1, "Item is required"),
  specification: z.string().optional(),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  uom: z.string().optional(),
  unitPrice: z.number().min(0, "Unit price must be positive"),
  discount: z.number().min(0).max(100).default(0),
  taxation: z.string().default("VAT 10%"),
  remarks: z.string().optional(),
})

export const invoiceSchema = z.object({
  type: z.enum(["tax", "commercial"]),
  contactId: z.string().min(1, "Contact is required"),
  currency: z.enum(["KHR", "USD"]).default("USD"),
  exchangeRate: z.number().default(4026),
  paymentTerms: z.string().default("net_30"),
  issueDate: z.string().min(1, "Issue date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  purposeAccount: z.string().optional(),
  description: z.string().optional(),
  items: z.array(lineItemSchema).min(1, "At least one line item is required"),
  notes: z.string().optional(),
})

export type InvoiceFormValues = z.infer<typeof invoiceSchema>
export type LineItemFormValues = z.infer<typeof lineItemSchema>
