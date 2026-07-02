import { Wordmark } from "@/components/shared/Wordmark"
import { cn } from "@/lib/utils"

/**
 * Shared auth-screen layout — borderless, centered column on a plain white
 * page, matching the legacy WABOOKS concept: wordmark at top, an optional
 * blue section title with a divider rule, then the screen content.
 */
export function AuthShell({
  title,
  progress,
  children,
  className,
}: {
  title?: string
  /** 0–1 progress fill rendered on the title rule (for multi-step flows). */
  progress?: number
  children: React.ReactNode
  className?: string
}) {
  const hasProgress = typeof progress === "number"
  return (
    <div className="min-h-screen bg-white px-4 py-16">
      <div className={cn("mx-auto w-full max-w-[440px]", className)}>
        <div className="flex justify-center">
          <Wordmark size="lg" />
        </div>

        {title && (
          <div className="mt-8">
            <h1 className="text-center text-xl font-bold text-[#0069B9]">{title}</h1>
            <div className="mt-3 h-0.5 w-full bg-gray-200">
              {hasProgress && (
                <div
                  className="h-0.5 bg-[#0069B9] transition-all"
                  style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%` }}
                />
              )}
            </div>
          </div>
        )}

        <div className={cn(title ? "mt-8" : "mt-10")}>{children}</div>
      </div>
    </div>
  )
}
