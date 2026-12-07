// 一致度チェック自身の自己検査。fixtures はここに書く（画像はリポジトリに入れない）。

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { root } from "../walk.ts"
import { normalizeDump } from "./actuals.ts"
import { detectWidgets } from "./annotate.ts"
import { colorDistance, parseColor } from "./color.ts"
import { compareGeometry, compareStructure, textMasks } from "./compare.ts"
import { decodePng, diffImages, encodePng, type RgbaImage, sampleColor } from "./png.ts"
import { renderReport, type ScreenResult } from "./report.ts"
import { type ElementSpec, parseActual, parseAnnotation } from "./schema.ts"
import { expectedNames, parseShotName } from "./shots.ts"

type Outcome = { passed: number; failures: string[]; skipped: string[] }

const element = (id: string, x: number, extra: Partial<ElementSpec> = {}): ElementSpec => ({
  id,
  role: "button",
  rect: [x, 100, 200, 20],
  ...extra,
})

const solid = (
  width: number,
  height: number,
  rgba: [number, number, number, number],
): RgbaImage => {
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i += 1) data.set(rgba, i * 4)
  return { width, height, data }
}

function checkStructure(outcome: Outcome): void {
  const base = [
    element("title", 0, { role: "heading", text: "Video Settings" }),
    element("done", 440),
  ]
  const same = compareStructure(base, structuredClone(base))
  if (!same.ok || same.matchRate !== 1) outcome.failures.push("同じ要素どうしが一致しない")
  else outcome.passed += 1

  const missing = compareStructure(base, [base[0]])
  if (missing.missing.join(",") !== "done") outcome.failures.push("足りない要素を見つけられない")
  else outcome.passed += 1

  const extra = compareStructure(base, [...structuredClone(base), element("ghost", 0)])
  if (extra.extra.join(",") !== "ghost") outcome.failures.push("余分な要素を見つけられない")
  else outcome.passed += 1

  const role = compareStructure(base, [base[0], { ...base[1], role: "slider" }])
  if (role.fieldProblems.map((problem) => problem.field).join(",") !== "role")
    outcome.failures.push("role の違いを見つけられない")
  else outcome.passed += 1

  const state = compareStructure(base, [base[0], { ...base[1], state: "normal" }])
  if (state.fieldProblems.length !== 0) outcome.failures.push("暗黙の normal を差分にしてしまう")
  else outcome.passed += 1

  const text = compareStructure(base, [base[0], base[1]])
  if (text.fieldProblems.length !== 0) outcome.failures.push("text が無い同士を差分にしてしまう")
  else outcome.passed += 1

  const textDiff = compareStructure(base, [{ ...base[0], text: "Video" }, base[1]])
  if (textDiff.fieldProblems[0]?.field !== "text")
    outcome.failures.push("text の違いを見つけられない")
  else outcome.passed += 1

  const swapped = compareStructure(base, [base[1], base[0]])
  if (swapped.orderProblems.length === 0) outcome.failures.push("順序の入れ替わりを見つけられない")
  else outcome.passed += 1

  const masks = textMasks(base)
  if (masks.length !== 1) outcome.failures.push("文字のマスクを作れない")
  else outcome.passed += 1
}

function checkGeometry(outcome: Outcome): void {
  const base = [element("a", 100), element("b", 300)]
  const near = compareGeometry(base, [{ ...base[0], rect: [102, 101, 200, 20] }, base[1]], 2)
  if (near.within !== 2 || near.maxDelta !== 2)
    outcome.failures.push("許容内のずれを合格にできない")
  else outcome.passed += 1

  const far = compareGeometry(base, [{ ...base[0], rect: [105, 100, 200, 20] }, base[1]], 2)
  if (far.within !== 1 || far.maxDelta !== 5) outcome.failures.push("許容外のずれを検出できない")
  else outcome.passed += 1

  const worst = far.worst[0]
  if (worst?.id !== "a") outcome.failures.push("最大のずれを並べ替えられない")
  else outcome.passed += 1
}

