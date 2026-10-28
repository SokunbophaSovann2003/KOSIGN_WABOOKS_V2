"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { cn } from "@/lib/utils"

type Tab = "all" | "general" | "import-export" | "others"

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "general", label: "General Tasks" },
  { key: "import-export", label: "Export/Import Documents" },
  { key: "others", label: "Others" },
]

export default function BoardSentPage() {
  const [tab, setTab] = useState<Tab>("all")
  const [search, setSearch] = useState("")

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Sent Board" />

      <button
        type="button"
        className="w-full text-left rounded-md border bg-white px-4 py-3 text-sm text-gray-400 hover:border-gray-300 mb-4 flex items-center justify-between"
      >
        <span>Write a post...</span>
        <span className="text-[11px] border rounded px-1.5 py-0.5 text-gray-500">C</span>
      </button>

      <div className="flex items-center gap-4 mb-4 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "py-1 text-sm font-medium flex items-center gap-2",
              tab === t.key ? "text-gray-900" : "text-gray-500 hover:text-gray-700",
            )}
          >
            <span className={cn(tab === t.key && "font-semibold")}>{t.label}</span>
            <span
              className={cn(
                "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-medium",
                tab === t.key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600",
              )}
            >
              0
            </span>
          </button>
        ))}
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="pl-7 pr-2 h-7 text-xs rounded border border-gray-200 bg-white w-40 focus:outline-none focus:border-blue-400"
          />
        </div>
      </div>

      <div className="rounded-md border bg-white p-12 text-center">
        <div className="mx-auto w-10 h-10 mb-3 text-gray-300">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <p className="text-sm text-gray-700 font-medium">No post yet.</p>
        <p className="text-xs text-gray-500 mt-1">
          Click <span className="font-medium">&quot;Write a post&quot;</span> or press <span className="font-medium">&quot;C&quot;</span> key to start.
        </p>
      </div>
    </div>
  )
}
