import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

// The map's five steps must each reach 3:1 against the page ground in both
// themes (WCAG 1.4.11, non-text contrast). Read from the stylesheet itself, so
// the numbers tested are the numbers shipped.
const css = readFileSync("app/dossiers/dossier.module.css", "utf8")
const blog = readFileSync("app/blog/blog.module.css", "utf8")

const channel = (c: number) => {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}
// CIE L*, the lightness the eye steps by (relative luminance is not even).
const lstar = (hex: string) => {
  const y = luminance(hex)
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const block = (source: string, selector: string) => {
  const start = source.indexOf(selector)
  assert.ok(start >= 0, `${selector} not found`)
  return source.slice(start, source.indexOf("}", start))
}
const tokens = (text: string, prefix: string) =>
  Object.fromEntries(
    [...text.matchAll(new RegExp(`--(${prefix}[\\w-]*):\\s*(#[0-9a-f]{6})`, "gi"))].map((m) => [m[1], m[2]]),
  )

const themes = {
  light: {
    ground: tokens(block(blog, ':global(#blog-root) {'), "bg").bg,
    ramp: tokens(block(css, ':global(#blog-root) {'), "seq-"),
  },
  dark: {
    ground: tokens(block(blog, ':global(#blog-root[data-theme="dark"]) {'), "bg").bg,
    ramp: tokens(block(css, ':global(#blog-root[data-theme="dark"]) {'), "seq-"),
  },
}

describe("the map ramp", () => {
  for (const [name, { ground, ramp }] of Object.entries(themes)) {
    it(`has five steps in ${name}, each 3:1 against ${ground}`, () => {
      assert.deepEqual(Object.keys(ramp), ["seq-1", "seq-2", "seq-3", "seq-4", "seq-5"])
      for (const [step, hex] of Object.entries(ramp))
        assert.ok(ratio(hex, ground) >= 3, `${name} ${step} ${hex} is ${ratio(hex, ground).toFixed(2)}:1`)
    })

    it(`spaces its five steps evenly in lightness in ${name}`, () => {
      const L = Object.values(ramp).map(lstar)
      const gaps = L.slice(1).map((value, i) => Math.abs(value - L[i]))
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
      // Four gaps within two points of L* of one another: no step is a near-twin of its neighbour.
      for (const gap of gaps) assert.ok(Math.abs(gap - mean) <= 2, `${name} gaps ${gaps.map((g) => g.toFixed(1)).join(", ")}`)
      assert.ok(Math.min(...gaps) >= 8, `${name} narrowest gap ${Math.min(...gaps).toFixed(1)} L*`)
    })

    it(`steps monotonically in lightness in ${name}`, () => {
      const lum = Object.values(ramp).map(luminance)
      const ordered = name === "light" ? [...lum].sort((a, b) => b - a) : [...lum].sort((a, b) => a - b)
      assert.deepEqual(lum, ordered)
    })
  }

  it("repeats the dark ramp for the system preference", () => {
    const media = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"))
    assert.deepEqual(tokens(block(media, ':global(#blog-root:not([data-theme="light"])) {'), "seq-"), themes.dark.ramp)
  })
})
