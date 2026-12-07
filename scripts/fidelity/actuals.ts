// こちらの画面の実測（actuals）を書き出す入口。
//   1. アプリの画面に `data-cw-id` などを付ける（下の COLLECTOR が読む取り決め）
//   2. ブラウザの開発者ツールで採取コードを走らせ、JSON を保存する
//   3. このコマンドで vp に直し、検証して research-assets/actuals/<screen>.json に置く
// 形式と運用は docs/arch/annotations/README.md §4。アプリ本体はまだ無いので、いまは 2 の代わりに手で書いた JSON でも通る。
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { files, root } from "../walk.ts"
import { decodePng } from "./png.ts"
import { type Actual, type ElementSpec, parseActual, parseAnnotation } from "./schema.ts"

const DEFAULT_OUT = join(root, "research-assets/actuals")
const ANNOTATIONS = join(root, "docs/arch/annotations")

/**
 * ブラウザで実行する採取コード。画面の要素の矩形（CSS px）を集めて JSON をクリップボードに入れる。
 * 取り決め: 測る要素に `data-cw-id`（必須）・`data-cw-role`・`data-cw-state`・`data-cw-text`。
 * 画面 ID は `<html data-cw-screen="pause">`、テーマは `<html data-cw-theme="default">`。
 */
const COLLECTOR = `(() => {
  const elements = [...document.querySelectorAll("[data-cw-id]")].map((node) => {
    const box = node.getBoundingClientRect()
    const spec = { id: node.dataset.cwId, role: node.dataset.cwRole, rect: [box.x, box.y, box.width, box.height] }
    if (node.dataset.cwText) spec.text = node.dataset.cwText
    if (node.dataset.cwState) spec.state = node.dataset.cwState
    return spec
  })
  const dump = {
    screen: document.documentElement.dataset.cwScreen || "unknown",
    viewport: [window.innerWidth, window.innerHeight],
    theme: document.documentElement.dataset.cwTheme || "default",
    devicePixelRatio: window.devicePixelRatio,
    elements,
  }
  const json = JSON.stringify(dump, null, 2)
  console.log(json)
  if (typeof copy === "function") copy(json)
  return "JSON をコピーしました（" + elements.length + " 件）"
})()`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const halfVp = (value: number): number => Math.round(value * 2) / 2

/** 採取した生の JSON を、アノテーションと同じ vp の実測に直す。 */
export function normalizeDump(value: unknown): {
  actual?: Actual
  problems: string[]
  dropped: number
} {
  const problems: string[] = []
  const dropped = 0
  if (!isRecord(value)) return { problems: ["採取した JSON がオブジェクトでない"], dropped }
  const dpr = typeof value.devicePixelRatio === "number" ? value.devicePixelRatio : 1
  if (!(dpr > 0))
    problems.push(`devicePixelRatio が ${String(value.devicePixelRatio)}（1 以上にする）`)
  const raw = Array.isArray(value.elements) ? value.elements : []
  if (raw.length === 0) problems.push("elements が空（画面に data-cw-id が付いているか）")
  const elements: ElementSpec[] = []
  let hidden = 0
  for (const entry of raw) {
    if (!isRecord(entry)) {
      problems.push("elements の中にオブジェクトでないものがある")
      continue
    }
    const rect = Array.isArray(entry.rect) ? entry.rect.map(Number) : []
    if (rect.length !== 4 || rect.some((item) => !Number.isFinite(item))) {
      problems.push(`${String(entry.id)}: rect は [x, y, 幅, 高さ] の数値 4 つ`)
      continue
    }
    const [x, y, width, height] = rect.map((item) => halfVp(item / dpr))
    if (width <= 0 || height <= 0) {
      hidden += 1
      continue
    }
    const element: ElementSpec = {
      id: String(entry.id ?? ""),
      role: String(entry.role ?? "panel") as ElementSpec["role"],
      rect: [x, y, width, height],
    }
    if (typeof entry.text === "string") element.text = entry.text
    if (typeof entry.state === "string") element.state = entry.state as ElementSpec["state"]
    elements.push(element)
  }
  // アノテーションと同じ「上から下・左から右」にそろえる（並び順の比較に効く）。
  elements.sort((a, b) => a.rect[1] - b.rect[1] || a.rect[0] - b.rect[0])
  const viewport = Array.isArray(value.viewport)
    ? (value.viewport.map(Number).map(halfVp) as [number, number])
    : [0, 0]
  const parsed = parseActual(
    {
      screen: value.screen,
      viewport,
      theme: value.theme ?? "default",
      elements,
    },
    "actuals",
  )
  return {
    actual: parsed.actual,
    problems: [...problems, ...parsed.problems],
    dropped: hidden,
  }
}

