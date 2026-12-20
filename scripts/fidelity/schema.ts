// アノテーション（Minecraft の画面を数値化したもの）と、こちらの画面の実測（actual）の型と検証。
// 形式の説明は docs/arch/annotations/README.md。
import type { Rect } from "./png.ts"

const ROLES = [
  "button",
  "slider",
  "toggle",
  "checkbox",
  "text_field",
  "label",
  "heading",
  "section",
  "icon",
  "scrollbar",
  "panel",
  "decor",
  "list",
] as const
type Role = (typeof ROLES)[number]

const STATES = ["normal", "hover", "focus", "disabled", "selected"] as const
type State = (typeof STATES)[number]

export type ElementSpec = {
  id: string
  role: Role
  rect: Rect
  text?: string
  state?: State
}

type Probe = { at: [number, number]; expect: string; note?: string }

export type Annotation = {
  schema_version: 1
  screen: string
  viewport: [number, number]
  source_ref: string
  evidence: "direct" | "indirect"
  elements: ElementSpec[]
  probes: Probe[]
}

export type Actual = {
  screen: string
  viewport: [number, number]
  theme: string
  elements: ElementSpec[]
}

type Bag = Record<string, unknown>
const bag = (value: unknown): Bag =>
  typeof value === "object" && value !== null ? (value as Bag) : {}
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value)

const SCREEN_ID = /^[a-z][a-z0-9_]*$/
const COLOR = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/

function parseRect(value: unknown, at: string, problems: string[]): Rect | undefined {
  const items = list(value)
  if (items.length !== 4 || !items.every(isNumber)) {
    problems.push(`${at}: rect は [x, y, width, height] の数値 4 つ`)
    return undefined
  }
  const [x, y, width, height] = items as Rect
  if (width <= 0 || height <= 0) problems.push(`${at}: rect の幅と高さは正の数`)
  return [x, y, width, height]
}

function parseElements(value: unknown, problems: string[]): ElementSpec[] {
  const elements: ElementSpec[] = []
  const seen = new Set<string>()
  for (const [index, raw] of list(value).entries()) {
    const at = `elements[${index}]`
    const item = bag(raw)
    const id = typeof item.id === "string" ? item.id.trim() : ""
    if (id === "") {
      problems.push(`${at}: id が無い`)
      continue
    }
    if (seen.has(id)) problems.push(`${at}: id が重複している（${id}）`)
    seen.add(id)
    if (!(ROLES as readonly string[]).includes(String(item.role))) {
      problems.push(`${at}: role が知らない値（${String(item.role)}）`)
      continue
    }
    const rect = parseRect(item.rect, at, problems)
    if (!rect) continue
    const spec: ElementSpec = { id, role: item.role as Role, rect }
    if (item.text !== undefined) {
      if (typeof item.text !== "string") problems.push(`${at}: text は文字列`)
      else spec.text = item.text
    }
    if (item.state !== undefined) {
      if (!(STATES as readonly string[]).includes(String(item.state)))
        problems.push(`${at}: state が知らない値（${String(item.state)}）`)
      else spec.state = item.state as State
    }
    elements.push(spec)
  }
  return elements
}

function parseProbes(value: unknown, problems: string[]): Probe[] {
  const probes: Probe[] = []
  for (const [index, raw] of list(value).entries()) {
    const at = `probes[${index}]`
    const item = bag(raw)
    const point = list(item.at)
    if (point.length !== 2 || !point.every(isNumber)) {
      problems.push(`${at}: at は [x, y] の数値 2 つ`)
      continue
    }
    if (typeof item.expect !== "string" || !COLOR.test(item.expect)) {
      problems.push(`${at}: expect は #rrggbb か #rrggbbaa`)
      continue
    }
    const probe: Probe = { at: [point[0] as number, point[1] as number], expect: item.expect }
    if (typeof item.note === "string") probe.note = item.note
    probes.push(probe)
  }
  return probes
}

function parseViewport(value: unknown, problems: string[]): [number, number] | undefined {
  const items = list(value)
  if (items.length !== 2 || !items.every(isNumber) || items.some((item) => (item as number) <= 0)) {
    problems.push("viewport は [幅, 高さ] の正の数 2 つ")
    return undefined
  }
  return [items[0] as number, items[1] as number]
}

/** アノテーション 1 件を検証する。problems が空なら annotation が入る。 */
export function parseAnnotation(
  value: unknown,
  label: string,
): { annotation?: Annotation; problems: string[] } {
  const problems: string[] = []
  const doc = bag(value)
  const push = (message: string) => problems.push(`${label}: ${message}`)
  if (doc.schema_version !== 1) push("schema_version は 1")
  const screen = typeof doc.screen === "string" ? doc.screen : ""
  if (!SCREEN_ID.test(screen)) push(`screen は小文字と _ の ID（${screen || "空"}）`)
  const viewport = parseViewport(doc.viewport, problems)
  if (typeof doc.source_ref !== "string" || doc.source_ref.trim() === "")
    push("source_ref（画像の場所）が無い")
  if (doc.evidence !== "direct" && doc.evidence !== "indirect")
    push("evidence は direct か indirect（1.21.11 の実画面かどうか）")
  const elements = parseElements(doc.elements, problems)
  if (elements.length === 0) push("elements が空")
  const probes = parseProbes(doc.probes, problems)
  if (problems.length > 0 || !viewport) return { problems }
  return {
    annotation: {
      schema_version: 1,
      screen,
      viewport,
      source_ref: String(doc.source_ref),
      evidence: doc.evidence as "direct" | "indirect",
      elements,
      probes,
    },
    problems,
  }
}

/** こちらの画面の実測（actual）を検証する。 */
export function parseActual(
  value: unknown,
  label: string,
): { actual?: Actual; problems: string[] } {
  const problems: string[] = []
  const doc = bag(value)
  const push = (message: string) => problems.push(`${label}: ${message}`)
  const screen = typeof doc.screen === "string" ? doc.screen : ""
  if (!SCREEN_ID.test(screen)) push(`screen は小文字と _ の ID（${screen || "空"}）`)
  const viewport = parseViewport(doc.viewport, problems)
  if (doc.theme !== undefined && typeof doc.theme !== "string") push("theme は文字列")
  const elements = parseElements(doc.elements, problems)
  if (elements.length === 0) push("elements が空")
  if (problems.length > 0 || !viewport) return { problems }
  return {
    actual: {
      screen,
      viewport,
      theme: typeof doc.theme === "string" ? doc.theme : "default",
      elements,
    },
    problems,
  }
}