function checkColor(outcome: Outcome): void {
  const gray = parseColor("#6f6f6f")
  const other = parseColor("#707070")
  if (!gray || !other) {
    outcome.failures.push("HEX を読めない")
    return
  }
  if (parseColor("#fff")?.join(",") !== "255,255,255") outcome.failures.push("#rgb を読めない")
  else outcome.passed += 1
  if (colorDistance(gray, gray) > 0.001) outcome.failures.push("同じ色の色差が 0 でない")
  else outcome.passed += 1
  if (colorDistance(gray, other) > 2) outcome.failures.push("近い色の色差が大きすぎる")
  else outcome.passed += 1
  if (colorDistance([0, 0, 0], [255, 255, 255]) < 90)
    outcome.failures.push("黒と白の色差が小さすぎる")
  else outcome.passed += 1
}

function checkPng(outcome: Outcome): void {
  const image: RgbaImage = { width: 3, height: 2, data: new Uint8Array(3 * 2 * 4) }
  for (let i = 0; i < 6; i += 1) image.data.set([10 * i, 255 - 10 * i, 7, 255], i * 4)
  for (const filter of [0, 1, 2, 3, 4]) {
    const decoded = decodePng(encodePng(image, filter))
    const same =
      decoded.width === image.width &&
      decoded.height === image.height &&
      decoded.data.every((value, index) => value === image.data[index])
    if (!same) outcome.failures.push(`PNG の往復が壊れている（filter ${filter}）`)
    else outcome.passed += 1
  }

  const black = solid(4, 4, [0, 0, 0, 255])
  const black2 = solid(4, 4, [0, 0, 0, 255])
  if (diffImages(black, black2).ratio !== 0) outcome.failures.push("同じ画像の差分が 0 でない")
  else outcome.passed += 1

  const changed = { ...black2, data: Uint8Array.from(black2.data) }
  changed.data.set([255, 255, 255, 255], 0)
  const diff = diffImages(black, changed)
  if (diff.different !== 1) outcome.failures.push("1 画素の違いを数えられない")
  else outcome.passed += 1

  const masked = diffImages(black, changed, { masks: [[0, 0, 1, 1]] })
  if (masked.masked !== 1 || masked.different !== 0) outcome.failures.push("マスクを効かせられない")
  else outcome.passed += 1

  const scoped = diffImages(black, changed, { regions: [[2, 2, 1, 1]] })
  if (scoped.compared !== 1 || scoped.different !== 0)
    outcome.failures.push("範囲の外の違いを数えてしまう（要素の内側だけを見る）")
  else outcome.passed += 1

  const smaller = solid(2, 2, [0, 0, 0, 255])
  if (!diffImages(black, smaller).sizeMismatch) outcome.failures.push("サイズ違いを検出できない")
  else outcome.passed += 1
}

function checkPipeline(outcome: Outcome): void {
  const annotationJson = {
    schema_version: 1,
    screen: "options_video",
    viewport: [1280, 720],
    source_ref: "1.21.11/options_video@gu1-1280x720.png",
    evidence: "direct",
    elements: [
      { id: "title", role: "heading", rect: [0, 8, 1280, 20], text: "Video Settings" },
      { id: "done", role: "button", rect: [440, 686, 200, 20], text: "Done" },
    ],
    probes: [{ at: [10, 10], expect: "#000000" }],
  }
  const parsed = parseAnnotation(annotationJson, "fixture")
  if (!parsed.annotation || parsed.problems.length > 0) {
    outcome.failures.push(`アノテーションの検証が通らない（${parsed.problems.join(" / ")}）`)
    return
  }
  outcome.passed += 1

  const broken = parseAnnotation({ ...annotationJson, evidence: "guess" }, "fixture")
  if (broken.problems.length === 0) outcome.failures.push("evidence の誤りを見つけられない")
  else outcome.passed += 1

  const duplicate = parseAnnotation(
    { ...annotationJson, elements: [annotationJson.elements[0], annotationJson.elements[0]] },
    "fixture",
  )
  if (!duplicate.problems.some((problem) => problem.includes("重複")))
    outcome.failures.push("id の重複を見つけられない")
  else outcome.passed += 1

  const actual = parseActual({ ...annotationJson, theme: "default" }, "fixture")
  if (!actual.actual) outcome.failures.push("実測の検証が通らない")
  else outcome.passed += 1

  const image = solid(4, 4, [0, 0, 0, 255])
  const sampled = sampleColor(image, 0, 0)
  if (sampled.join(",") !== "0,0,0") outcome.failures.push("点の色を読めない")
  else outcome.passed += 1
}

