// 撮ったスクリーンショットから、バニラの部品（主に 200×20 のボタン）の矩形の候補を出す。
// アノテーションを手で 0 から書かずに済ませるための下書き用。数値の正は人が見て決める。
// 手順は docs/ops/MENU_CAPTURE_KIT.md §6、形式は docs/arch/annotations/README.md。
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, relative } from "node:path"
import { root } from "../walk.ts"
import { decodePng, type Rect, type RgbaImage, sampleColor } from "./png.ts"

/** バニラの GUI の寸法（GUI Scale 1）。theme.default.json の実測値と揃えている。 */
const TEMPLATES: Array<{ role: string; width: number; height: number }> = [
  { role: "button", width: 200, height: 20 },
  { role: "button", width: 150, height: 20 },
  { role: "button", width: 120, height: 20 },
  { role: "checkbox", width: 20, height: 20 },
]

const luma = (image: RgbaImage, x: number, y: number): number => {
  const at = (y * image.width + x) * 4
  return Math.round(
    0.2126 * image.data[at] + 0.7152 * image.data[at + 1] + 0.0722 * image.data[at + 2],
  )
}

const hex = (rgb: [number, number, number]): string =>
  `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`

/**
 * 枠の色。バニラの枠は **黒 `#000000` か白 `#ffffff`**（ホバー）で、PNG なのでにじまない。
 * ワールドの暗い部分（空・草・雲）を枠と取り違えないよう、厳しく見る。
 */
const isEdge = (image: RgbaImage, x: number, y: number): boolean => {
  const at = (y * image.width + x) * 4
  const [red, green, blue] = [image.data[at], image.data[at + 1], image.data[at + 2]]
  const black = red <= 20 && green <= 20 && blue <= 20
  const white = red >= 235 && green >= 235 && blue >= 235
  return black || white
}

/** 中身の代表色（中央値を近似: 明るさの中央の画素を採る）。 */
function bodyColor(image: RgbaImage, rect: Rect): [number, number, number] {
  const [left, top, width, height] = rect
  const samples: Array<{ l: number; rgb: [number, number, number] }> = []
  for (let y = top + 4; y < top + height - 4; y += 2) {
    for (let x = left + 4; x < left + width - 4; x += 2) {
      const at = (y * image.width + x) * 4
      samples.push({
        l: luma(image, x, y),
        rgb: [image.data[at], image.data[at + 1], image.data[at + 2]],
      })
    }
  }
  samples.sort((a, b) => a.l - b.l)
  return samples[Math.floor(samples.length / 2)]?.rgb ?? [0, 0, 0]
}

/** 中身が塗りつぶしに見えるか（単色に近い）。文字や影が混ざっても通るように割合で見る。 */
function looksSolid(image: RgbaImage, rect: Rect): boolean {
  const base = bodyColor(image, rect)
  const [left, top, width, height] = rect
  let total = 0
  let near = 0
  for (let y = top + 3; y < top + height - 3; y += 2) {
    for (let x = left + 3; x < left + width - 3; x += 2) {
      const at = (y * image.width + x) * 4
      const distance = Math.max(
        Math.abs(image.data[at] - base[0]),
        Math.abs(image.data[at + 1] - base[1]),
        Math.abs(image.data[at + 2] - base[2]),
      )
      total += 1
      if (distance <= 12) near += 1
    }
  }
  const body = 0.2126 * base[0] + 0.7152 * base[1] + 0.0722 * base[2]
  // 中身が黒一色（枠だけの穴）や白一色（背景の空）は部品とみなさない。
  if (body < 30 || body > 245) return false
  return total > 0 && near / total >= 0.55
}

/** 四辺が枠で囲われているか。 */
function hasFrame(image: RgbaImage, rect: Rect): boolean {
  const [left, top, width, height] = rect
  const right = left + width - 1
  const bottom = top + height - 1
  if (!isEdge(image, left, top) || !isEdge(image, right, top)) return false
  if (!isEdge(image, left, bottom) || !isEdge(image, right, bottom)) return false
  let edges = 0
  let all = 0
  for (let x = left; x <= right; x += 1) {
    for (const y of [top, bottom]) {
      all += 1
      if (isEdge(image, x, y)) edges += 1
    }
  }
  for (let y = top; y <= bottom; y += 1) {
    for (const x of [left, right]) {
      all += 1
      if (isEdge(image, x, y)) edges += 1
    }
  }
  return edges / all >= 0.95
}

const overlaps = (a: Rect, b: Rect): boolean =>
  a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]

export type Candidate = { rect: Rect; role: string; fill: string; border: string }

