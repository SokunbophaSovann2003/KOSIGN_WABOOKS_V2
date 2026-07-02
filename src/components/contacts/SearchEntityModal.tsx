"use client"

import { useState, useRef, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Maximize2, Minimize2, Loader2 } from "lucide-react"
import { searchMoCCompanies } from "@/lib/api/moc"
import type { MoCCompany } from "@/types/moc.types"
import { cn } from "@/lib/utils"

interface SearchEntityModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (company: MoCCompany) => void
}

export function SearchEntityModal({
  isOpen,
  onClose,
  onConfirm,
}: SearchEntityModalProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<MoCCompany[]>([])
  const [selectedCompany, setSelectedCompany] = useState<MoCCompany | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setQuery("")
      setResults([])
      setSelectedCompany(null)
      setIsLoading(false)
      setHasSearched(false)
      setError(null)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  async function handleSearch() {
    if (!query.trim()) {
      setError("Company name is required")
      return
    }
    setError(null)
    setIsLoading(true)
    setSelectedCompany(null)
    try {
      const data = await searchMoCCompanies(query)
      setResults(data)
      setHasSearched(true)
    } catch {
      setError("Search failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault()
      handleSearch()
    }
  }

  function handleConfirm() {
    if (selectedCompany) {
      onConfirm(selectedCompany)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(
          "overflow-hidden flex flex-col",
          isMaximized
            ? "max-w-[95vw] h-[95vh]"
            : "max-w-3xl max-h-[80vh]"
        )}
      >
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle>Search Entity</DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-[30px] w-7"
              onClick={() => setIsMaximized(!isMaximized)}
            >
              {isMaximized ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </DialogHeader>

        {/* MoC Branding Bar */}
        <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-600 to-red-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              MoC
            </div>
            <div>
              <p className="font-bold text-gray-800 font-khmer">
                ក្រសួងពាណិជ្ជកម្ម
              </p>
              <p className="text-sm text-gray-500">Ministry of Commerce</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
              Company Name
              <span className="text-red-500 ml-0.5">*</span>
            </label>
            <div className="relative">
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setError(null)
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search..."
                className={cn("w-56 h-[30px]", error && "border-red-500")}
                disabled={isLoading}
              />
              {error && (
                <p className="absolute text-[10px] text-red-500 mt-0.5">
                  {error}
                </p>
              )}
            </div>
            <Button
              size="sm"
              className="bg-[#0069B9] hover:bg-[#0057A0] h-[30px] !text-white hover:!text-white"
              onClick={handleSearch}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-1" />
              )}
              Search
            </Button>
          </div>
        </div>

        {/* Results Table */}
        <div className="flex-1 overflow-y-auto border rounded-md min-h-[200px]">
          {isLoading ? (
            <div className="flex items-center justify-center h-full min-h-[200px]">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
          ) : hasSearched && results.length === 0 ? (
            <div className="flex items-center justify-center h-full min-h-[200px] text-gray-400 text-sm">
              No contacts found.
            </div>
          ) : !hasSearched ? (
            <div className="flex items-center justify-center h-full min-h-[200px] text-gray-400 text-sm">
              Enter a company name and click Search.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead className="min-w-[250px]">
                    Business Name
                  </TableHead>
                  <TableHead className="min-w-[180px]">Address</TableHead>
                  <TableHead className="min-w-[140px]">
                    Entity Type
                  </TableHead>
                  <TableHead className="w-[110px]">
                    Registered Date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((company) => {
                  const isSelected = selectedCompany?.id === company.id
                  return (
                    <TableRow
                      key={company.id}
                      className={cn(
                        "cursor-pointer transition-colors duration-150",
                        isSelected
                          ? "bg-blue-50 border-l-2 border-l-blue-500"
                          : "hover:bg-gray-50"
                      )}
                      onClick={() => setSelectedCompany(company)}
                    >
                      <TableCell className="text-center">
                        <div
                          className={cn(
                            "h-4 w-4 rounded-full border-2 mx-auto flex items-center justify-center",
                            isSelected
                              ? "border-blue-500"
                              : "border-gray-300"
                          )}
                        >
                          {isSelected && (
                            <div className="h-2 w-2 rounded-full bg-blue-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div
                          className="text-sm text-blue-600 truncate max-w-[250px]"
                          title={`${company.businessNameKh} / ${company.businessNameEn}`}
                        >
                          <span className="font-khmer">
                            {company.businessNameKh}
                          </span>
                          {" / "}
                          {company.businessNameEn}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className="text-sm text-gray-600 truncate block max-w-[180px]"
                          title={company.address}
                        >
                          {company.address}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {company.entityType}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {company.registeredDate}
                        </span>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>

        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={handleConfirm}
            disabled={!selectedCompany}
          >
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
