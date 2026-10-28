import type { ReactNode } from "react"

interface NamedEmployee {
  nameEn?: { family: string; given: string }
  nameKh?: { family: string; given: string }
}

export function getEmployeeName(e: NamedEmployee): string {
  if (e.nameEn) return `${e.nameEn.given} ${e.nameEn.family}`.trim()
  if (e.nameKh) return `${e.nameKh.given} ${e.nameKh.family}`.trim()
  return ""
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function buildMentionRegex(employees: NamedEmployee[]): RegExp | null {
  const names = employees.map(getEmployeeName).filter(Boolean)
  if (!names.length) return null
  // Longer names first so "Youvita Chan" wins over "Youvita".
  names.sort((a, b) => b.length - a.length)
  return new RegExp(`@(${names.map(escapeRegex).join("|")})`, "g")
}

/** Render `text` with `@<employeeName>` substrings styled as Telegram-like mentions. */
export function renderMentions(text: string, employees: NamedEmployee[]): ReactNode[] {
  const re = buildMentionRegex(employees)
  if (!re) return [text]
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  re.lastIndex = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <span key={m.index} className="text-[#0069B9] font-medium">
        {m[0]}
      </span>,
    )
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
