import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { execFileSync } from "node:child_process"
import { readSources } from "../data.ts"
import { resolveSources } from "../schema.ts"
import { PLATE, SETTINGS, hashOf, outputDir } from "./render-config.ts"
import type { Manifest } from "./index.ts"
import { PENDING } from "./pending.ts"

// A figure is rendered on a developer's machine and its clips and stills are committed; nothing renders
// in CI. These tests are what keeps the committed output honest: it must still match the scene it came from
// (the hash is recomputed here) and every still must be there. What the files weigh and how they are built is
// delivery.test.ts.
const ROOT = process.cwd()
const DOSSIER = "waste-collection"
const SCENES = join(ROOT, "illustrations", DOSSIER)
const ids = readdirSync(SCENES).filter((name) => existsSync(join(SCENES, name, "scene.ts")))

const pages = resolveSources(await readSources(DOSSIER))

describe("the committed illustration renders", () => {

  it("covers the eight figures of the page", () => {
    assert.deepEqual(ids.sort(), [
      "bin-lifter-rear",
      "crane-underground",
      "one-street",
      "pneumatic",
      "sack-to-hopper",
      "side-loader-arm",
      "small-vehicles-water",
      "trade-street",
    ])
  })

  for (const id of ids) {
    describe(id, () => {
      const dir = join(ROOT, outputDir(DOSSIER, id))
      const manifest: Manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"))

      it(`was rendered from the scene as it stands (the hash matches)${PENDING.render.includes(id) ? ": pending re-render" : ""}`, { skip: PENDING.render.includes(id) }, () => {
        assert.equal(manifest.hash, hashOf(ROOT, DOSSIER, id), `re-render with: npm run render:illustrations -- --only ${id}`)
      })

      it("has four stills, each rendered natively at both sizes", () => {
        assert.equal(manifest.stills.length, 4)
        for (const still of manifest.stills) {
          assert.deepEqual(Object.keys(still.files).map(Number), SETTINGS.stills.widths)
          for (const file of Object.values(still.files)) assert.ok(existsSync(join(dir, file)), file)
        }
        assert.deepEqual(Object.keys(manifest.posters).map(Number), SETTINGS.stills.widths)
        for (const file of Object.values(manifest.posters)) assert.ok(existsSync(join(dir, file)), file)
      })

      it("has four steps, four captions and four callout sets inside the clip", () => {
        assert.equal(manifest.steps.length, 4)
        assert.equal(manifest.captions.length, 4)
        assert.equal(manifest.callouts.length, 4)
        for (const [from, to] of manifest.steps) assert.ok(from >= 0 && to <= manifest.duration + 1e-6 && to > from)
        for (const set of manifest.callouts) assert.ok(set.items.length <= 2, "at most two callouts a step")
      })

      it("carries the plate as the render leaves it, and no working note in a label", () => {
        assert.equal(manifest.backdrop, PLATE)
        for (const set of manifest.callouts) for (const item of set.items) assert.doesNotMatch(`${item.label} ${item.qualifier}`, /to verify|todo|tbc/i)
      })

      it(`says lorry, not truck, in the words a reader sees${PENDING.render.includes(id) ? ": pending re-render" : ""}`, { skip: PENDING.render.includes(id) }, () => {
        // The site writes British English and the figures say "lorry" throughout. "Vacuum truck" stands until the
        // term its source uses is settled.
        const words = JSON.stringify([manifest.meta, manifest.captions, manifest.callouts.map((set) => set.items.map((item) => [item.label, item.qualifier])), (manifest.labels ?? []).map((label) => label.text)])
        assert.doesNotMatch(words.replace(/vacuum truck/gi, ""), /\btrucks?\b/i, "a figure's captions, callouts, labels and key say lorry: the site's copy is British English")
      })

      it("cites only sources that sources.yml holds", () => {
        for (const cited of manifest.sources) assert.ok(pages[cited], cited)
      })
    })
  }

  it("lists as pending every figure whose render predates the pipeline, and no figure that does not exist", () => {
    const legacy = ids.filter((id) => !(JSON.parse(readFileSync(join(ROOT, outputDir(DOSSIER, id), "manifest.json"), "utf8")) as Manifest).encode)
    for (const id of legacy) assert.ok(PENDING.render.includes(id), `${id} has no encode record and is not listed as pending`)
    for (const id of [...PENDING.render, ...PENDING.continuity]) assert.ok(ids.includes(id), id)
  })

  it("does not commit the relay pack (spec.md, reference/, mock-ups)", () => {
    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n")
    assert.deepEqual(
      tracked.filter((file) => /^(spec\.md|reference\/|mockups\/|proof\/)|^(illustrations|public\/dossiers)\/.*(spec\.md|\/reference\/|\/mockups\/|\/proof\/)/.test(file)),
      [],
    )
  })
})