function checkRealSprite(outcome: Outcome): void {
  const path = join(root, "research-assets/vanilla-gui/1.21.11/widget/button.png")
  if (!existsSync(path)) {
    outcome.skipped.push(
      "実物のスプライト（research-assets/.../button.png）が無いため、Pillow との突き合わせを省略",
    )
    return
  }
  const image = decodePng(readFileSync(path))
  if (image.width !== 200 || image.height !== 20) {
    outcome.failures.push(`スプライトの大きさが違う（${image.width}x${image.height}）`)
    return
  }
  const top = sampleColor(image, 0, 0).join(",")
  const highlight = sampleColor(image, 100, 1).join(",")
  const fill = sampleColor(image, 100, 10).join(",")
  if (top !== "0,0,0") outcome.failures.push(`ボタンの外枠の色が違う（${top}）`)
  else outcome.passed += 1
  if (highlight !== "170,170,170") outcome.failures.push(`明るい縁の色が違う（${highlight}）`)
  else outcome.passed += 1
  // 塗りは中央で #707070、上下左右に薄いむらがある（Pillow で測った値と一致するか）。
  if (fill !== "112,112,112") outcome.failures.push(`塗りの色が違う（${fill}）`)
  else outcome.passed += 1
}

/** 自己検査を実行する。passed は確かめた項目の数。 */
const META = {
  generatedAt: "2026-01-01T00:00:00.000Z",
  tolerance: 2,
  pixelRatioLimit: 0.05,
  colorLimit: 3,
}

const structureOk = {
  expected: 1,
  actual: 1,
  missing: [],
  extra: [],
  fieldProblems: [],
  orderProblems: [],
  fieldOk: 1,
  matchRate: 1,
  ok: true,
}

const geometryOk = { tolerance: 2, checked: 1, within: 1, maxDelta: 0.5, worst: [] }

const pixelsOk = {
  diff: { compared: 100, masked: 0, different: 0, ratio: 0, regions: 1 },
  probes: [{ at: [1, 1] as [number, number], expect: "#707070", actual: "#707070", delta: 0 }],
}

const screenResult = (extra: Partial<ScreenResult> = {}): ScreenResult => ({
  screen: "demo",
  sourceRef: "1.21.11/demo.png",
  evidence: "direct",
  structure: structureOk,
  geometry: geometryOk,
  pixels: pixelsOk,
  skipped: [],
  ...extra,
})

/** レポートの表から判定の列だけ取出す。 */
const verdictOf = (result: ScreenResult): string =>
  renderReport([result], META)
    .split("\n")
    .find((line) => line.startsWith("| `demo`"))
    ?.split("|")[2]
    .trim() ?? ""

