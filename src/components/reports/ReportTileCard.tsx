"use client"

import Link from "next/link"

export interface ReportTile {
  href: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  /** Tailwind text-color class for the report glyph, e.g. "text-[#0069B9]" */
  iconColor: string
}

/**
 * Report tile matching the legacy WABOOKS card: a document-thumbnail graphic
 * (colored report glyph + gray text lines) above a title and description.
 * Fixed size 193 × 242 px.
 */
export function ReportTileCard({ href, title, description, icon: Icon, iconColor }: ReportTile) {
  return (
    <Link href={href} className="group block focus:outline-none">
      <div className="flex h-[242px] w-[193px] flex-col rounded-lg border border-gray-200 bg-white p-4 transition-all group-hover:border-[#0069B9] group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-[#0069B9]">
        {/* Document thumbnail */}
        <div className="mb-4 flex h-[78px] w-[60px] flex-col rounded-md border border-gray-200 bg-white p-2 shadow-sm">
          <Icon className={`h-5 w-5 ${iconColor}`} />
          <div className="mt-2 space-y-[5px]">
            <span className="block h-[3px] w-full rounded-full bg-gray-200" />
            <span className="block h-[3px] w-4/5 rounded-full bg-gray-200" />
            <span className="block h-[3px] w-full rounded-full bg-gray-200" />
            <span className="block h-[3px] w-3/5 rounded-full bg-gray-200" />
          </div>
        </div>

        {/* Title */}
        <h3 className="text-[15px] font-bold leading-tight text-gray-800 group-hover:text-[#0069B9]">
          {title}
        </h3>

        {/* Description */}
        <p className="mt-1.5 line-clamp-4 text-[13px] leading-snug text-gray-400">
          {description}
        </p>
      </div>
    </Link>
  )
}