/** 画像から部品の候補を探す。テンプレートの寸法で走査し、重なりは大きいほうを残す。 */
export function detectWidgets(image: RgbaImage, guiScale = 1): Candidate[] {
  const found: Candidate[] = []
  for (const template of TEMPLATES) {
    const width = template.width * guiScale
    const height = template.height * guiScale
    for (let top = 0; top + height <= image.height; top += 1) {
      for (let left = 0; left + width <= image.width; left += 1) {
        if (!isEdge(image, left, top) || !isEdge(image, left + width - 1, top)) continue
        if (!isEdge(image, left, top + height - 1)) continue
        if (!isEdge(image, left + width - 1, top + height - 1)) continue
        const rect: Rect = [left, top, width, height]
        if (found.some((candidate) => overlaps(candidate.rect, rect))) continue
        if (!hasFrame(image, rect) || !looksSolid(image, rect)) continue
        found.push({
          rect,
          role: template.role,
          fill: hex(bodyColor(image, rect)),
          border: hex(sampleColor(image, left, top + Math.floor(height / 2))),
        })
      }
    }
  }
  found.sort((a, b) => a.rect[1] - b.rect[1] || a.rect[0] - b.rect[0])
  return found
}

/** 候補からアノテーションの下書き（schema_version 1）を作る。id と文字は人が直す。 */
export function draftAnnotation(
  candidates: Candidate[],
  meta: { screen: string; viewport: [number, number]; sourceRef: string },
): string {
  const elements = candidates.map((candidate, index) => ({
    id: `element_${index + 1}`,
    role: candidate.role,
    rect: candidate.rect,
  }))
  const probes = candidates.slice(0, 6).map((candidate) => {
    const [left, top, , height] = candidate.rect
    return {
      at: [left + 8, top + Math.floor(height / 2)],
      expect: candidate.fill,
      note: `element_${candidates.indexOf(candidate) + 1} の塗り`,
    }
  })
  const annotation = {
    schema_version: 1,
    screen: meta.screen,
    viewport: meta.viewport,
    source_ref: meta.sourceRef,
    evidence: "direct",
    elements,
    probes,
  }
  return `${compactArrays(JSON.stringify(annotation, null, 2))}\n`
}

/** 数値だけの配列（rect・viewport・at）は 1 行にまとめる。手で直すときに読みやすい。 */
const compactArrays = (json: string): string =>
  json.replace(
    /\[\s*\n\s*(-?\d+(?:,\s*\n\s*-?\d+)*)\s*\n\s*\]/g,
    (_, inner: string) => `[${inner.split(/,\s*\n\s*/).join(", ")}]`,
  )

function showUsage(): void {
  console.log(
    "使い方: bun scripts/fidelity/annotate.ts <png> [--screen <id>] [--gu 1] [--draft <path>]",
  )
  console.log("  候補の矩形を出すだけなら --screen も --draft も要らない（--json で機械向け）")
}

function main(argv: string[]): number {
  const args = argv.filter((arg) => !arg.startsWith("--"))
  const at = (name: string): string | undefined => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : undefined
  }
  const path = args[0]
  if (!path) {
    showUsage()
    return 1
  }
  const image = decodePng(readFileSync(path))
  const guiScale = Number(at("--gu") ?? 1)
  const candidates = detectWidgets(image, guiScale)
  const screen = at("--screen") ?? path.split("/").pop()?.split("@")[0] ?? "unknown"
  const sourceRef = path.startsWith(`${root}/research-assets/`)
    ? relative(`${root}/research-assets`, path).replaceAll("\\", "/")
    : path
  if (argv.includes("--json")) {
    console.log(JSON.stringify({ viewport: [image.width, image.height], candidates }, null, 2))
    return 0
  }
  console.log(`${path}（${image.width}×${image.height}、GUI Scale ${guiScale}）`)
  console.log(`候補: ${candidates.length} 件（role は寸法からの推測。文字と id は人が直す）`)
  for (const [index, candidate] of candidates.entries()) {
    const [left, top, width, height] = candidate.rect
    console.log(
      `  ${index + 1}. ${candidate.role} [${left}, ${top}, ${width}, ${height}] 枠 ${candidate.border} / 塗り ${candidate.fill}`,
    )
  }
  if (candidates.length === 0)
    console.log("  見つからなかった。GUI Scale と大きさ（1280×720）を確かめる")
  const draftPath = at("--draft")
  if (draftPath) {
    const draft = draftAnnotation(candidates, {
      screen,
      viewport: [image.width, image.height],
      sourceRef,
    })
    mkdirSync(dirname(draftPath), { recursive: true })
    writeFileSync(draftPath, draft)
    console.log(`下書きを書き出した: ${draftPath}`)
  }
  return 0
}

if (import.meta.main) process.exit(main(process.argv.slice(2)))
