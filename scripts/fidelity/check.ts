// 一致度チェックの入口。
//   bun run fidelity:check           アノテーションの形式と L1 を確かめる（画像不要。CI 用）
//   bun run fidelity -- --report     実測（actuals）と画像があれば L1〜L3 を回し、レポートを書き出す
// 形式と運用は docs/arch/annotations/README.md。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { files, root } from "../walk.ts"
import { colorDistance, parseColor, type Rgb } from "./color.ts"
import { compareGeometry, compareStructure, textMasks } from "./compare.ts"
import { decodePng, diffImages, sampleColor } from "./png.ts"
import { type ProbeResult, renderReport, type ScreenResult } from "./report.ts"
import { type Actual, type Annotation, parseActual, parseAnnotation } from "./schema.ts"
import { runSelftest } from "./selftest.ts"

const ANNOTATIONS = join(root, "docs/arch/annotations")
const DEFAULT_ACTUALS = join(root, "research-assets/actuals")
const DEFAULT_REPORT = join(root, "docs/research/menu-fidelity_REPORT.md")
const TOLERANCE = 2
const PIXEL_LIMIT = 0.05
const COLOR_LIMIT = 3

type Options = { annotations: string; actuals: string; report?: string; tolerance: number }

function parseArgs(argv: string[]): Options {
  const options: Options = {
    annotations: ANNOTATIONS,
    actuals: DEFAULT_ACTUALS,
    tolerance: TOLERANCE,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === "--annotations") options.annotations = argv[index + 1] ?? ANNOTATIONS
    else if (arg === "--actuals") options.actuals = argv[index + 1] ?? DEFAULT_ACTUALS
    else if (arg === "--report") options.report = DEFAULT_REPORT
    else if (arg === "--report-to") options.report = argv[index + 1] ?? DEFAULT_REPORT
    else if (arg === "--tolerance") options.tolerance = Number(argv[index + 1] ?? TOLERANCE)
  }
  return options
}

/** リポジトリの中なら相対パス、外なら絶対パスで見せる。 */
const shown = (path: string): string =>
  path.startsWith(root) ? path.slice(root.length + 1).replaceAll("\\", "/") : path

function annotationPaths(directory: string): string[] {
  if (!existsSync(directory)) return []
  return [...files(directory)]
    .filter((path) => path.endsWith(".json") && !path.split("/").pop()?.startsWith("_"))
    .sort()
}

function loadAnnotations(directory: string): { annotations: Annotation[]; problems: string[] } {
  const annotations: Annotation[] = []
  const problems: string[] = []
  for (const path of annotationPaths(directory)) {
    const label = shown(path)
    let value: unknown
    try {
      value = JSON.parse(readFileSync(path, "utf8"))
    } catch (error) {
      problems.push(`${label}: JSON として読めない（${(error as Error).message}）`)
      continue
    }
    const parsed = parseAnnotation(value, label)
    problems.push(...parsed.problems)
    if (parsed.annotation) annotations.push(parsed.annotation)
  }
  return { annotations, problems }
}

function loadActual(directory: string, screen: string): { actual?: Actual; problems: string[] } {
  const path = join(directory, `${screen}.json`)
  if (!existsSync(path)) return { problems: [] }
  try {
    const parsed = parseActual(JSON.parse(readFileSync(path, "utf8")), shown(path))
    return { actual: parsed.actual, problems: parsed.problems }
  } catch (error) {
    return { problems: [`${shown(path)}: JSON として読めない（${(error as Error).message}）`] }
  }
}

const hex = (rgb: Rgb): string =>
  `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`