/** 画面 ID に対応するアノテーションを探す（無ければ undefined）。 */
function findAnnotation(
  screen: string,
): { elements: ElementSpec[]; viewport: [number, number] } | undefined {
  if (!existsSync(ANNOTATIONS)) return undefined
  for (const path of files(ANNOTATIONS)) {
    if (!path.endsWith(`/${screen}.json`)) continue
    const parsed = parseAnnotation(JSON.parse(readFileSync(path, "utf8")), path)
    if (parsed.annotation)
      return { elements: parsed.annotation.elements, viewport: parsed.annotation.viewport }
  }
  return undefined
}

/** 数値だけの配列（rect・viewport）は 1 行にまとめる。 */
const compactArrays = (json: string): string =>
  json.replace(
    /\[\s*\n\s*(-?\d+(?:\.\d+)?(?:,\s*\n\s*-?\d+(?:\.\d+)?)*)\s*\n\s*\]/g,
    (_, inner: string) => `[${inner.split(/,\s*\n\s*/).join(", ")}]`,
  )

function report(actual: Actual, dropped: number, out: string): void {
  const place = `${out.replace(`${root}/`, "")}/${actual.screen}.json`
  console.log(
    `OK: ${place} に書いた（要素 ${actual.elements.length} 件、${actual.viewport.join("×")}、テーマ ${actual.theme}）`,
  )
  if (dropped > 0) console.log(`注意: 大きさ 0 の要素 ${dropped} 件を落とした（非表示のもの）`)
  const annotation = findAnnotation(actual.screen)
  if (!annotation) {
    console.log("参考: この画面のアノテーションはまだ無い（基準ができたら L1 から比べられる）")
    return
  }
  const expected = new Set(annotation.elements.map((element) => element.id))
  const seen = new Set(actual.elements.map((element) => element.id))
  const missing = [...expected].filter((id) => !seen.has(id))
  const extra = [...seen].filter((id) => !expected.has(id))
  if (annotation.viewport.join("×") !== actual.viewport.join("×"))
    console.log(
      `注意: 画面の大きさがアノテーション（${annotation.viewport.join("×")}）と違う。1280×720 で測り直す`,
    )
  if (missing.length > 0)
    console.log(`参考: アノテーションにしか無い id ${missing.length} 件（${missing.join(", ")}）`)
  if (extra.length > 0)
    console.log(`参考: 実測にしか無い id ${extra.length} 件（${extra.join(", ")}）`)
  if (missing.length === 0 && extra.length === 0)
    console.log("OK: id はアノテーションと一致（L1 の対象がそろっている）")
}

function showUsage(): void {
  console.log(
    "使い方: bun scripts/fidelity/actuals.ts <採取した json> [--out <dir>] [--png <スクショ>]",
  )
  console.log(
    "       bun scripts/fidelity/actuals.ts --snippet   ブラウザで走らせる採取コードを出す",
  )
}

function main(argv: string[]): number {
  if (argv.includes("--snippet")) {
    console.log(COLLECTOR)
    return 0
  }
  const args = argv.filter((arg) => !arg.startsWith("--"))
  const option = (name: string): string | undefined => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : undefined
  }
  const source = args[0]
  if (!source) {
    showUsage()
    return 1
  }
  let value: unknown
  try {
    value = JSON.parse(readFileSync(source, "utf8"))
  } catch (error) {
    console.error(`NG: ${source}: JSON として読めない（${(error as Error).message}）`)
    return 1
  }
  const { actual, problems, dropped } = normalizeDump(value)
  if (!actual || problems.length > 0) {
    for (const problem of problems) console.error(`NG: ${problem}`)
    return 1
  }
  const out = option("--out") ?? DEFAULT_OUT
  const shot = option("--png")
  // 先にスクショを確かめる（大きさが違うまま書き出すと、あとで L3 が意味を成さない）。
  if (shot) {
    const image = decodePng(readFileSync(shot))
    if (image.width !== actual.viewport[0] || image.height !== actual.viewport[1]) {
      console.error(
        `NG: スクショが ${image.width}×${image.height}。実測の ${actual.viewport.join("×")} と違う（測り直す）`,
      )
      return 1
    }
  }
  const path = join(out, `${actual.screen}.json`)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${compactArrays(JSON.stringify(actual, null, 2))}\n`)
  report(actual, dropped, out)
  if (shot) {
    copyFileSync(shot, join(out, `${actual.screen}.png`))
    console.log(`OK: スクショを ${out.replace(`${root}/`, "")}/${actual.screen}.png に置いた`)
  }
  return 0
}

if (import.meta.main) process.exit(main(process.argv.slice(2)))