/** 判定の段階（合格・不合格・保留・未比較）が取り違えられないかを見る。 */
function checkVerdicts(outcome: Outcome): void {
  const cases: Array<[string, ScreenResult, string | null]> = [
    ["全部そろえば合格", screenResult(), "合格"],
    [
      "1.21.11 以外が根拠なら合格にしない",
      screenResult({ evidence: "indirect" }),
      "保留（1.21.11 の実画面で撮り直す）",
    ],
    [
      "画像が無い画面は保留",
      screenResult({ pixels: undefined, skipped: ["こちらの画面のスクショが無い"] }),
      null,
    ],
    [
      "L1 の差分は不合格",
      screenResult({ structure: { ...structureOk, ok: false, matchRate: 0.5 } }),
      "不合格（L1）",
    ],
    [
      "L2 が 95% 未満なら不合格",
      screenResult({ geometry: { ...geometryOk, within: 0, checked: 4 } }),
      "不合格（L2）",
    ],
    [
      "L3 の差分が 5% を超えたら不合格",
      screenResult({ pixels: { ...pixelsOk, diff: { ...pixelsOk.diff, ratio: 0.06 } } }),
      "不合格（L3）",
    ],
    [
      "色差が 3 を超えたら不合格",
      screenResult({
        pixels: {
          ...pixelsOk,
          probes: [{ at: [1, 1], expect: "#707070", actual: "#000000", delta: 40 }],
        },
      }),
      "不合格（色）",
    ],
    [
      "実測がまだ無い画面は未比較",
      screenResult({
        structure: undefined,
        geometry: undefined,
        pixels: undefined,
        skipped: ["実測が無い"],
      }),
      "未比較",
    ],
  ]
  for (const [name, result, expected] of cases) {
    const actual = verdictOf(result)
    if (expected === null) {
      if (!actual.startsWith("保留")) outcome.failures.push(`判定: ${name}（${actual}）`)
      else outcome.passed += 1
      continue
    }
    if (actual !== expected) outcome.failures.push(`判定: ${name}（${actual} と ${expected}）`)
    else outcome.passed += 1
  }
}

/** 撮影ファイル名の読み取り（撮影キットの検査がここに乗っている）。 */
function checkShotNames(outcome: Outcome): void {
  const good = [
    "title@gu1-1280x720.png",
    "pause@gu1-1280x720-hover.png",
    "options_video@gu1-1920x1080-scroll-2.png",
    "options@gu1-1280x720-normal.png",
  ]
  for (const name of good) {
    if (!parseShotName(name)) outcome.failures.push(`撮影名: ${name} を読めない`)
    else outcome.passed += 1
  }
  const bad = [
    "title.png",
    "title@gu-1280x720.png",
    "title@gu1-1280x720-normal-x.png",
    "Title@gu1-1280x720.png",
    "title@gu11280x720.png",
  ]
  for (const name of bad) {
    if (parseShotName(name)) outcome.failures.push(`撮影名: ${name} を通してはいけない`)
    else outcome.passed += 1
  }
  const shot = parseShotName("pause@gu2-1920x1080-hover.png")
  const checks: Array<[string, boolean]> = [
    ["画面", shot?.screen === "pause"],
    ["状態", shot?.state === "hover"],
    ["GUI Scale", shot?.guiScale === 2],
    ["大きさ", shot?.size.join("×") === "1920×1080"],
    ["第 1 段は 6 枚", expectedNames().length === 6],
    ["状態なしは normal", parseShotName("title@gu1-1280x720.png")?.state === "normal"],
  ]
  for (const [name, ok] of checks) {
    if (!ok) outcome.failures.push(`撮影名: ${name} が違う`)
    else outcome.passed += 1
  }
}

