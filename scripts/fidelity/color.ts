// 色の比較（HEX の解釈と CIEDE2000）。見た目の一致度チェックで使う。
// 依存を増やさないため、色空間の変換もここで書く（sRGB -> XYZ(D65) -> Lab）。

export type Rgb = [number, number, number]
type Lab = [number, number, number]

/** `#rgb` / `#rrggbb` / `#rrggbbaa` を RGB にする。読めなければ undefined。 */
export function parseColor(value: string): Rgb | undefined {
  const hex = value.trim().replace(/^#/, "")
  if (!/^[0-9a-fA-F]+$/.test(hex)) return undefined
  if (hex.length === 3) {
    const [r, g, b] = hex.split("").map((ch) => Number.parseInt(ch + ch, 16))
    return [r, g, b]
  }
  if (hex.length !== 6 && hex.length !== 8) return undefined
  const r = Number.parseInt(hex.slice(0, 2), 16)
  const g = Number.parseInt(hex.slice(2, 4), 16)
  const b = Number.parseInt(hex.slice(4, 6), 16)
  return [r, g, b]
}

/** 0..1 の sRGB 成分を線形にする。 */
function toLinear(channel: number): number {
  const v = channel / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

/** sRGB を CIE Lab（D65）にする。 */
function rgbToLab(rgb: Rgb): Lab {
  const [r, g, b] = [toLinear(rgb[0]), toLinear(rgb[1]), toLinear(rgb[2])]
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29)
  const [fx, fy, fz] = [f(x), f(y), f(z)]
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (angle: number) => (angle * 180) / Math.PI

/** CIEDE2000 の色差。0 が同じ色、2〜3 で人が見分けられるかどうかの境目。 */
export function colorDistance(a: Rgb, b: Rgb): number {
  const [l1, a1, b1] = rgbToLab(a)
  const [l2, a2, b2] = rgbToLab(b)
  const c1 = Math.hypot(a1, b1)
  const c2 = Math.hypot(a2, b2)
  const cBar = (c1 + c2) / 2
  const g = 0.5 * (1 - Math.sqrt(cBar ** 7 / (cBar ** 7 + 25 ** 7)))
  const a1p = (1 + g) * a1
  const a2p = (1 + g) * a2
  const c1p = Math.hypot(a1p, b1)
  const c2p = Math.hypot(a2p, b2)
  const hue = (bp: number, ap: number) => {
    if (ap === 0 && bp === 0) return 0
    const value = deg(Math.atan2(bp, ap))
    return value >= 0 ? value : value + 360
  }
  const h1p = hue(b1, a1p)
  const h2p = hue(b2, a2p)
  const dLp = l2 - l1
  const dCp = c2p - c1p
  const dhp = (() => {
    if (c1p * c2p === 0) return 0
    const raw = h2p - h1p
    if (Math.abs(raw) <= 180) return raw
    return raw > 180 ? raw - 360 : raw + 360
  })()
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin(rad(dhp / 2))
  const lBarP = (l1 + l2) / 2
  const cBarP = (c1p + c2p) / 2
  const hBarP = (() => {
    if (c1p * c2p === 0) return h1p + h2p
    if (Math.abs(h1p - h2p) <= 180) return (h1p + h2p) / 2
    return h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2
  })()
  const t =
    1 -
    0.17 * Math.cos(rad(hBarP - 30)) +
    0.24 * Math.cos(rad(2 * hBarP)) +
    0.32 * Math.cos(rad(3 * hBarP + 6)) -
    0.2 * Math.cos(rad(4 * hBarP - 63))
  const dTheta = 30 * Math.exp(-(((hBarP - 275) / 25) ** 2))
  const rc = 2 * Math.sqrt(cBarP ** 7 / (cBarP ** 7 + 25 ** 7))
  const sl = 1 + (0.015 * (lBarP - 50) ** 2) / Math.sqrt(20 + (lBarP - 50) ** 2)
  const sc = 1 + 0.045 * cBarP
  const sh = 1 + 0.015 * cBarP * t
  const rt = -Math.sin(rad(2 * dTheta)) * rc
  const termL = dLp / sl
  const termC = dCp / sc
  const termH = dHp / sh
  return Math.sqrt(termL ** 2 + termC ** 2 + termH ** 2 + rt * termC * termH)
}