function comparePixels(
  annotation: Annotation,
  actual: Actual,
  directory: string,
): { pixels?: ScreenResult["pixels"]; skipped: string[] } {
  const skipped: string[] = []
  if (actual.theme !== "default")
    return { skipped: [`テーマが ${actual.theme}（既定でないため比べない）`] }
  const expectedPath = join(root, "research-assets", annotation.source_ref)
  const actualPath = join(directory, `${annotation.screen}.png`)
  if (!existsSync(expectedPath)) skipped.push(`Minecraft の画像が無い（${annotation.source_ref}）`)
  if (!existsSync(actualPath)) skipped.push("こちらの画面のスクショが無い")
  if (skipped.length > 0) return { skipped }
  const expected = decodePng(readFileSync(expectedPath))
  const captured = decodePng(readFileSync(actualPath))
  // 画面の背景（ワールドやパノラマ）は再現できないので、アノテーションの矩形の内側だけを見る。
  const diff = diffImages(expected, captured, {
    masks: textMasks(annotation.elements),
    regions: annotation.elements.map((element) => element.rect),
  })
  const probes: ProbeResult[] = []
  for (const probe of annotation.probes) {
    const [x, y] = probe.at
    const expect = parseColor(probe.expect)
    if (!expect || x >= captured.width || y >= captured.height) continue
    const actualColor = sampleColor(captured, x, y)
    probes.push({
      at: probe.at,
      expect: probe.expect,
      actual: hex(actualColor),
      delta: colorDistance(expect, actualColor),
    })
  }
  return { pixels: { diff, probes }, skipped }
}

function compareScreen(
  annotation: Annotation,
  directory: string,
  tolerance: number,
): { result: ScreenResult; problems: string[] } {
  const skipped: string[] = []
  const loaded = loadActual(directory, annotation.screen)
  const result: ScreenResult = {
    screen: annotation.screen,
    sourceRef: annotation.source_ref,
    evidence: annotation.evidence,
    skipped,
  }
  if (!loaded.actual) {
    skipped.push("この画面の実測（actuals/<screen>.json）がまだ無い")
    return { result, problems: loaded.problems }
  }
  if (loaded.actual.viewport.join("x") !== annotation.viewport.join("x"))
    skipped.push(
      `画面の大きさが違う（${loaded.actual.viewport.join("x")} と ${annotation.viewport.join("x")}）`,
    )
  result.structure = compareStructure(annotation.elements, loaded.actual.elements)
  result.geometry = compareGeometry(annotation.elements, loaded.actual.elements, tolerance)
  const pixels = comparePixels(annotation, loaded.actual, directory)
  if (pixels.pixels) result.pixels = pixels.pixels
  skipped.push(...pixels.skipped)
  return { result, problems: loaded.problems }
}

function main(): number {
  const options = parseArgs(process.argv.slice(2))
  const selftest = runSelftest()
  if (selftest.failures.length > 0) {
    for (const failure of selftest.failures) console.error(`NG: 自己検査: ${failure}`)
    return 1
  }
  console.log(`OK: fidelity 自己検査 ${selftest.passed} 件`)

  const { annotations, problems } = loadAnnotations(options.annotations)
  if (problems.length > 0) {
    for (const problem of problems.slice(0, 20)) console.error(`NG: ${problem}`)
    return 1
  }
  console.log(`OK: アノテーション ${annotations.length} 件（形式）`)

  const results: ScreenResult[] = []
  const compareProblems: string[] = []
  for (const annotation of annotations) {
    const { result, problems: issues } = compareScreen(
      annotation,
      options.actuals,
      options.tolerance,
    )
    results.push(result)
    compareProblems.push(...issues)
  }
  if (compareProblems.length > 0) {
    for (const problem of compareProblems.slice(0, 20)) console.error(`NG: ${problem}`)
    return 1
  }
  const compared = results.filter((result) => result.structure !== undefined)
  console.log(
    `OK: 比較 ${compared.length} 画面（アノテーション ${annotations.length} 件中。実測と画像は ${options.actuals} から）`,
  )

  if (options.report) {
    const report = renderReport(results, {
      generatedAt: new Date().toISOString(),
      tolerance: options.tolerance,
      pixelRatioLimit: PIXEL_LIMIT,
      colorLimit: COLOR_LIMIT,
    })
    mkdirSync(dirname(options.report), { recursive: true })
    writeFileSync(options.report, report)
    console.log(`OK: レポートを書き出した（${shown(options.report)}）`)
  }
  return 0
}

if (import.meta.main) process.exit(main())
