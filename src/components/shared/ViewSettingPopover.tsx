"use client"

import { Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import type { Table } from "@tanstack/react-table"

interface ViewSettingPopoverProps<TData> {
  table: Table<TData>
}

export function ViewSettingPopover<TData>({
  table,
}: ViewSettingPopoverProps<TData>) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-[30px]">
          <Settings2 className="h-4 w-4 mr-1" />
          View
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56">
        <div className="space-y-2">
          <h4 className="text-sm font-medium mb-3">Toggle columns</h4>
          {table
            .getAllColumns()
            .filter((column) => column.getCanHide())
            .map((column) => (
              <div key={column.id} className="flex items-center space-x-2">
                <Checkbox
                  id={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                />
                <label
                  htmlFor={column.id}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                >
                  {column.id.replace(/([A-Z])/g, " $1").trim()}
                </label>
              </div>
            ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
