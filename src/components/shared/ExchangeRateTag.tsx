"use client"

import { useState, useEffect } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Pencil, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"

const DEFAULT_RATE = 4026

interface ExchangeRateTagProps {
  rate: number
  onChange?: (rate: number) => void
  defaultRate?: number
}

export function ExchangeRateTag({ rate, onChange, defaultRate = DEFAULT_RATE }: ExchangeRateTagProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(String(rate))

  useEffect(() => {
    setDraft(String(rate))
  }, [rate])

  const readOnly = !onChange

  const body = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-gray-500 bg-gray-100 rounded-full px-2.5 py-1",
        !readOnly && "cursor-pointer hover:bg-gray-200 transition-colors"
      )}
    >
      1 USD 🇺🇸 = {rate.toLocaleString()} KHR 🇰🇭
      {!readOnly && <Pencil className="h-3 w-3 text-gray-400" />}
    </span>
  )

  if (readOnly) return body

  const handleSave = () => {
    const parsed = Number(draft)
    if (!Number.isFinite(parsed) || parsed <= 0) return
    onChange?.(parsed)
    setOpen(false)
  }

  const handleReset = () => {
    setDraft(String(defaultRate))
    onChange?.(defaultRate)
    setOpen(false)
  }

  const isDefault = rate === defaultRate

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="inline-flex items-center">{body}</button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="start">
        <div className="space-y-3">
          <div>
            <p className="text-sm font-semibold">Edit Exchange Rate</p>
            <p className="text-xs text-gray-500">1 USD equals how many KHR</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rate" className="text-xs">Rate (KHR per USD)</Label>
            <Input
              id="rate"
              type="number"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSave() }}
              min={1}
              step="0.01"
              className="h-[30px]"
              autoFocus
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-gray-500 hover:text-gray-700 h-[30px] px-2"
              onClick={handleReset}
              disabled={isDefault && Number(draft) === defaultRate}
              title={`Reset to default (${defaultRate.toLocaleString()} KHR)`}
            >
              <RotateCcw className="h-3 w-3 mr-1" /> Default
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setDraft(String(rate)); setOpen(false) }}>
                Cancel
              </Button>
              <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>
                Save
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
