// 一致度のレポートを Markdown にする。docs/research/menu-fidelity_REPORT.md に書き出す。
import type { GeometryResult, StructureResult } from "./compare.ts"
import type { DiffResult } from "./png.ts"

export type ProbeResult = { at: [number, number]; expect: string; actual: string; delta: number }

export type ScreenResult = {
  screen: string
  sourceRef: string
  evidence: "direct" | "indirect"
  structure?: StructureResult
  geometry?: GeometryResult
  pixels?: { diff: DiffResult; probes: ProbeResult[] }
  skipped: string[]
}

export type ReportMeta = {
  generatedAt: string
  tolerance: number
  pixelRatioLimit: number
  colorLimit: number
}

const percent = (value: number): string => `${(value * 100).toFixed(1)}%`

function structureCell(result: ScreenResult): string {
  if (!result.structure) return "—"
  const { matchRate, ok } = result.structure
  return `${percent(matchRate)}${ok ? "" : "（差分あり）"}`
}

function geometryCell(result: ScreenResult): string {
  if (!result.geometry) return "—"
  const { within, checked, maxDelta, tolerance } = result.geometry
  return `${within}/${checked} 件が ±${tolerance}vp（最大 ${maxDelta.toFixed(1)}vp）`
}

function pixelCell(result: ScreenResult): string {
  if (!result.pixels) return "—"
  const { diff } = result.pixels
  if (diff.sizeMismatch)
    return `サイズ違い（${diff.sizeMismatch.expected.join("x")} と ${diff.sizeMismatch.actual.join("x")}）`
  const scope = diff.regions > 0 ? "、要素の内側だけ" : ""
  return `${percent(diff.ratio)}（比べた ${diff.compared} px、除外 ${diff.masked} px${scope}）`
}

/**
 * 判定。合格は「L1・L2・L3 をすべて測って基準内」かつ「1.21.11 の実画面が根拠」のときだけ。
 * 測っていない段が残る画面は保留にして、合格に混ぜない。
 */
function verdict(result: ScreenResult, meta: ReportMeta): string {
  if (!result.structure && result.skipped.length > 0) return "未比較"
  const problems: string[] = []
  if (result.structure && !result.structure.ok) problems.push("L1")
  if (result.geometry && result.geometry.checked > 0) {
    const ratio = result.geometry.within / result.geometry.checked
    if (ratio < 0.95) problems.push("L2")
  }
  if (result.pixels) {
    if (result.pixels.diff.sizeMismatch || result.pixels.diff.ratio > meta.pixelRatioLimit)
      problems.push("L3")
    if (result.pixels.probes.some((probe) => probe.delta > meta.colorLimit)) problems.push("色")
  }
  if (problems.length > 0) return `不合格（${problems.join("・")}）`
  if (!result.structure) return "未比較"
  if (result.skipped.length > 0) return `保留（${result.skipped[0]}）`
  if (result.evidence === "indirect") return "保留（1.21.11 の実画面で撮り直す）"
  return "合格"
}

/** まとめの 1 行。合格・不合格・保留・未比較の内訳を出す。 */
function summarized(results: ScreenResult[], meta: ReportMeta): string {
  const count = (prefix: string): number =>
    results.filter((result) => verdict(result, meta).startsWith(prefix)).length
  return [
    `比べた画面: ${results.length} 件。`,
    `合格: ${count("合格")} 件。`,
    `不合格: ${count("不合格")} 件。`,
    `保留: ${count("保留")} 件。`,
    `未比較: ${count("未比較")} 件。`,
  ].join("")
}

/** アノテーションがまだ無いときに、何が足りないかを書く。 */
function emptyNote(): string[] {
  return [
    "## まだ比較していません",
    "",
    "基準（`docs/arch/annotations/<screen>.json`）がまだ 1 件も無いためです。",
    "アノテーションは 1.21.11 の実機スクリーンショットから矩形を読んで作ります（撮影条件は GUI Scale 1・1280×720）。",
    "推測で埋めると「実装に合わせた基準」になり、一致度を測る意味が無くなるので置いていません。",
    "",
    "- 形式と書き方: [`../arch/annotations/README.md`](../arch/annotations/README.md)",
    "- 撮影と画像の置き場所: [`../planning/MENU_FIDELITY_PLAN.md`](../planning/MENU_FIDELITY_PLAN.md) §10.2",
    "- いま測れるもの: `bun run fidelity:check`（自己検査・形式・L1）",
  ]
}

