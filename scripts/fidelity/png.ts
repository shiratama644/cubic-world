// 最小の PNG 入出力（8bit・非インターレース・グレースケール/RGB/RGBA）。スクショとバニラのスプライトを読むのに使う。
// 依存を増やさないため自前で書く。対応外の形式は理由を付けて失敗させる（黙って誤魔化さない）。
import { deflateSync, inflateSync } from "node:zlib"

export type RgbaImage = { width: number; height: number; data: Uint8Array }
export type Rect = [number, number, number, number]

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]

const crcTable = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  )
}

function writeU32(target: number[], value: number): void {
  target.push((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff)
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  return pb <= pc ? b : c
}

/** PNG を RGBA にする。対応外の形式は例外にする。 */
export function decodePng(bytes: Uint8Array): RgbaImage {
  for (let i = 0; i < SIGNATURE.length; i += 1)
    if (bytes[i] !== SIGNATURE[i]) throw new Error("PNG の署名が違う")
  let offset = 8
  let header:
    | { width: number; height: number; depth: number; colorType: number; interlace: number }
    | undefined
  const chunks: Uint8Array[] = []
  while (offset + 8 <= bytes.length) {
    const length = readU32(bytes, offset)
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    const data = bytes.subarray(offset + 8, offset + 8 + length)
    if (type === "IHDR") {
      header = {
        width: readU32(data, 0),
        height: readU32(data, 4),
        depth: data[8],
        colorType: data[9],
        interlace: data[12],
      }
    }
    if (type === "IDAT") chunks.push(data)
    offset += 12 + length
    if (type === "IEND") break
  }
  if (!header) throw new Error("IHDR が無い")
  const { width, height, depth, colorType, interlace } = header
  if (depth !== 8) throw new Error(`8bit 以外は未対応（${depth}bit）`)
  if (![0, 2, 4, 6].includes(colorType))
    throw new Error(`グレースケール/RGB/RGBA 以外は未対応（colorType ${colorType}）`)
  if (interlace !== 0) throw new Error("インターレース PNG は未対応")
  const bpp = colorType === 6 ? 4 : colorType === 4 ? 2 : colorType === 2 ? 3 : 1
  const raw = new Uint8Array(inflateSync(Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)))))
  const stride = width * bpp
  const data = new Uint8Array(width * height * 4)
  let previous: Uint8Array<ArrayBufferLike> = new Uint8Array(stride)
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1)
    const filter = raw[start]
    const line = unfilter(raw.subarray(start + 1, start + 1 + stride), previous, bpp, filter)
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4
      const source = x * bpp
      const gray = colorType === 0 || colorType === 4
      data[at] = line[source]
      data[at + 1] = gray ? line[source] : line[source + 1]
      data[at + 2] = gray ? line[source] : line[source + 2]
      data[at + 3] = colorType === 4 ? line[source + 1] : bpp === 4 ? line[source + 3] : 255
    }
    previous = line
  }
  return { width, height, data }
}

function unfilter(
  source: Uint8Array,
  previous: Uint8Array,
  bpp: number,
  filter: number,
): Uint8Array {
  const line = new Uint8Array(source.length)
  for (let i = 0; i < source.length; i += 1) {
    const a = i >= bpp ? line[i - bpp] : 0
    const b = previous[i]
    const c = i >= bpp ? previous[i - bpp] : 0
    const value = source[i]
    if (filter === 0) line[i] = value
    else if (filter === 1) line[i] = (value + a) & 0xff
    else if (filter === 2) line[i] = (value + b) & 0xff
    else if (filter === 3) line[i] = (value + Math.floor((a + b) / 2)) & 0xff
    else if (filter === 4) line[i] = (value + paeth(a, b, c)) & 0xff
    else throw new Error(`知らないフィルタ ${filter}`)
  }
  return line
}

