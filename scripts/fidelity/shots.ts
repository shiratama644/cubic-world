// 撮影キットの検査。research-assets/1.21.11 の画像が規約どおりかを確かめ、足りない撮影を並べる。
// 画像は Git に入れないので、この検査は「手元にあるときだけ」意味を持つ（無ければ 0 で終わる）。
// 撮影の手順は docs/ops/MENU_CAPTURE_KIT.md。
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { files, root } from "../walk.ts"
import { decodePng } from "./png.ts"

const DEFAULT_DIR = join(root, "research-assets/1.21.11")
/** 正は 1280×720。1920×1080 も受ける（同じ 16:9）。 */
const VIEWPORTS: Array<[number, number]> = [
  [1280, 720],
  [1920, 1080],
]

/** 第 1 段で必ず撮る画面と状態。足りないものは「次の撮影」として並べる。 */
const REQUIRED = [
  {
    screen: "title",
    states: ["normal", "hover"],
    hint: "タイトル画面を開く",
  },
  {
    screen: "pause",
    states: ["normal", "hover"],
    hint: "ワールドに入って Esc",
  },
  { screen: "options", states: ["normal"], hint: "Esc → `Options...`" },
  { screen: "options_video", states: ["normal"], hint: "`Options...` → `Video Settings...`" },
]

/** 第 1 段のあとに足す画面（無くても失敗にしない）。 */
const LATER = [
  "options_sounds",
  "options_controls",
  "options_mouse",
  "options_keybinds",
  "options_language",
  "options_chat",
  "options_accessibility",
  "options_skin",
  "world_select",
  "create_world",
]

const STATES = /^(normal|hover|focus|disabled|selected|scroll-\d+|key-wait|dialog-[a-z0-9-]+)$/
const PATTERN =
  /^(?<screen>[a-z][a-z0-9_]*)@gu(?<gui>\d+)-(?<width>\d+)x(?<height>\d+)(?:-(?<state>[a-z][a-z0-9-]*))?\.png$/

export type Shot = {
  file: string
  screen: string
  state: string
  guiScale: number
  size: [number, number]
}

type Report = { problems: string[]; warnings: string[]; shots: Shot[]; missing: string[] }

/** ファイル名から画面・状態・GUI Scale・大きさを読む。規約に合わなければ null。 */
export function parseShotName(name: string): Shot | null {
  const groups = PATTERN.exec(name)?.groups
  if (!groups) return null
  const state = groups.state ?? "normal"
  if (!STATES.test(state)) return null
  return {
    file: name,
    screen: groups.screen,
    state,
    guiScale: Number(groups.gui),
    size: [Number(groups.width), Number(groups.height)],
  }
}

/** 撮るべきファイル名（`<screen>@gu1-1280x720[-<状態>].png`）。 */
export function expectedNames(): string[] {
  const names: string[] = []
  for (const entry of REQUIRED) {
    for (const state of entry.states)
      names.push(`${entry.screen}@gu1-1280x720${state === "normal" ? "" : `-${state}`}.png`)
  }
  return names
}

type MetaEntry = {
  file?: string
  instance?: string
  mods?: unknown
  screen?: string
  game_version?: string | null
  evidence?: string
  gui_scale?: number
  viewport?: [number, number]
  device_pixel_ratio?: number
}

/** `_meta.json`（配列、または `{ "shots": [...] }`）を読む。壊れていたら problems に積む。 */
function loadMeta(dir: string, report: Report): Map<string, MetaEntry> {
  const path = join(dir, "_meta.json")
  const entries = new Map<string, MetaEntry>()
  if (!existsSync(path)) {
    report.warnings.push(
      "`_meta.json` が無い。撮影日・版・GUI Scale を残せない（`MENU_CAPTURE_KIT.md` §3 の形で足す）",
    )
    return entries
  }
  try {
    const value = JSON.parse(readFileSync(path, "utf8")) as MetaEntry[] | { shots?: MetaEntry[] }
    const list = Array.isArray(value) ? value : (value.shots ?? [])
    for (const entry of list) if (typeof entry.file === "string") entries.set(entry.file, entry)
  } catch (error) {
    report.problems.push(`_meta.json が JSON として読めない（${(error as Error).message}）`)
  }
  return entries
}

/** 画像そのものを開いて、名前とメタデータの大きさが合っているかを見る。 */
function checkImage(dir: string, shot: Shot, report: Report): void {
  let width = 0
  let height = 0
  try {
    const image = decodePng(readFileSync(join(dir, shot.file)))
    width = image.width
    height = image.height
  } catch (error) {
    report.problems.push(`${shot.file}: 画像として読めない（${(error as Error).message}）`)
    return
  }
  if (width !== shot.size[0] || height !== shot.size[1])
    report.problems.push(
      `${shot.file}: 名前は ${shot.size.join("×")} だが画像は ${width}×${height}（撮り直す）`,
    )
  if (!VIEWPORTS.some(([w, h]) => w === width && h === height))
    report.warnings.push(
      `${shot.file}: ${width}×${height} は基準の 1280×720 でも 1920×1080 でもない（余白の位置が変わる）`,
    )
  if (shot.guiScale !== 1)
    report.warnings.push(
      `${shot.file}: GUI Scale ${shot.guiScale}。基準は 1（1px = 1vp。2 だと矩形が半分になる）`,
    )
}

