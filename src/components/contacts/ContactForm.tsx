"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { contactSchema, type ContactFormValues } from "@/lib/validations/contact.schema"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { SUPPLIER_TYPES } from "@/constants/supplierTypes"
import { useCategoryStore } from "@/stores/categoryStore"
import { toast } from "@/lib/ui/app-toast"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { ROUTES } from "@/constants/routes"
import { DocumentsTab } from "@/components/contacts/DocumentsTab"
import { createContact, updateContact } from "@/lib/api/contacts"
import { useInvoiceSettingsStore } from "@/stores/invoiceSettingsStore"

interface ContactFormProps {
  defaultValues?: Partial<ContactFormValues>
  contactId?: string
  isEdit?: boolean
  mocAutoFill?: Partial<ContactFormValues> | null
  onMocConsumed?: () => void
}

export function ContactForm({ defaultValues, contactId, isEdit = false, mocAutoFill, onMocConsumed }: ContactFormProps) {
  const router = useRouter()
  const [highlightFields, setHighlightFields] = useState<string[]>([])
  const settingsDefaultCurrency = useInvoiceSettingsStore((s) => s.contactDefaultCurrency)
  const requireTaxId = useInvoiceSettingsStore((s) => s.requireTaxId)
  const useContactCategories = useInvoiceSettingsStore((s) => s.useContactCategories)
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      companyNameEn: "",
      companyNameKh: "",
      displayName: "",
      typeOfSupplier: "taxable_person",
      representative: { nameKh: "", nameEn: "" },
      tel: { code: "+855", number: "" },
      address: { line1: "", line2: "", city: "Phnom Penh", country: "Cambodia" },
      categories: [],
      // Pre-fill from Settings → Environment → Default currency for new contacts.
      currency: settingsDefaultCurrency,
      taxId: "",
      email: "",
      memo: "",
      ...defaultValues,
    },
  })

  // Auto-fill from MoC Business Info
  useEffect(() => {
    if (!mocAutoFill) return
    const filledFields: string[] = []
    if (mocAutoFill.companyNameKh) { form.setValue("companyNameKh", mocAutoFill.companyNameKh); filledFields.push("companyNameKh") }
    if (mocAutoFill.companyNameEn) { form.setValue("companyNameEn", mocAutoFill.companyNameEn); filledFields.push("companyNameEn") }
    if (mocAutoFill.displayName) { form.setValue("displayName", mocAutoFill.displayName); filledFields.push("displayName") }
    if (mocAutoFill.taxId) { form.setValue("taxId", mocAutoFill.taxId); filledFields.push("taxId") }
    if (mocAutoFill.typeOfSupplier) { form.setValue("typeOfSupplier", mocAutoFill.typeOfSupplier) }
    if (mocAutoFill.address) {
      form.setValue("address.line1", mocAutoFill.address.line1); filledFields.push("address.line1")
      if (mocAutoFill.address.city) form.setValue("address.city", mocAutoFill.address.city)
      if (mocAutoFill.address.country) form.setValue("address.country", mocAutoFill.address.country)
    }
    if (mocAutoFill.representative?.nameEn) {
      form.setValue("representative.nameEn", mocAutoFill.representative.nameEn); filledFields.push("representative.nameEn")
    }
    setHighlightFields(filledFields)
    setTimeout(() => setHighlightFields([]), 1200)
    onMocConsumed?.()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mocAutoFill])

  const queryClient = useQueryClient()

  async function onSubmit(data: ContactFormValues) {
    if (requireTaxId && data.typeOfSupplier === "taxable_person" && !data.taxId?.trim()) {
      form.setError("taxId", { type: "manual", message: "Tax ID is required for Taxable Person." })
      setHighlightFields(["taxId"])
      return
    }
    try {
      if (isEdit && contactId) {
        await updateContact(contactId, {
          companyNameEn: data.companyNameEn,
          companyNameKh: data.companyNameKh || "",
          displayName: data.displayName,
          typeOfSupplier: data.typeOfSupplier,
          representative: {
            nameKh: data.representative.nameKh || "",
            nameEn: data.representative.nameEn,
          },
          tel: data.tel,
          address: {
            line1: data.address.line1,
            line2: data.address.line2 || "",
            city: data.address.city || "",
            country: data.address.country,
          },
          categories: data.categories,
          currency: data.currency,
          taxId: data.taxId,
          email: data.email,
          memo: data.memo,
        })
        toast.success("Contact updated successfully")
      } else {
        await createContact({
          companyNameEn: data.companyNameEn,
          companyNameKh: data.companyNameKh || "",
          displayName: data.displayName,
          typeOfSupplier: data.typeOfSupplier,
          representative: {
            nameKh: data.representative.nameKh || "",
            nameEn: data.representative.nameEn,
          },
          tel: data.tel,
          address: {
            line1: data.address.line1,
            line2: data.address.line2 || "",
            city: data.address.city || "",
            country: data.address.country,
          },
          categories: data.categories,
          currency: data.currency,
          taxId: data.taxId,
          email: data.email,
          memo: data.memo,
        })
        toast.success("Contact created successfully")
      }
      await queryClient.invalidateQueries({ queryKey: ["contacts"] })
      router.push(ROUTES.CONTACTS)
    } catch {
      toast.error("Failed to save contact")
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="general" className="w-full">
          <TabsList>
            <TabsTrigger value="general">General Info</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6 mt-4">
            {/* Company Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Company Information</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="companyNameEn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name (English) *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter company name" {...field} className={highlightFields.includes("companyNameEn") ? "animate-highlight-fill" : ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="companyNameKh"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name (Khmer)</FormLabel>
                      <FormControl>
                        <Input placeholder="បញ្ចូលឈ្មោះក្រុមហ៊ុន" className={`font-khmer ${highlightFields.includes("companyNameKh") ? "animate-highlight-fill" : ""}`} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Short display name" {...field} className={highlightFields.includes("displayName") ? "animate-highlight-fill" : ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="typeOfSupplier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type of Supplier *</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value)
                          if (value === "non_taxable") form.setValue("taxId", "")
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SUPPLIER_TYPES.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {form.watch("typeOfSupplier") !== "non_taxable" && (
                  <FormField
                    control={form.control}
                    name="taxId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tax ID (TIN){requireTaxId && form.watch("typeOfSupplier") === "taxable_person" ? " *" : ""}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={form.watch("typeOfSupplier") === "overseas_company" ? "N-XXXXXXXXX" : "K001-XXXXXXXXX"}
                            {...field}
                            className={highlightFields.includes("taxId") ? "animate-highlight-fill" : ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="KHR">KHR (R)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {/* Dynamic Category Checkboxes — hidden when the "Use Categories" environment toggle is off. */}
                {useContactCategories && (
                  <FormField
                    control={form.control}
                    name="categories"
                    render={() => (
                      <FormItem className="col-span-2">
                        <FormLabel>Category</FormLabel>
                        <div className="flex flex-wrap gap-4 pt-1">
                          <CategoryCheckboxes form={form} />
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </CardContent>
            </Card>

            {/* Representative */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Representative</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="representative.nameEn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name (English) *</FormLabel>
                      <FormControl>
                        <Input placeholder="Representative name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="representative.nameKh"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name (Khmer)</FormLabel>
                      <FormControl>
                        <Input placeholder="ឈ្មោះតំណាង" className="font-khmer" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Contact Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="email@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-3 gap-2">
                  <FormField
                    control={form.control}
                    name="tel.code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name="tel.number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone *</FormLabel>
                          <FormControl>
                            <Input placeholder="23 999 888" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Address */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Address</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="address.line1"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Address Line 1 *</FormLabel>
                      <FormControl>
                        <Input placeholder="Street address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address.line2"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Address Line 2</FormLabel>
                      <FormControl>
                        <Input placeholder="Sangkat, Khan" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address.city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address.country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Memo */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Additional Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="memo"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea placeholder="Add notes..." rows={3} {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="mt-4">
            <DocumentsTab mode={isEdit ? "edit" : "add"} />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(ROUTES.CONTACTS)}
          >
            Cancel
          </Button>
          <Button type="submit" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white">
            {isEdit ? "Update Contact" : "Save Contact"}
          </Button>
        </div>
      </form>
    </Form>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CategoryCheckboxes({ form }: { form: any }) {
  const { categories } = useCategoryStore()
  const selectedCategories: string[] = form.watch("categories") || []

  function toggleCategory(catId: string) {
    const current = form.getValues("categories") || []
    if (current.includes(catId)) {
      form.setValue(
        "categories",
        current.filter((id: string) => id !== catId)
      )
    } else {
      form.setValue("categories", [...current, catId])
    }
  }

  return (
    <>
      {categories.map((cat) => (
        <div key={cat.id} className="flex items-center space-x-2">
          <Checkbox
            id={`cat-${cat.id}`}
            checked={selectedCategories.includes(cat.id)}
            onCheckedChange={() => toggleCategory(cat.id)}
          />
          <label
            htmlFor={`cat-${cat.id}`}
            className="text-sm font-medium leading-none cursor-pointer"
          >
            {cat.name}
          </label>
        </div>
      ))}
    </>
  )
}