/** RGBA を PNG にする（自己検査と、差分画像の書き出しに使う）。 */
export function encodePng(image: RgbaImage, filter = 0): Uint8Array {
  const { width, height, data } = image
  const stride = width * 4
  const raw = new Uint8Array(height * (stride + 1))
  for (let y = 0; y < height; y += 1) {
    const base = y * (stride + 1)
    raw[base] = filter
    for (let i = 0; i < stride; i += 1) {
      const value = data[y * stride + i]
      const a = i >= 4 ? data[y * stride + i - 4] : 0
      const b = y > 0 ? data[(y - 1) * stride + i] : 0
      const c = y > 0 && i >= 4 ? data[(y - 1) * stride + i - 4] : 0
      let filtered = value
      if (filter === 1) filtered = value - a
      else if (filter === 2) filtered = value - b
      else if (filter === 3) filtered = value - Math.floor((a + b) / 2)
      else if (filter === 4) filtered = value - paeth(a, b, c)
      raw[base + 1 + i] = filtered & 0xff
    }
  }
  return assemblePng(width, height, raw)
}

function assemblePng(width: number, height: number, raw: Uint8Array): Uint8Array {
  const header: number[] = []
  writeU32(header, width)
  writeU32(header, height)
  header.push(8, 6, 0, 0, 0)
  const body = new Uint8Array(deflateSync(Buffer.from(raw), { level: 9 }))
  const out: number[] = [...SIGNATURE]
  const push = (type: string, payload: Uint8Array) => {
    const length: number[] = []
    writeU32(length, payload.length)
    const typed = [...length, ...type.split("").map((ch) => ch.charCodeAt(0)), ...payload]
    writeU32(typed, crc32(Uint8Array.from(typed.slice(4))))
    out.push(...typed)
  }
  push("IHDR", Uint8Array.from(header))
  push("IDAT", body)
  push("IEND", new Uint8Array(0))
  return Uint8Array.from(out)
}

/** 指定の点の色（アルファは捨てる）。範囲外は例外。 */
export function sampleColor(image: RgbaImage, x: number, y: number): [number, number, number] {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height)
    throw new Error(`範囲外の点 (${x}, ${y})`)
  const at = (y * image.width + x) * 4
  return [image.data[at], image.data[at + 1], image.data[at + 2]]
}

export type DiffResult = {
  sizeMismatch?: { expected: [number, number]; actual: [number, number] }
  compared: number
  masked: number
  different: number
  ratio: number
  /** 数えた範囲の数（0 なら全面）。 */
  regions: number
}

export type DiffOptions = {
  /** 数えない矩形（文字の領域）。 */
  masks?: Rect[]
  /** 数える範囲。省略すると全面。画面の背景（ワールド）を比べないために使う。 */
  regions?: Rect[]
  /** この差までは同じとみなす（0〜255）。 */
  threshold?: number
}

const inAny = (rects: Rect[] | undefined, x: number, y: number): boolean =>
  (rects ?? []).some(
    ([left, top, width, height]) => x >= left && y >= top && x < left + width && y < top + height,
  )

/** 2 枚を比べる。masks の矩形（文字の領域）は数えず、regions があればその内側だけを数える。 */
export function diffImages(
  expected: RgbaImage,
  actual: RgbaImage,
  options: DiffOptions = {},
): DiffResult {
  const { masks = [], regions = [], threshold = 8 } = options
  if (expected.width !== actual.width || expected.height !== actual.height) {
    return {
      sizeMismatch: {
        expected: [expected.width, expected.height],
        actual: [actual.width, actual.height],
      },
      compared: 0,
      masked: 0,
      different: 0,
      ratio: 0,
      regions: 0,
    }
  }
  let compared = 0
  let masked = 0
  let different = 0
  for (let y = 0; y < expected.height; y += 1) {
    for (let x = 0; x < expected.width; x += 1) {
      if (regions.length > 0 && !inAny(regions, x, y)) continue
      if (inAny(masks, x, y)) {
        masked += 1
        continue
      }
      const at = (y * expected.width + x) * 4
      const delta = Math.max(
        Math.abs(expected.data[at] - actual.data[at]),
        Math.abs(expected.data[at + 1] - actual.data[at + 1]),
        Math.abs(expected.data[at + 2] - actual.data[at + 2]),
      )
      compared += 1
      if (delta > threshold) different += 1
    }
  }
  return {
    compared,
    masked,
    different,
    ratio: compared === 0 ? 0 : different / compared,
    regions: regions.length,
  }
}
