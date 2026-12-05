// @ts-nocheck
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readdirSync } from "node:fs"
import { join } from "node:path"
import * as THREE from "three"
import { body, clear, hollow } from "./bodies.ts"
import { checkFigure, checkScene, overlapOf, sentence } from "./continuity.ts"

// The continuity check on every committed scene, and on small scenes broken on purpose, one per rule, so each
// rule is known to be able to fail.
const ROOT = process.cwd()
const DOSSIER = "waste-collection"
const SCENES = join(ROOT, "illustrations", DOSSIER)
const ids = readdirSync(SCENES).filter((name) => existsSync(join(SCENES, name, "scene.ts"))).sort()

// Figures not yet brought under the check. A figure leaves this list when it passes; the list ends empty.
const PENDING: string[] = ["bin-lifter-rear", "crane-underground", "one-street", "pneumatic", "sack-to-hopper", "side-loader-arm", "small-vehicles-water", "trade-street"]

describe("the continuity of the scenes", () => {
  for (const id of ids) {
    it(`${id} ${PENDING.includes(id) ? "(pending: not yet under the check)" : "passes"}`, { skip: PENDING.includes(id) }, async () => {
      const incidents = await checkFigure(ROOT, DOSSIER, id)
      assert.deepEqual(incidents.map(sentence), [])
    })
  }
  it("holds no pending figure that no longer exists", () => {
    for (const id of PENDING) assert.ok(ids.includes(id), id)
  })
})

// SYNTHETIC: a pavement, a wall, a person and a wheeled bin, two seconds long, with one fault at a time.
const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); return m }
const person = (id) => {
  const g = new THREE.Group()
  g.add(box(0.3, 0.6, 0.4, 0, 1.2, 0), box(0.22, 0.22, 0.22, 0, 1.65, 0), box(0.14, 0.9, 0.14, 0, 0.45, -0.1), box(0.14, 0.9, 0.14, 0, 0.45, 0.1))
  return body(g, id, "person")
}
const figure = (over = {}) => {
  const f = {
    id: "synthetic",
    duration: 2,
    stills: [0.5, 1.0, 1.4, 1.8],
    steps: [[0, 0.7], [0.7, 1.2], [1.2, 1.6], [1.6, 2]],
    callouts: [[["bin", 1, "Bin", "", 40, -30]], [], [], []],
    anchors: {},
    // what a variant changes
    binAt: (t) => [1 + 0.5 * t, 0, 0],
    walkerAt: (t) => [-0.2 + 0.5 * t, 0, 0],
    camAt: () => ({ pos: new THREE.Vector3(1, 3, 14), target: new THREE.Vector3(1, 1, 0), fov: 20 }),
    anchorAt: (t, bin) => bin.clone().add(new THREE.Vector3(0, 0.5, 0)),
    extra: () => {},
    check: {},
    ...over,
  }
  f.build = ({ scene }) => {
    scene.add(box(40, 1, 20, 0, -0.5, 0)) // the ground: scenery
    const bin = body(new THREE.Group(), "bin", "container"); bin.add(box(0.6, 1, 0.6, 0, 0.5, 0)); scene.add(bin)
    const walker = person("walker"); scene.add(walker)
    const state = { scene, bin, walker }
    f.extra(state)
    return {
      update(t) {
        bin.position.set(...f.binAt(t)); walker.position.set(...f.walkerAt(t))
        f.frame?.(t, state)
        const cam = f.camAt(t)
        cam.anchors = { bin: f.anchorAt(t, bin.position) }
        return cam
      },
      check: { subjects: [["bin"], ["bin"], ["bin"], ["bin"]], people: [["walker"], ["walker"], ["walker"], ["walker"]], anchors: { bin: "bin" }, ...f.check },
    }
  }
  return f
}
const kinds = (f) => checkScene(f).map((n) => `${n.kind}: ${n.who}`)

