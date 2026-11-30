import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { root } from "./walk.ts"

// 内蔵パック（docs/arch/content）を読み、分割しても壊れていないことを確かめる（ADR-0007）。
const STATUS = new Set(["実装", "保留", "対象外"])
const VERIFY = new Set(["確認済み", "未確認", "後発"])
const TYPES = new Set(["bool", "int", "float", "enum", "keys", "list"])
const SECTIONS = new Set([
  "meta",
  "storage",
  "settings",
  "screens",
  "essential",
  "additions",
  "build_order",
])

type Bag = Record<string, unknown>
const bag = (value: unknown): Bag =>
  typeof value === "object" && value !== null ? (value as Bag) : {}
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const strings = (value: unknown): string[] =>
  list(value).filter((item): item is string => typeof item === "string")

/** 画面の中の rows（直下と sections）を集める。 */
function rowsOf(screen: Bag): string[] {
  const rows = strings(screen.rows)
  for (const section of list(screen.sections)) rows.push(...strings(bag(section).rows))
  return rows
}

/** opens の参照先を集める。 */
function opensOf(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) for (const item of value) opensOf(item, found)
  else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (key === "opens" && typeof child === "string") found.push(child)
      else opensOf(child, found)
    }
  }
  return found
}

/** 設定 1 件の形を確かめる。 */
function checkSetting(id: string, setting: Bag, problems: string[]): void {
  const required =
    setting.type === "list"
      ? ["label", "type", "status", "verify"]
      : ["label", "type", "default", "status", "verify"]
  for (const key of required) {
    if (setting[key] === undefined) problems.push(`${id} に ${key} が無い`)
  }
  if (!STATUS.has(String(setting.status)))
    problems.push(`${id} の status が語彙外: ${String(setting.status)}`)
  if (!VERIFY.has(String(setting.verify)))
    problems.push(`${id} の verify が語彙外: ${String(setting.verify)}`)
  if (!TYPES.has(String(setting.type)))
    problems.push(`${id} の type が語彙外: ${String(setting.type)}`)
  const label = bag(setting.label)
  if (!label.en || !label.ja) problems.push(`${id} の label に en と ja が要る`)

  if (setting.type === "enum") {
    const values = list(setting.values)
    if (values.length === 0) problems.push(`${id} は enum なのに values が無い`)
    else if (!values.includes(setting.default))
      problems.push(`${id} の default が values に無い: ${String(setting.default)}`)
  }
  if (typeof setting.default === "number") {
    if (typeof setting.min === "number" && setting.default < setting.min)
      problems.push(`${id} の default が min 未満`)
    if (typeof setting.max === "number" && setting.default > setting.max)
      problems.push(`${id} の default が max 超`)
  }
}

export function checkContent(base = root): number {
  const dir = join(base, "docs/arch/content")
  const problems: string[] = []
  const packPath = join(dir, "pack.json")
  if (!existsSync(packPath)) {
    console.error("NG: docs/arch/content/pack.json が無い")
    return 1
  }
  const pack = bag(JSON.parse(readFileSync(packPath, "utf8")))
  for (const key of ["id", "name", "version", "api"])
    if (pack[key] === undefined) problems.push(`pack.json に ${key} が無い`)
  if (pack.kind !== "pack") problems.push("pack.json の kind は pack")
  const files = strings(pack.files)
  if (files.length === 0) problems.push("pack.json の files が空")
  const pending = new Set(strings(pack.pending_screens))

  const settings = new Map<string, Bag>()
  const screens = new Map<string, Bag>()
  const additions: Bag[] = []
  let essential: Bag = {}

  for (const file of files) {
    const path = join(dir, file)
    if (!existsSync(path)) {
      problems.push(`pack.json にある ${file} が無い`)
      continue
    }
    let parsed: Bag
    try {
      parsed = bag(Bun.YAML.parse(readFileSync(path, "utf8")))
    } catch (error) {
      problems.push(`${file} を YAML として読めない（${String(error)}）`)
      continue
    }
    for (const key of Object.keys(parsed))
      if (!SECTIONS.has(key)) problems.push(`${file} に知らない節 ${key}`)

    for (const [id, value] of Object.entries(bag(parsed.settings))) {
      if (settings.has(id)) problems.push(`設定 ID が重複: ${id}（${file}）`)
      settings.set(id, bag(value))
    }
    for (const value of list(parsed.screens)) {
      const screen = bag(value)
      const id = String(screen.id ?? "")
      if (!id) {
        problems.push(`${file} に id の無い画面`)
        continue
      }
      if (screens.has(id)) problems.push(`画面 ID が重複: ${id}（${file}）`)
      screens.set(id, screen)
    }
    for (const value of list(parsed.additions)) additions.push(bag(value))
    if (parsed.essential) essential = bag(parsed.essential)
  }

  for (const [id, setting] of settings) checkSetting(id, setting, problems)

  const essentialKeys = new Set(Object.keys(essential).filter((key) => key !== "meta"))
  const targets = new Set<string>([
    ...screens.keys(),
    ...additions.map((item) => String(item.id ?? "")),
  ])
  const resolve = (id: string): boolean =>
    targets.has(id) ||
    (id.startsWith("essential_") && essentialKeys.has(id.slice("essential_".length))) ||
    pending.has(id)

  const entries: Array<[string, Bag]> = [
    ...screens,
    ...additions.map((item) => [String(item.id ?? ""), item] as [string, Bag]),
  ]
  for (const [id, screen] of entries) {
    for (const row of rowsOf(screen))
      if (!settings.has(row)) problems.push(`${id} の rows が知らない設定を指す: ${row}`)
    for (const target of opensOf(screen))
      if (!resolve(target)) problems.push(`${id} の opens が解決できない: ${target}`)
  }

  if (problems.length > 0) {
    for (const problem of problems.slice(0, 30)) console.error(`NG: ${problem}`)
    if (problems.length > 30) console.error(`NG: ...ほか ${problems.length - 30} 件`)
    return 1
  }
  console.log(
    `OK: 内容 ${settings.size} 設定 / ${screens.size} 画面 / ${additions.length} 追加 / ${files.length} ファイル`,
  )
  return 0
}

if (import.meta.main) process.exit(checkContent())
