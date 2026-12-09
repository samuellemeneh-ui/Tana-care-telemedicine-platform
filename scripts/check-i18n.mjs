import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const CONFIG_PATH = path.join(ROOT, "i18n", "config.ts")
const MESSAGES_DIR = path.join(ROOT, "messages")

function readLocalesFromConfig() {
  const src = fs.readFileSync(CONFIG_PATH, "utf8")
  const match = src.match(/export const LOCALES = \[([^\]]+)\]/)
  if (!match) {
    throw new Error("Could not parse LOCALES from i18n/config.ts")
  }
  return Array.from(match[1].matchAll(/["']([^"']+)["']/g)).map((m) => m[1])
}

function flattenKeys(obj, prefix = "") {
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flattenKeys(v, key))
    } else {
      out[key] = v
    }
  }
  return out
}

function extractPlaceholders(str) {
  if (typeof str !== "string") return []
  const names = new Set()
  const simpleMatches = str.matchAll(/\{([a-zA-Z0-9_]+)(?:,|\})/g)
  for (const m of simpleMatches) {
    names.add(m[1])
  }
  return Array.from(names).sort()
}

function walkTsxFiles(dir, files = []) {
  if (!fs.existsSync(dir)) return files
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkTsxFiles(full, files)
    } else if (entry.isFile() && entry.name.endsWith(".tsx")) {
      files.push(full)
    }
  }
  return files
}

function checkHardcodedUiText() {
  const tsxFiles = [...walkTsxFiles(path.join(ROOT, "app")), ...walkTsxFiles(path.join(ROOT, "components"))]
  const issues = []

  // Matches obvious hardcoded English UI attributes like placeholder="Search..." or aria-label="Open menu"
  const attrRegex = /\b(placeholder|aria-label|title)=["']([A-Za-z][^"']{2,})["']/g
  // Matches JSX text lines containing 2+ English words directly between tags (e.g. >Find a Doctor<)
  const jsxTextRegex = />\s*([A-Z][a-z]+(?:\s+[A-Za-z][a-zA-Z0-9'’.-]+){1,})\s*</g

  for (const file of tsxFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/")
    if (rel === "components/illustrations.tsx") continue

    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/)
    lines.forEach((line, idx) => {
      if (line.includes("i18n-ignore")) return
      const trimmed = line.trim()
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) return

      for (const m of line.matchAll(attrRegex)) {
        // Allow phone/format placeholders like "+251 ..." or CSS/non-UI attrs
        if (m[2].startsWith("+")) continue
        issues.push(`${rel}:${idx + 1}: hardcoded attribute ${m[1]}="${m[2]}"`)
      }

      for (const m of line.matchAll(jsxTextRegex)) {
        issues.push(`${rel}:${idx + 1}: hardcoded JSX text "${m[1]}"`)
      }
    })
  }

  return issues
}

function main() {
  const locales = readLocalesFromConfig()
  const basePath = path.join(MESSAGES_DIR, "en.json")
  if (!fs.existsSync(basePath)) {
    console.error("Missing base translation file: messages/en.json")
    process.exit(1)
  }

  const baseFlat = flattenKeys(JSON.parse(fs.readFileSync(basePath, "utf8")))
  const baseKeys = Object.keys(baseFlat)
  let failed = false

  for (const locale of locales) {
    const filePath = path.join(MESSAGES_DIR, `${locale}.json`)
    if (!fs.existsSync(filePath)) {
      console.error(`[i18n:check] Missing locale file: messages/${locale}.json`)
      failed = true
      continue
    }

    const localeFlat = flattenKeys(JSON.parse(fs.readFileSync(filePath, "utf8")))
    const localeKeys = Object.keys(localeFlat)

    const missing = baseKeys.filter((k) => !(k in localeFlat))
    const extra = localeKeys.filter((k) => !(k in baseFlat))
    const empty = localeKeys.filter((k) => typeof localeFlat[k] === "string" && localeFlat[k].trim() === "")

    if (missing.length > 0) {
      console.error(`[i18n:check] ${locale}.json is missing ${missing.length} key(s):\n  - ${missing.join("\n  - ")}`)
      failed = true
    }
    if (extra.length > 0) {
      console.error(`[i18n:check] ${locale}.json has ${extra.length} extra/unused key(s):\n  - ${extra.join("\n  - ")}`)
      failed = true
    }
    if (empty.length > 0) {
      console.error(`[i18n:check] ${locale}.json has empty string(s):\n  - ${empty.join("\n  - ")}`)
      failed = true
    }

    for (const key of baseKeys) {
      if (!(key in localeFlat)) continue
      const expectedVars = extractPlaceholders(baseFlat[key])
      const actualVars = extractPlaceholders(localeFlat[key])
      if (JSON.stringify(expectedVars) !== JSON.stringify(actualVars)) {
        console.error(
          `[i18n:check] ${locale}.json placeholder mismatch at "${key}": expected [${expectedVars.join(", ")}], got [${actualVars.join(", ")}]`,
        )
        failed = true
      }
    }
  }

  const hardcodedIssues = checkHardcodedUiText()
  if (hardcodedIssues.length > 0) {
    console.error(`[i18n:check] Found ${hardcodedIssues.length} hardcoded UI string(s):\n  - ${hardcodedIssues.join("\n  - ")}`)
    failed = true
  }

  if (failed) {
    process.exit(1)
  }

  console.log(
    `[i18n:check] OK: ${locales.length} locales (${locales.join(", ")}) verified with ${baseKeys.length} keys each and 0 hardcoded UI strings.`,
  )
}

main()