describe("the continuity check can fail", () => {
  it("passes the sound scene", () => {
    assert.deepEqual(checkScene(figure()).map(sentence), [])
  })

  it("measures how deep two boxes sink into each other, and the gap when they do not", () => {
    const at = (x) => { const m = box(1, 1, 1, x, 0, 0); m.updateMatrixWorld(true); m.geometry.computeBoundingBox(); return { centre: m.position.clone(), axes: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], half: [0.5, 0.5, 0.5] } }
    assert.ok(Math.abs(overlapOf(at(0), at(0.7)) - 0.3) < 1e-9)
    assert.ok(Math.abs(overlapOf(at(0), at(1.5)) + 0.5) < 1e-9)
  })

  it("1. apart: a person inside a container fails, a declared contact does not", () => {
    const inside = { walkerAt: (t) => [1 + 0.5 * t, 0, 0] }
    assert.deepEqual(kinds(figure(inside)).filter((k) => k.startsWith("apart")), ["apart: bin in walker"])
    assert.match(sentence(checkScene(figure(inside))[0]), /apart: bin in walker from 0 to 1\.967 s \(0\.\d\d m deep\)/)
    // a declared grip allows a hand's depth, not a body's; only "inside" allows one within the other
    assert.ok(kinds(figure({ ...inside, check: { contacts: [{ of: ["walker", "bin"] }] } })).includes("apart: bin in walker"))
    const gripping = { walkerAt: (t) => [0.62 + 0.5 * t, 0, 0] }
    assert.ok(kinds(figure(gripping)).includes("apart: bin in walker"))
    assert.ok(!kinds(figure({ ...gripping, check: { contacts: [{ of: ["walker", "bin"] }] } })).some((k) => k.startsWith("apart")))
    assert.ok(!kinds(figure({ ...inside, check: { contacts: [{ of: ["walker", "bin"], inside: true }] } })).some((k) => k.startsWith("apart")))
    // and a contact that has ended no longer excuses it
    assert.ok(kinds(figure({ ...inside, check: { contacts: [{ of: ["walker", "bin"], from: 0, to: 1, inside: true }] } })).includes("apart: bin in walker"))
  })

  it("1. apart: walking through the scenery fails, and a hollow box is not solid", () => {
    const wall = (wrap) => ({ extra: ({ scene }) => scene.add(wrap(box(0.2, 2, 2, 0.4, 1, 0))) })
    assert.ok(kinds(figure(wall((m) => m))).includes("apart: walker in scenery"))
    assert.ok(!kinds(figure(wall(hollow))).includes("apart: walker in scenery"))
  })

  it("2. ground: a body in mid-air or past the end of the ground fails; carried, or declared in flight, it does not", () => {
    assert.deepEqual(kinds(figure({ binAt: (t) => [1 + 0.5 * t, 0.6, 0] })), ["ground: bin"])
    assert.deepEqual(kinds(figure({ binAt: (t) => [1 + 0.5 * t, 0, 12] })).filter((k) => k.startsWith("ground")), ["ground: bin"])
    assert.deepEqual(kinds(figure({ binAt: (t) => [1 + 0.5 * t, 0.6, 0], check: { free: [["bin", 0, 2]] } })), [])
    const carried = { binAt: (t) => [0.3 + 0.5 * t, 0.6, 0], check: { contacts: [{ of: ["walker", "bin"], inside: true }] } }
    assert.ok(!kinds(figure(carried)).some((k) => k.startsWith("ground")))
    // what is carried does not hold its carrier up
    const hovering = { ...carried, walkerAt: (t) => [-0.2 + 0.5 * t, 0.6, 0] }
    assert.ok(kinds(figure(hovering)).includes("ground: walker"))
  })

  it("3. smooth: a jump in one frame fails, and so does vanishing with no event; a cut or an event allows them", () => {
    const jump = { binAt: (t) => [1 + 0.5 * t, 0, t < 1.21 ? 0 : 1.05] }
    assert.deepEqual(kinds(figure(jump)), ["smooth: bin"])
    assert.match(checkScene(figure(jump))[0].detail, /moves at 3\d m\/s/)
    const hop = { binAt: (t) => [1 + 0.5 * t, 0, t < 1.21 ? 0 : 0.1] }
    assert.match(checkScene(figure(hop))[0].detail, /jumps 0\.10 m in one frame/)
    assert.ok(kinds(figure({ walkerAt: (t) => [-0.2 + 0.5 * t + (t > 1.25 ? 6 * (t - 1.25) : 0), 0, 1.5], check: { people: [] } })).includes("smooth: walker"))
    assert.deepEqual(kinds(figure({ ...jump, check: { cuts: [1.21] } })), [])
    const gone = { frame: (t, { bin }) => { bin.visible = t < 1.5 }, stills: [0.5, 1.0, 1.4, 1.45] }
    assert.ok(kinds(figure(gone)).includes("smooth: bin"))
    // a declared event must still happen out of sight, unless it says it is meant to be seen
    assert.match(checkScene(figure({ ...gone, check: { events: [{ id: "bin", at: 1.5 }] } })).find((n) => n.kind === "smooth")!.detail, /vanishes in plain sight/)
    assert.ok(!kinds(figure({ ...gone, check: { events: [{ id: "bin", at: 1.5, seen: true }] } })).includes("smooth: bin"))
    const behind = { ...gone, extra: ({ scene }) => scene.add(box(1.4, 2.4, 0.1, 1.75, 1.2, 2)), check: { events: [{ id: "bin", at: 1.5 }], subjects: [], anchors: { bin: null } } }
    assert.ok(!kinds(figure(behind)).includes("smooth: bin"))
    const spin = { frame: (t, { walker }) => { walker.rotation.y = t < 1.2 ? 0 : 1.5 } }
    assert.deepEqual(kinds(figure(spin)), ["smooth: walker"])
    // and a still taken while something named is moving is not a held frame
    assert.deepEqual(kinds(figure({ frame: (t, { walker }) => { walker.rotation.y = t < 1.0 ? 0 : 1.5 } })), ["held: still 2", "smooth: walker"])
    assert.ok(kinds(figure({ binAt: (t) => [1 + 50 * t, 0, 0], check: { subjects: [] } })).includes("smooth: bin"))
  })

  it("4. framed: a subject out of the frame fails, and so does an anchor off its body or off the frame", () => {
    assert.ok(kinds(figure({ binAt: (t) => [8 + 0.5 * t, 0, 0], check: { anchors: { bin: null } } })).includes("framed: bin"))
    assert.deepEqual(kinds(figure({ anchorAt: (t, bin) => bin.clone().add(new THREE.Vector3(-1.2, 0.5, 0)) })), ["framed: anchor bin"])
    assert.deepEqual(kinds(figure({ anchorAt: () => new THREE.Vector3(30, 0, 0) })), ["framed: anchor bin"])
    assert.deepEqual(kinds(figure({ check: { anchors: {} } })), ["framed: anchor bin"])
    assert.deepEqual(kinds(figure({ callouts: [[["lid", 1, "Lid", "", 40, -30]], [], [], []] })), ["framed: anchor lid"])
  })

  it("5. held: a still on a moving camera fails", () => {
    const pan = { camAt: (t) => ({ pos: new THREE.Vector3(1 + (t > 0.9 && t < 1.1 ? (t - 0.9) * 2 : t >= 1.1 ? 0.4 : 0), 3, 14), target: new THREE.Vector3(1, 1, 0), fov: 20 }) }
    assert.deepEqual(kinds(figure(pan)), ["held: still 2"])
  })

  it("6. people: a person hidden behind something fails, a clear pane does not hide, and two people must not merge", () => {
    const screen = (wrap) => ({ extra: ({ scene }) => scene.add(wrap(box(3, 2.4, 0.1, 0.3, 1.2, 2))) })
    assert.deepEqual([...new Set(kinds(figure(screen((m) => m))))], ["framed: anchor bin", "framed: bin", "people: walker"])
    assert.match(checkScene(figure(screen((m) => m))).find((n) => n.who === "anchor bin")!.detail, /hidden behind scenery at still 1/)
    assert.deepEqual(kinds(figure(screen(clear))), [])
    const second = { extra: (s) => { s.other = person("other"); s.scene.add(s.other) }, frame: (t, s) => s.other.position.set(-0.2 + 0.5 * t, 0, -0.9), check: { people: [["walker", "other"], [], [], []] } }
    assert.ok(kinds(figure(second)).includes("people: walker and other"))
    assert.deepEqual(kinds(figure({ ...second, frame: (t, s) => s.other.position.set(-0.75 + 0.5 * t, 0, -0.9) })), [])
  })
})