/** `_meta.json` の 1 件が、ファイル名と画像に合っているかを見る。 */
function checkMeta(shot: Shot, entry: MetaEntry | undefined, report: Report): void {
  if (!entry) {
    report.warnings.push(`${shot.file}: \`_meta.json\` に項目が無い`)
    return
  }
  if (entry.viewport && entry.viewport.join("×") !== shot.size.join("×"))
    report.problems.push(
      `${shot.file}: \`_meta.json\` の viewport ${entry.viewport.join("×")} と名前 ${shot.size.join("×")} が違う`,
    )
  if (entry.gui_scale !== undefined && entry.gui_scale !== shot.guiScale)
    report.problems.push(
      `${shot.file}: \`_meta.json\` の gui_scale ${entry.gui_scale} と名前の gu${shot.guiScale} が違う`,
    )
  if (Array.isArray(entry.mods) && entry.mods.length > 0)
    report.warnings.push(
      `${shot.file}: mods が ${entry.mods.length} 件入った状態（${entry.mods.join(", ")}）。基準に使えないのでバニラで撮り直す`,
    )
  else if (entry.instance !== undefined && entry.instance !== "vanilla")
    report.warnings.push(
      `${shot.file}: instance が ${entry.instance}。mods が空か確かめる（Mod Menu・Sodium は画面を変える）`,
    )
  if (entry.game_version !== undefined && entry.game_version !== "1.21.11")
    report.warnings.push(
      `${shot.file}: 版が ${entry.game_version ?? "不明"}。1.21.11 以外は色の裏取りにだけ使い、矩形には使わない`,
    )
  if (entry.device_pixel_ratio !== undefined && entry.device_pixel_ratio !== 1)
    report.warnings.push(
      `${shot.file}: device_pixel_ratio ${entry.device_pixel_ratio}。OS のスケーリングを切って撮り直す`,
    )
}

/** 見つかった画像を 1 枚ずつ確かめる。 */
function collect(dir: string, report: Report): void {
  const pngs = [...files(dir)].filter((path) => path.endsWith(".png"))
  if (pngs.length === 0) return
  const meta = loadMeta(dir, report)
  const seen = new Set<string>()
  for (const path of pngs) {
    const name = path.slice(dir.length + 1).replaceAll("\\", "/")
    const shot = parseShotName(name)
    if (!shot) {
      report.problems.push(
        `${name}: 名前が規約どおりでない（\`<screen>@gu1-1280x720[-<状態>].png\`）`,
      )
      continue
    }
    const key = `${shot.screen}/${shot.state}`
    if (seen.has(key)) report.problems.push(`${name}: ${key} が重複している（同じ状態は 1 枚）`)
    seen.add(key)
    if (!REQUIRED.some((entry) => entry.screen === shot.screen) && !LATER.includes(shot.screen))
      report.warnings.push(`${name}: 未登録の画面 ${shot.screen}（後で足す画面か名前の誤り）`)
    report.shots.push(shot)
    checkImage(dir, shot, report)
    checkMeta(shot, meta.get(shot.file), report)
  }
  report.missing = expectedNames().filter(
    (file) => !report.shots.some((shot) => shot.file === file),
  )
}

function showHuman(dir: string, report: Report): void {
  console.log(`撮影の置き場所: ${dir.replace(`${root}/`, "")}`)
  console.log(`見つかった画像: ${report.shots.length} 枚`)
  for (const shot of report.shots)
    console.log(`  - ${shot.file}（${shot.screen} / ${shot.state} / GUI Scale ${shot.guiScale}）`)
  if (report.missing.length > 0) {
    console.log(`\n足りない撮影: ${report.missing.length} 枚`)
    for (const file of report.missing) {
      const shot = parseShotName(file)
      const entry = REQUIRED.find((candidate) => candidate.screen === shot?.screen)
      const where = entry?.hint ?? ""
      const hover = shot?.state === "hover" ? " → ボタンにホバーして 1 秒待つ" : ""
      console.log(`  - ${file}: ${where}${hover}`)
    }
    console.log("\n手順: docs/ops/MENU_CAPTURE_KIT.md")
  } else if (report.shots.length > 0) {
    console.log(
      "\nOK: 第 1 段の撮影がそろいました。次はアノテーション（docs/arch/annotations/README.md）",
    )
  }
  for (const problem of report.problems) console.error(`NG: ${problem}`)
  for (const warning of report.warnings) console.log(`注意: ${warning}`)
}

function main(argv: string[]): number {
  const at = argv.indexOf("--dir")
  const dir = at >= 0 ? (argv[at + 1] ?? DEFAULT_DIR) : DEFAULT_DIR
  const report: Report = { problems: [], warnings: [], shots: [], missing: expectedNames() }
  const json = argv.includes("--json")
  if (existsSync(dir)) {
    collect(dir, report)
    report.shots.sort((a, b) => a.file.localeCompare(b.file))
  } else if (json) {
    report.warnings.push("撮影フォルダがまだ無い（これから撮る）")
  } else {
    console.log(`撮影フォルダがまだ無い: ${dir.replace(`${root}/`, "")}（これから撮る）`)
    console.log(`撮る枚数: ${report.missing.length} 枚`)
    for (const file of report.missing) console.log(`  - ${file}`)
    console.log("\n手順: docs/ops/MENU_CAPTURE_KIT.md")
    return 0
  }
  if (json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    showHuman(dir, report)
  }
  if (report.problems.length > 0) {
    console.error(`NG: ${report.problems.length} 件（撮り直しが要る）`)
    return 1
  }
  return 0
}

if (import.meta.main) process.exit(main(process.argv.slice(2)))
