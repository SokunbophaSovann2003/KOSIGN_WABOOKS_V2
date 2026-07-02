// Deep-merges a per-locale patch into en/km/ko message files.
// Usage: node scripts/i18n-merge.mjs <patch.json>
// Patch shape: { "en": {...}, "km": {...}, "ko": {...} } (nested objects merged additively)
import fs from "node:fs"
import path from "node:path"

const patchPath = process.argv[2]
if (!patchPath) {
  console.error("Usage: node scripts/i18n-merge.mjs <patch.json>")
  process.exit(1)
}

const patch = JSON.parse(fs.readFileSync(patchPath, "utf8"))
const MSG_DIR = path.resolve("src/messages")

function deepMerge(target, src) {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if (!target[k] || typeof target[k] !== "object") target[k] = {}
      deepMerge(target[k], v)
    } else {
      target[k] = v
    }
  }
  return target
}

for (const locale of ["en", "km", "ko"]) {
  if (!patch[locale]) continue
  const file = path.join(MSG_DIR, `${locale}.json`)
  const data = JSON.parse(fs.readFileSync(file, "utf8"))
  deepMerge(data, patch[locale])
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n")
  console.log(`merged ${Object.keys(patch[locale]).length} top-level key(s) into ${locale}.json`)
}
