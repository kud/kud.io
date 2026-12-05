import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { shouldAutoplay } from "./autoplay.ts"

describe("whether a clip starts by itself", () => {
  const table: [boolean, boolean | undefined, string | undefined, boolean][] = [
    [false, undefined, undefined, true],
    [false, false, "4g", true],
    [false, false, "3g", true],
    [false, true, "4g", false],
    [false, false, "2g", false],
    [false, false, "slow-2g", false],
    [false, true, "slow-2g", false],
    [true, undefined, undefined, false],
    [true, false, "4g", false],
    [true, true, "2g", false],
  ]
  for (const [reducedMotion, saveData, effectiveType, expected] of table)
    it(`reduced motion ${reducedMotion}, Save-Data ${saveData}, ${effectiveType ?? "no connection hint"}: ${expected}`, () => {
      assert.equal(shouldAutoplay({ reducedMotion, saveData, effectiveType }), expected)
    })
})
