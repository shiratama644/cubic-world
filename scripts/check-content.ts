import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { root } from "./walk.ts"

// 内蔵パック（docs/arch/content）を読み、分割しても壊れていないことを確かめる（ADR-0007）。
// 画面の形（columns / fill / slot / span）は ADR-0008 のパック形式に従う。
const STATUS = new Set(["実装", "保留", "対象外"])
const VERIFY = new Set(["確認済み", "未確認", "後発"])
const TYPES = new Set(["bool", "int", "float", "enum", "keys", "list"])
const SLOTS = new Set(["top", "main", "footer", "overlay-left", "overlay-right"])
const FILLS = new Set(["row", "column"])
const SECTIONS = new Set([
  "meta",
  "storage",
  "settings",
  "screens",
  "essential",
  "additions",
  "build_order",
])
const SCREEN_KEYS = new Set([
  "id",
  "name",
  "when",
  "columns",
  "fill",
  "layout",
  "sections",
  "rows",
  "buttons",
  "notes",
  "verify",
  "source",
  "reason",
])
const ADDITION_KEYS = new Set([...SCREEN_KEYS, "parent", "label", "opens", "status"])
const SECTION_KEYS = new Set(["id", "name", "rows"])
const BUTTON_KEYS = new Set([
  "id",
  "label",
  "opens",
  "status",
  "reason",
  "verify",
  "kind",
  "slot",
  "span",
])
const ROW_KEYS = new Set(["id", "slot", "span"])

type Bag = Record<string, unknown>
const bag = (value: unknown): Bag =>
  typeof value === "object" && value !== null ? (value as Bag) : {}
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const strings = (value: unknown): string[] =>
  list(value).filter((item): item is string => typeof item === "string")

/** rows の 1 要素から設定 ID を取り出す（文字列か { id, ... }）。 */
const rowId = (row: unknown): string | undefined => {
  if (typeof row === "string") return row
  const id = bag(row).id
  return typeof id === "string" ? id : undefined
}

