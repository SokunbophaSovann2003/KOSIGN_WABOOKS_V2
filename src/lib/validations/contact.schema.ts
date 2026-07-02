import { z } from "zod"

const optionalEmail = z
  .string()
  .optional()
  .refine(
    (v) => v === undefined || v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    { message: "Invalid email" }
  )

export const employeeSchema = z.object({
  name: z.string(),
  phone: z.object({
    code: z.string(),
    number: z.string(),
  }),
  email: optionalEmail,
  remarks: z.string().optional(),
  inChargeOfBilling: z.boolean(),
})

export const contactSchema = z.object({
  companyNameEn: z.string().min(1, "Company name is required").max(200, "Company name too long"),
  companyNameKh: z.string().optional(),
  displayName: z.string().min(1, "Display name is required"),
  typeOfSupplier: z.enum(["taxable_person", "non_taxable", "overseas_company"]),
  representative: z.object({
    nameKh: z.string().optional(),
    nameEn: z.string(),
  }),
  tel: z.object({
    code: z.string(),
    number: z.string().min(1, "Phone number is required"),
  }),
  fax: z.object({
    code: z.string(),
    number: z.string().optional(),
  }).optional(),
  website: z.string().optional(),
  address: z.object({
    line1: z.string().min(1, "Address is required"),
    line2: z.string().optional(),
    city: z.string().optional(),
    country: z.string(),
  }),
  categories: z.array(z.string()),
  currency: z.enum(["KHR", "USD"]),
  taxId: z.string().optional(),
  email: optionalEmail,
  memo: z.string().optional(),
  accountId: z.string().optional(),
  accountNo: z.string().optional(),
  employees: z.array(employeeSchema).optional(),
})

export type ContactFormValues = z.infer<typeof contactSchema>
export type EmployeeFormValues = z.infer<typeof employeeSchema>