/** 撮った画像から部品の矩形を探す（撮影後にアノテーションを書くための下書き）。 */
function checkDetect(outcome: Outcome): void {
  const image = solid(440, 240, [24, 34, 26, 255])
  const paint = (
    x0: number,
    y0: number,
    width: number,
    height: number,
    border: [number, number, number],
    fill: [number, number, number],
  ): void => {
    for (let y = y0; y < y0 + height; y += 1) {
      for (let x = x0; x < x0 + width; x += 1) {
        const edge = x === x0 || y === y0 || x === x0 + width - 1 || y === y0 + height - 1
        image.data.set([...(edge ? border : fill), 255], (y * image.width + x) * 4)
      }
    }
    // ボタンの中の文字（白と影）。検出の邪魔にならないこと。
    for (let x = x0 + 60; x < x0 + 120; x += 3) {
      image.data.set([255, 255, 255, 255], ((y0 + 9) * image.width + x) * 4)
      image.data.set([63, 63, 63, 255], ((y0 + 10) * image.width + x) * 4)
    }
  }
  paint(100, 40, 200, 20, [0, 0, 0], [111, 111, 111])
  paint(100, 80, 200, 20, [255, 255, 255], [117, 117, 117])
  paint(350, 40, 20, 20, [0, 0, 0], [44, 44, 44])
  const found = detectWidgets(image)
  const rects = found.map((candidate) => candidate.rect.join(","))
  // 並びは上から下・左から右。
  const expected = ["100,40,200,20", "350,40,20,20", "100,80,200,20"]
  if (rects.join(" / ") !== expected.join(" / "))
    outcome.failures.push(`部品の検出が違う（${rects.join(" / ")}）`)
  else outcome.passed += 1
  const at = (x: number, y: number) =>
    found.find((candidate) => candidate.rect[0] === x && candidate.rect[1] === y)
  const checks: Array<[string, boolean]> = [
    ["ボタンの塗り", at(100, 40)?.fill === "#6f6f6f"],
    ["ホバーの枠", at(100, 80)?.border === "#ffffff"],
    ["チェックボックスの役割", at(350, 40)?.role === "checkbox"],
    ["ワールドだけなら 0 件", detectWidgets(solid(200, 200, [24, 34, 26, 255])).length === 0],
  ]
  for (const [name, ok] of checks) {
    if (!ok) outcome.failures.push(`部品の検出: ${name} が違う`)
    else outcome.passed += 1
  }
}

/** ブラウザから採った実測を vp に直す（DPR・並び・非表示の除外・不正の検出）。 */
function checkActuals(outcome: Outcome): void {
  const dump = {
    screen: "pause",
    viewport: [1280, 720],
    devicePixelRatio: 2,
    elements: [
      { id: "save_quit", role: "button", rect: [1080.5, 400.25, 400, 40], text: "Save and Quit" },
      { id: "back", role: "button", rect: [1080, 320, 400, 40], state: "hover" },
      { id: "hidden", role: "label", rect: [0, 0, 0, 0] },
    ],
  }
  const normalized = normalizeDump(dump)
  const elements = normalized.actual?.elements ?? []
  const checks: Array<[string, boolean]> = [
    ["DPR で割って vp にする", elements[1]?.rect.join(",") === "540.5,200,200,20"],
    ["上から下に並べる", elements[0]?.id === "back"],
    ["大きさ 0 を落とす", normalized.dropped === 1 && elements.length === 2],
    ["テーマの既定は default", normalized.actual?.theme === "default"],
    ["問題なし", normalized.problems.length === 0],
  ]
  for (const [name, ok] of checks) {
    if (!ok) outcome.failures.push(`実測の取り込み: ${name} が違う`)
    else outcome.passed += 1
  }
  const broken = [
    ["id の重複", { ...dump, elements: [...dump.elements, dump.elements[0]] }],
    ["役割が不明", { ...dump, elements: [{ id: "x", role: "banana", rect: [0, 0, 10, 10] }] }],
    ["要素が空", { ...dump, elements: [] }],
  ] as const
  for (const [name, value] of broken) {
    if (normalizeDump(value).problems.length === 0)
      outcome.failures.push(`実測の取り込み: ${name} を見逃した`)
    else outcome.passed += 1
  }
}

export function runSelftest(): Outcome {
  const outcome: Outcome = { passed: 0, failures: [], skipped: [] }
  checkStructure(outcome)
  checkGeometry(outcome)
  checkColor(outcome)
  checkPng(outcome)
  checkPipeline(outcome)
  checkVerdicts(outcome)
  checkShotNames(outcome)
  checkDetect(outcome)
  checkActuals(outcome)
  checkRealSprite(outcome)
  return outcome
}