/** 画面の中の rows（直下と sections）を集める。 */
function rowsOf(screen: Bag): string[] {
  const ids = list(screen.rows).map(rowId)
  for (const section of list(screen.sections)) ids.push(...list(bag(section).rows).map(rowId))
  return ids.filter((id): id is string => typeof id === "string")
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
  checkLabel(id, setting.label, problems)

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

/** label はインライン（en と ja）か翻訳キーの文字列（ADR-0010）。 */
function checkLabel(where: string, value: unknown, problems: string[]): void {
  if (typeof value === "string") {
    if (!/^[a-z0-9_-]{2,32}:[a-z0-9_./-]{1,64}$/.test(value))
      problems.push(`${where} の label が翻訳キーの形でない: ${value}`)
    return
  }
  const label = bag(value)
  if (!label.en || !label.ja)
    problems.push(`${where} の label に en と ja が要る（キー参照なら文字列で書く）`)
}

/** slot と span が決めた語彙・列数に収まっているか。 */
function checkPlacement(where: string, columns: number, item: Bag, problems: string[]): void {
  const { slot, span } = item
  if (slot !== undefined && (typeof slot !== "string" || !SLOTS.has(slot)))
    problems.push(`${where} の slot が語彙外: ${String(slot)}`)
  if (span !== undefined) {
    if (typeof span !== "number" || !Number.isInteger(span) || span < 1 || span > columns)
      problems.push(`${where} の span は 1〜${columns}: ${String(span)}`)
  }
}

/** 画面 1 つの形を確かめる（知らないキー・配置の語彙・ボタンの必須項目）。 */
function checkScreen(id: string, screen: Bag, allowed: Set<string>, problems: string[]): void {
  for (const key of Object.keys(screen))
    if (!allowed.has(key)) problems.push(`${id} に知らないキー ${key}`)
  const declared = screen.columns
  if (declared !== undefined && declared !== 1 && declared !== 2)
    problems.push(`${id} の columns は 1 か 2: ${String(declared)}`)
  const columns = declared === 2 ? 2 : 1
  if (screen.fill !== undefined && !FILLS.has(String(screen.fill)))
    problems.push(`${id} の fill が語彙外: ${String(screen.fill)}`)

  if (screen.name !== undefined) checkLabel(id, screen.name, problems)

  const sections = list(screen.sections)
  if (sections.length > 0 && columns !== 1)
    problems.push(`${id} は sections を持つので columns は 1（区切りは 1 列）`)
  for (const value of sections) {
    const section = bag(value)
    for (const key of Object.keys(section))
      if (!SECTION_KEYS.has(key)) problems.push(`${id} の sections に知らないキー ${key}`)
    if (typeof section.id !== "string") problems.push(`${id} の sections に id の無い区切り`)
  }

  for (const row of list(screen.rows)) {
    if (typeof row === "string") continue
    const item = bag(row)
    for (const key of Object.keys(item))
      if (!ROW_KEYS.has(key)) problems.push(`${id} の rows に知らないキー ${key}`)
    if (typeof item.id !== "string") problems.push(`${id} の rows に id の無い要素`)
    checkPlacement(`${id} の行 ${String(item.id)}`, columns, item, problems)
  }

  for (const value of list(screen.buttons)) {
    const button = bag(value)
    const where = `${id} のボタン ${String(button.id)}`
    for (const key of Object.keys(button))
      if (!BUTTON_KEYS.has(key)) problems.push(`${id} の buttons に知らないキー ${key}`)
    if (typeof button.id !== "string" || !button.id) problems.push(`${id} の buttons に id が無い`)
    checkLabel(where, button.label, problems)
    if (button.status !== undefined && !STATUS.has(String(button.status)))
      problems.push(`${where} の status が語彙外: ${String(button.status)}`)
    if (button.verify !== undefined && !VERIFY.has(String(button.verify)))
      problems.push(`${where} の verify が語彙外: ${String(button.verify)}`)
    checkPlacement(where, columns, button, problems)
  }
}

/** API の版は SemVer の範囲で、v1 系だけを受ける（ADR-0013）。 */
function checkApi(value: unknown, problems: string[]): void {
  if (typeof value !== "string" || !/^\^?1\.\d+(\.\d+)?$/.test(value))
    problems.push(`api_compatibility は ^1.x の形で書く: ${String(value)}`)
}

/** 保存のキーと版の持ち方を確かめる（ADR-0009）。 */
function checkStorage(storage: Bag, problems: string[]): void {
  const shape = /^[a-z0-9_-]{2,32}:[a-z0-9_./-]{1,64}$/
  const keys = bag(storage.keys)
  for (const name of ["settings", "layout"]) {
    const key = keys[name]
    if (typeof key !== "string" || !shape.test(key))
      problems.push(`storage.keys.${name} が namespace:store の形でない: ${String(key)}`)
    else if (/\.v\d+$/.test(key))
      problems.push(`storage.keys.${name} に版を入れない（JSON の version で持つ）: ${key}`)
  }
  if (typeof storage.version !== "number") problems.push("storage.version は数値で持つ")
  if (storage.version_field !== "version") problems.push("storage.version_field は version")
}

/**
 * 同じ階層で同じキーが 2 回出ていないかを見る。
 * Bun.YAML は重複を後勝ちで捨てるので、書いた項目が黙って消えるのを防ぐ。
 */
function checkDuplicateKeys(file: string, text: string, problems: string[]): void {
  const scopes: Array<{ indent: number; keys: Set<string> }> = []
  for (const [index, raw] of text.split("\n").entries()) {
    const content = raw.trim()
    if (!content || content.startsWith("#") || content.startsWith("- {")) continue
    const isItem = content.startsWith("- ")
    const indent = raw.length - raw.trimStart().length + (isItem ? 2 : 0)
    const key = /^([A-Za-z_][A-Za-z0-9_]*):(\s|$)/.exec(isItem ? content.slice(2).trim() : content)
    // 新しい - 項目は常に別のマッピング。それ以外は深い階層だけを閉じる。
    const closes = (scope: { indent: number }): boolean =>
      isItem ? scope.indent >= indent : scope.indent > indent
    while (scopes.length > 0 && closes(scopes[scopes.length - 1])) scopes.pop()
    if (!key) {
      if (isItem) scopes.push({ indent, keys: new Set() })
      continue
    }
    const top = scopes[scopes.length - 1]
    if (!top || top.indent < indent) {
      scopes.push({ indent, keys: new Set([key[1]]) })
      continue
    }
    if (top.keys.has(key[1]))
      problems.push(`${file}:${index + 1} で ${key[1]} が同じ階層に重複している`)
    top.keys.add(key[1])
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
  for (const key of ["schema_version", "id", "name", "version", "api_compatibility", "mod_type"])
    if (pack[key] === undefined) problems.push(`pack.json に ${key} が無い`)
  if (pack.mod_type !== "data")
    problems.push("pack.json の mod_type は data（内蔵パックはコードを持たない）")
  checkApi(pack.api_compatibility, problems)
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
    const text = readFileSync(path, "utf8")
    checkDuplicateKeys(file, text, problems)
    let parsed: Bag
    try {
      parsed = bag(Bun.YAML.parse(text))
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
    if (parsed.storage) checkStorage(bag(parsed.storage), problems)
    for (const value of list(parsed.additions)) additions.push(bag(value))
    if (parsed.essential) essential = bag(parsed.essential)
  }

  for (const [id, setting] of settings) checkSetting(id, setting, problems)
  for (const [id, screen] of screens) checkScreen(id, screen, SCREEN_KEYS, problems)
  for (const addition of additions)
    checkScreen(String(addition.id ?? ""), addition, ADDITION_KEYS, problems)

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
