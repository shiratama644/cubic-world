// アノテーション（Minecraft の画面）と実測（こちらの画面）を比べる。
// L1 = 構造（要素・順序・役割・状態・文字）、L2 = 配置（矩形のずれ）。
import type { ElementSpec } from "./schema.ts"

type FieldProblem = { id: string; field: string; expected: string; actual: string }

export type StructureResult = {
  expected: number
  actual: number
  missing: string[]
  extra: string[]
  fieldProblems: FieldProblem[]
  orderProblems: string[]
  fieldOk: number
  matchRate: number
  ok: boolean
}

export type GeometryResult = {
  tolerance: number
  checked: number
  within: number
  maxDelta: number
  worst: Array<{ id: string; delta: [number, number, number, number] }>
}

function compareFields(expected: ElementSpec, actual: ElementSpec): FieldProblem[] {
  const problems: FieldProblem[] = []
  if (expected.role !== actual.role)
    problems.push({ id: expected.id, field: "role", expected: expected.role, actual: actual.role })
  const expectedState = expected.state ?? "normal"
  const actualState = actual.state ?? "normal"
  if (expectedState !== actualState)
    problems.push({ id: expected.id, field: "state", expected: expectedState, actual: actualState })
  if (expected.text !== undefined && expected.text !== actual.text)
    problems.push({
      id: expected.id,
      field: "text",
      expected: expected.text,
      actual: actual.text ?? "（無し）",
    })
  return problems
}

function compareOrder(expectedIds: string[], actualIds: string[], common: Set<string>): string[] {
  const left = expectedIds.filter((id) => common.has(id))
  const right = actualIds.filter((id) => common.has(id))
  const problems: string[] = []
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    if (left[index] !== right[index])
      problems.push(`${index + 1} 番目: 期待 ${left[index]} / 実際 ${right[index]}`)
  }
  return problems
}

/** L1: 要素の集合・順序・役割・状態・文字を比べる。 */
export function compareStructure(expected: ElementSpec[], actual: ElementSpec[]): StructureResult {
  const actualById = new Map(actual.map((element) => [element.id, element]))
  const expectedIds = new Set(expected.map((element) => element.id))
  const missing = expected
    .filter((element) => !actualById.has(element.id))
    .map((element) => element.id)
  const extra = actual
    .filter((element) => !expectedIds.has(element.id))
    .map((element) => element.id)
  const fieldProblems: FieldProblem[] = []
  const common = new Set<string>()
  for (const element of expected) {
    const counterpart = actualById.get(element.id)
    if (!counterpart) continue
    common.add(element.id)
    fieldProblems.push(...compareFields(element, counterpart))
  }
  const orderProblems = compareOrder(
    expected.map((element) => element.id),
    actual.map((element) => element.id),
    common,
  )
  const badIds = new Set(fieldProblems.map((problem) => problem.id))
  const fieldOk = common.size - badIds.size
  return {
    expected: expected.length,
    actual: actual.length,
    missing,
    extra,
    fieldProblems,
    orderProblems,
    fieldOk,
    matchRate: expected.length === 0 ? 0 : fieldOk / expected.length,
    ok:
      missing.length === 0 &&
      extra.length === 0 &&
      fieldProblems.length === 0 &&
      orderProblems.length === 0,
  }
}

/** L2: 同じ id の矩形のずれ（x・y・幅・高さ）を比べる。 */
export function compareGeometry(
  expected: ElementSpec[],
  actual: ElementSpec[],
  tolerance: number,
): GeometryResult {
  const actualById = new Map(actual.map((element) => [element.id, element]))
  const rows: Array<{ id: string; delta: [number, number, number, number] }> = []
  for (const element of expected) {
    const counterpart = actualById.get(element.id)
    if (!counterpart) continue
    const delta: [number, number, number, number] = [
      counterpart.rect[0] - element.rect[0],
      counterpart.rect[1] - element.rect[1],
      counterpart.rect[2] - element.rect[2],
      counterpart.rect[3] - element.rect[3],
    ]
    rows.push({ id: element.id, delta })
  }
  const worst = [...rows]
    .sort((a, b) => Math.max(...b.delta.map(Math.abs)) - Math.max(...a.delta.map(Math.abs)))
    .slice(0, 10)
  const maxDelta = rows.reduce((max, row) => Math.max(max, ...row.delta.map(Math.abs)), 0)
  const within = rows.filter((row) =>
    row.delta.every((value) => Math.abs(value) <= tolerance),
  ).length
  return { tolerance, checked: rows.length, within, maxDelta, worst }
}

/** 画面の要素から、文字が入る領域（L3 で比べない範囲）を作る。 */
export function textMasks(expected: ElementSpec[]): Array<[number, number, number, number]> {
  return expected
    .filter((element) => typeof element.text === "string" && element.text !== "")
    .map((element) => element.rect)
}