function detailSection(result: ScreenResult, meta: ReportMeta): string[] {
  const lines = [
    `### \`${result.screen}\``,
    "",
    `- 根拠: ${result.evidence === "direct" ? "1.21.11 の実画面" : "1.21.11 以外（間接）"}`,
    `- 画像: \`${result.sourceRef}\``,
  ]
  for (const reason of result.skipped) lines.push(`- 未比較の理由: ${reason}`)
  if (result.structure) {
    const { expected, actual, missing, extra, fieldProblems, orderProblems } = result.structure
    lines.push(
      "",
      `#### L1 構造（期待 ${expected} / 実際 ${actual} / 一致 ${percent(result.structure.matchRate)}）`,
      "",
    )
    if (missing.length > 0) lines.push(`- 足りない要素: ${missing.join(", ")}`)
    if (extra.length > 0) lines.push(`- 余分な要素: ${extra.join(", ")}`)
    for (const problem of fieldProblems.slice(0, 10))
      lines.push(
        `- \`${problem.id}\` の ${problem.field}: 期待 \`${problem.expected}\` / 実際 \`${problem.actual}\``,
      )
    for (const problem of orderProblems.slice(0, 10)) lines.push(`- 順序: ${problem}`)
    if (missing.length + extra.length + fieldProblems.length + orderProblems.length === 0)
      lines.push("- 差分なし")
  }
  if (result.geometry) {
    const { tolerance, checked, within, worst } = result.geometry
    lines.push("", `#### L2 配置（±${tolerance}vp 以内 ${within}/${checked}）`, "")
    if (worst.length === 0) lines.push("- 比べた要素が無い")
    for (const row of worst.slice(0, 5))
      lines.push(
        `- \`${row.id}\`: x ${row.delta[0].toFixed(1)} / y ${row.delta[1].toFixed(1)} / 幅 ${row.delta[2].toFixed(1)} / 高さ ${row.delta[3].toFixed(1)}`,
      )
  }
  if (result.pixels) {
    const { probes } = result.pixels
    lines.push("", "#### L3 見た目", "")
    lines.push(`- ピクセル差分: ${pixelCell(result)}（上限 ${percent(meta.pixelRatioLimit)}）`)
    for (const probe of probes) {
      const mark = probe.delta <= meta.colorLimit ? "合格" : "不合格"
      lines.push(
        `- 色 (${probe.at.join(", ")}): 期待 \`${probe.expect}\` / 実際 \`${probe.actual}\` / 色差 ${probe.delta.toFixed(1)}（${mark}）`,
      )
    }
  }
  lines.push("")
  return lines
}

export function renderReport(results: ScreenResult[], meta: ReportMeta): string {
  const lines = [
    "# メニューの一致度レポート",
    "",
    "> `bun run fidelity --report` が生成します（手で編集しない）。",
    `> 生成: ${meta.generatedAt}。基準: L2 は ±${meta.tolerance}vp、L3 は差分 ${percent(meta.pixelRatioLimit)} 以下、色は色差 ${meta.colorLimit} 以下。`,
    "> 画像はリポジトリに入れません（`research-assets/` は Git 管理外）。数値だけを残します。",
    "",
    "## まとめ",
    "",
    "| 画面 | 判定 | L1 構造 | L2 配置 | L3 見た目 |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...results.map(
      (result) =>
        `| \`${result.screen}\` | ${verdict(result, meta)} | ${structureCell(result)} | ${geometryCell(result)} | ${pixelCell(result)} |`,
    ),
    "",
    summarized(results, meta),
    "",
    ...(results.length > 0 ? ["## 画面ごとの詳細", ""] : []),
  ]
  for (const result of results) lines.push(...detailSection(result, meta))
  if (results.length === 0) lines.push(...emptyNote())
  return `${lines.join("\n")}\n`
}
