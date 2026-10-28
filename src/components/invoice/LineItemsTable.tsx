"use client"

import { useFieldArray, useFormContext } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Trash2 } from "lucide-react"
import { TAX_TYPES } from "@/constants/taxTypes"

interface LineItemsTableProps {
  name: string
  showDiscount?: boolean
  currency?: "KHR" | "USD"
}

export function LineItemsTable({
  name,
  showDiscount = true,
  currency = "USD",
}: LineItemsTableProps) {
  const { control, register, watch, setValue } = useFormContext()
  const { fields, append, remove } = useFieldArray({ control, name })

  const items = watch(name) || []
  const subtotal = items.reduce((sum: number, item: Record<string, number>) => {
    const qty = Number(item.quantity) || 0
    const price = Number(item.unitPrice) || 0
    const discount = Number(item.discount) || 0
    return sum + (qty * price * (1 - discount / 100))
  }, 0)

  return (
    <div className="space-y-3">
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">#</TableHead>
              <TableHead className="min-w-[180px]">Item</TableHead>
              <TableHead className="min-w-[120px]">Specification</TableHead>
              <TableHead className="w-20">Qty</TableHead>
              <TableHead className="w-20">UOM</TableHead>
              <TableHead className="w-28">Unit Price</TableHead>
              {showDiscount && <TableHead className="w-20">Disc %</TableHead>}
              <TableHead className="w-28">Amount</TableHead>
              <TableHead className="w-32">Taxation</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((field, index) => {
              const qty = Number(watch(`${name}.${index}.quantity`)) || 0
              const price = Number(watch(`${name}.${index}.unitPrice`)) || 0
              const disc = Number(watch(`${name}.${index}.discount`)) || 0
              const amount = qty * price * (1 - disc / 100)

              return (
                <TableRow key={field.id}>
                  <TableCell className="text-center text-xs text-gray-400">{index + 1}</TableCell>
                  <TableCell>
                    <Input
                      {...register(`${name}.${index}.item`)}
                      placeholder="Item name"
                      
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      {...register(`${name}.${index}.specification`)}
                      placeholder="Spec"
                      
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      {...register(`${name}.${index}.quantity`, { valueAsNumber: true })}
                      type="number"
                      min={1}
                      className="w-16"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      {...register(`${name}.${index}.uom`)}
                      placeholder="Unit"
                      className="w-16"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      {...register(`${name}.${index}.unitPrice`, { valueAsNumber: true })}
                      type="number"
                      min={0}
                      step="0.01"
                      
                    />
                  </TableCell>
                  {showDiscount && (
                    <TableCell>
                      <Input
                        {...register(`${name}.${index}.discount`, { valueAsNumber: true })}
                        type="number"
                        min={0}
                        max={100}
                        className="w-16"
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <span className="text-sm font-medium">
                      {currency === "USD" ? "$" : "R"}
                      {amount.toLocaleString(undefined, {
                        minimumFractionDigits: currency === "USD" ? 2 : 0,
                      })}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Select
                      defaultValue={watch(`${name}.${index}.taxation`) || "vat_10"}
                      onValueChange={(val) => setValue(`${name}.${index}.taxation`, val)}
                    >
                      <SelectTrigger >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TAX_TYPES.map((tax) => (
                          <SelectItem key={tax.value} value={tax.value}>
                            {tax.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-[30px] w-7 text-red-500 hover:text-red-700"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 1}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          append({
            item: "",
            specification: "",
            quantity: 1,
            uom: "",
            unitPrice: 0,
            discount: 0,
            taxation: "vat_10",
            remarks: "",
          })
        }
      >
        <Plus className="h-4 w-4 mr-1" /> Add Line Item
      </Button>

      <div className="flex justify-end">
        <div className="w-64 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Subtotal:</span>
            <span className="font-medium">
              {currency === "USD" ? "$" : "R"}
              {subtotal.toLocaleString(undefined, {
                minimumFractionDigits: currency === "USD" ? 2 : 0,
              })}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
