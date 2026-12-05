// @ts-nocheck
// The continuity check: a figure's scene is stepped through every frame of its clip, in Node, with no pixels,
// and what it does is held against what a solid world allows. It is what keeps a hand-keyed animation honest:
// the render script refuses to encode a figure that fails it, and `npm test` runs it over every scene.
//
//   1. apart      a person, a container or a bag never passes through another body beyond a small tolerance,
//                 except in a declared contact: as deep as a grip (hand on handle, lip on comb), or wholly,
//                 where the contact says one is inside the other (waste in the bin, a bag in a box)
//   2. ground     every body stands on something (a vehicle on its plinth, a step on its brackets) unless it is
//                 carried, hung, or declared in flight
//   3. smooth     nothing jumps: no position or joint changes in one frame out of all proportion to the frames
//                 on either side, and nothing appears or vanishes without a declared event or a cut
//   4. framed     the moving part of each step is in the frame at the step's still and for most of its window,
//                 and each callout's anchor lands on the body it names, inside the frame
//   5. held       each still falls on a camera at rest (no camera motion within 0.2 s either side)
//   6. people     a person a step is about is mostly unhidden at its still and for most of its window, and two
//                 such people never merge into one silhouette
//
// Solids are the oriented boxes of the scene's own meshes (a person is its torso, head, arms and legs), grouped
// into the bodies the scene names with bodies.ts; what it does not name is the scenery. Each finding is an
// incident: a kind, the bodies, and the span of clip time it lasts.
import * as THREE from "three"
import { pathToFileURL } from "node:url"
import { join } from "node:path"
import { SETTINGS, metaFile, sceneFile } from "./render-config.ts"

export const LIMITS = {
  overlap: 0.04, // metres two bodies may sink into each other before it is a fault
  grip: 0.12, // metres two bodies in a declared contact may: a hand round a handle, a lip on a comb
  support: 0.15, // metres a foot may be above what it stands on
  touch: 0.1, // metres within which a declared contact counts as holding
  speed: 36, // metres a second any part may move, unless its body says otherwise
  pace: { person: 4, container: 4, vehicle: 20 }, // metres a second a body of that kind may travel as a whole
  jump: { move: 0.06, turn: 0.3, ratio: 4 }, // a kick this large (m), or a turn this large (rad) and this many times its neighbours, is a pop
  still: { move: 0.02, turn: 0.05 }, // what a named body may move in one frame (m, rad) at a still
  margin: 8, // stage pixels a subject's centre keeps from the frame's edge
  inFrame: 0.9, // share of a subject's projected box that must be in frame at the still
  size: 12, // stage pixels a subject is at least across at its still
  window: 0.8, // share of a step's window a subject (or a person) must satisfy its rule
  hold: 0.2, // seconds of camera rest either side of a still
  seen: 0.5, // share of a person's parts that must be unhidden
  gone: 3, // frames a person a step is about may be wholly hidden or absent
  merged: 0.25, // share of the smaller silhouette another person's may cover
}
const DYNAMIC = new Set(["person", "container", "bag", "vehicle"])
// What may carry what: a contact holds a body up only when the other is of a kind that can bear it (a bag in a
// hand does not hold the person up).
const BEARS = { person: ["vehicle", "part", "prop"], container: ["vehicle", "part", "person"], vehicle: ["vehicle", "part", "prop"] }
const ASPECT = SETTINGS.clip.width / SETTINGS.clip.height
const STAGE = SETTINGS.stage

// ---------------------------------------------------------------- a scene, loaded without a browser
const stubDocument = () => {
  if (globalThis.document) return
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true })
  globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) }
}
export const loadFigure = async (root, dossier, id) => {
  stubDocument()
  const scene = await import(pathToFileURL(join(root, sceneFile(dossier, id))).href)
  const words = await import(pathToFileURL(join(root, metaFile(dossier, id))).href)
  return { id, build: scene.build, duration: scene.duration, stills: scene.stills, steps: words.steps, callouts: words.callouts, anchors: words.anchors ?? {}, labels: words.labels ?? [] }
}

// ---------------------------------------------------------------- boxes
const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
const solid = (mesh) => {
  const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
  return !(m?.isShadowMaterial || (m?.transparent && m.opacity < 0.05))
}
const bodyOf = (o) => { for (let p = o; p; p = p.parent) if (p.userData?.body) return p.userData.body; return SCENERY }
const SCENERY = { id: "scenery", kind: "prop" }

// The oriented box of a mesh: its geometry's bounding box carried by its world matrix.
const boxOf = (mesh) => {
  const g = mesh.geometry
  if (!g.boundingBox) g.computeBoundingBox()
  const c = g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  const m = mesh.matrixWorld.elements
  const axes = [0, 4, 8].map((k) => new THREE.Vector3(m[k], m[k + 1], m[k + 2]))
  // a ball's bounding box has corners the ball never reaches: its box is drawn in to the ball's own reach
  const round = /Icosahedron|Sphere|Dodecahedron|Octahedron/.test(g.type) ? 0.72 : 1
  const half = [s.x, s.y, s.z].map((h, k) => h * axes[k].length() * round)
  axes.forEach((a) => a.normalize())
  const centre = c.applyMatrix4(mesh.matrixWorld)
  const reach = (k) => Math.abs(axes[0].getComponent(k)) * half[0] + Math.abs(axes[1].getComponent(k)) * half[1] + Math.abs(axes[2].getComponent(k)) * half[2]
  const r = [reach(0), reach(1), reach(2)]
  return { mesh, centre, axes, half, min: [centre.x - r[0], centre.y - r[1], centre.z - r[2]], max: [centre.x + r[0], centre.y + r[1], centre.z + r[2]] }
}
export const corners = (b) => {
  const out = []
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1])
    out.push(b.centre.clone().addScaledVector(b.axes[0], i * b.half[0]).addScaledVector(b.axes[1], j * b.half[1]).addScaledVector(b.axes[2], k * b.half[2]))
  return out
}
// How far two oriented boxes sink into each other (separating-axis test): positive is the depth of the
// shallowest overlap, negative the gap along the best separating axis.
export const overlapOf = (a, b) => {
  const d = b.centre.clone().sub(a.centre)
  let least = Infinity
  const test = (axis) => {
    const n = axis.lengthSq()
    if (n < 1e-8) return
    axis.multiplyScalar(1 / Math.sqrt(n))
    const ra = a.half[0] * Math.abs(a.axes[0].dot(axis)) + a.half[1] * Math.abs(a.axes[1].dot(axis)) + a.half[2] * Math.abs(a.axes[2].dot(axis))
    const rb = b.half[0] * Math.abs(b.axes[0].dot(axis)) + b.half[1] * Math.abs(b.axes[1].dot(axis)) + b.half[2] * Math.abs(b.axes[2].dot(axis))
    least = Math.min(least, ra + rb - Math.abs(d.dot(axis)))
  }
  for (const u of a.axes) test(u.clone())
  for (const v of b.axes) test(v.clone())
  for (const u of a.axes) for (const v of b.axes) test(u.clone().cross(v))
  return least
}
const apartAabb = (a, b, pad) => a.min[0] > b.max[0] + pad || b.min[0] > a.max[0] + pad || a.min[1] > b.max[1] + pad || b.min[1] > a.max[1] + pad || a.min[2] > b.max[2] + pad || b.min[2] > a.max[2] + pad

// ---------------------------------------------------------------- one frame of the world
const snapshot = (scene) => {
  scene.updateMatrixWorld(true)
  const bodies = new Map()
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry) return
    const tag = bodyOf(o)
    let entry = bodies.get(tag.id)
    if (!entry) bodies.set(tag.id, (entry = { ...tag, boxes: [], shown: false }))
    if (!visible(o) || !solid(o)) return
    entry.shown = true
    entry.boxes.push({ ...boxOf(o), hollow: Boolean(o.userData.hollow), clear: Boolean(o.userData.clear) })
  })
  return bodies
}
const cameraOf = (cam) => {
  const c = new THREE.PerspectiveCamera(cam.fov ?? 20, ASPECT, 0.5, 200)
  c.position.copy(cam.pos); c.lookAt(cam.target); c.updateProjectionMatrix(); c.updateMatrixWorld(true)
  return c
}
// A world point in stage pixels, and whether it is in front of the camera.
const project = (camera, v) => { const p = v.clone().project(camera); return { x: ((p.x + 1) / 2) * STAGE.width, y: ((1 - p.y) / 2) * STAGE.height, front: p.z < 1 } }
const rectOf = (camera, boxes) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, front = true
  for (const b of boxes) for (const v of corners(b)) { const p = project(camera, v); front = front && p.front; x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y) }
  return { x0, y0, x1, y1, front }
}
const area = (r) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0)
const clip = (r, s) => ({ x0: Math.max(r.x0, s.x0), y0: Math.max(r.y0, s.y0), x1: Math.min(r.x1, s.x1), y1: Math.min(r.y1, s.y1) })
const FRAME = { x0: 0, y0: 0, x1: STAGE.width, y1: STAGE.height }

// ---------------------------------------------------------------- the check
const between = (t, from, to) => t >= (from ?? -Infinity) - 1e-6 && t <= (to ?? Infinity) + 1e-6

export const checkScene = (figure, { fps = SETTINGS.fps } = {}) => {
  const scene = new THREE.Scene()
  const built = figure.build({ scene, THREE }, {})
  const rules = { contacts: [], cuts: [], events: [], free: [], subjects: [], people: [], anchors: {}, ...(built.check ?? {}) }
  const count = Math.ceil(figure.duration * fps)
  const time = (i) => i / fps
  const found = [] // { kind, who, i, detail }
  const note = (kind, who, i, detail) => found.push({ kind, who, i, detail })
  // A declared contact: { of: [a, b], from?, to?, inside? }. The two may touch, and sink into each other as far
  // as a grip does; with `inside` one may be wholly within the other (waste in a bin, a bag in a box).
  const contactOf = (a, b, t) => rules.contacts.find((c) => ((c.of[0] === a && c.of[1] === b) || (c.of[0] === b && c.of[1] === a)) && between(t, c.from, c.to))
  const contact = (a, b, t) => Boolean(contactOf(a, b, t))
  const cutAt = (i) => rules.cuts.some((t) => t > time(i - 1) + 1e-9 && t <= time(i) + 1e-9)

  // The share of a body's parts whose centres the camera sees: in frame, and with nothing of another body in
  // the way (a clear pane is not in the way).
  const raycaster = new THREE.Raycaster()
  const unhidden = (camera, a, meshes) => {
    const own = new Set(a.boxes.map((p) => p.mesh)), others = meshes.filter((m) => !own.has(m))
    let seen = 0
    for (const part of a.boxes) {
      const at = project(camera, part.centre)
      if (!at.front || at.x < 0 || at.x > STAGE.width || at.y < 0 || at.y > STAGE.height) continue
      const dir = part.centre.clone().sub(camera.position), dist = dir.length()
      raycaster.set(camera.position, dir.normalize()); raycaster.far = dist - 0.05
      if (!raycaster.intersectObjects(others, false).length) seen++
    }
    return a.boxes.length ? seen / a.boxes.length : 0
  }
  const frames = []
  const pending = [] // declared appearances and vanishings, judged for sight once every frame is in
  let before = null // the tracked transforms of the previous frame
  const track = []
  scene.traverse((o) => { if (o !== scene) track.push(o) })

  for (let i = 0; i < count; i++) {
    const t = time(i)
    const cam = built.update(t)
    const bodies = snapshot(scene)
    const camera = cameraOf(cam)
    const list = [...bodies.values()]

    // 1. apart
    for (const a of list) {
      if (!DYNAMIC.has(a.kind) || !a.shown) continue
      for (const b of list) {
        if (a === b || !b.shown || (DYNAMIC.has(b.kind) && b.id < a.id)) continue
        const touching = contactOf(a.id, b.id, t)
        if (touching?.inside) continue
        let worst = 0
        for (const p of a.boxes) { if (p.hollow) continue; for (const q of b.boxes) { if (q.hollow || apartAabb(p, q, 0)) continue; worst = Math.max(worst, overlapOf(p, q)) } }
        if (worst > (touching ? LIMITS.grip : LIMITS.overlap)) note("apart", `${a.id} in ${b.id}`, i, `${worst.toFixed(2)} m deep`)
      }
    }

    // 2. ground: each foot of a body (a part whose underside is the body's lowest) has something under it
    for (const a of list) {
      if (!a.shown || a.id === SCENERY.id || a.kind === "part" || a.rests === false) continue
      if (rules.free.some(([id, from, to]) => id === a.id && between(t, from, to))) continue
      const low = Math.min(...a.boxes.map((p) => p.min[1]))
      const held = list.some((b) => b !== a && b.shown && (BEARS[a.kind] ?? [b.kind]).includes(b.kind) && contact(a.id, b.id, t) && a.boxes.some((p) => b.boxes.some((q) => !apartAabb(p, q, LIMITS.touch) && overlapOf(p, q) > -LIMITS.touch)))
      if (held) continue
      for (const foot of a.boxes.filter((p) => p.min[1] <= low + 0.05)) {
        let under = -Infinity
        for (const b of list) {
          if (b === a || !b.shown) continue
          for (const q of b.boxes) if (!q.hollow && foot.centre.x >= q.min[0] && foot.centre.x <= q.max[0] && foot.centre.z >= q.min[2] && foot.centre.z <= q.max[2] && q.max[1] <= foot.min[1] + 0.5) under = Math.max(under, q.max[1])
        }
        if (foot.min[1] - under > LIMITS.support) { note("ground", a.id, i, under === -Infinity ? "nothing under it" : `${(foot.min[1] - under).toFixed(2)} m above what is under it`); break }
      }
    }

    // 3. smooth: the transforms of every object, for the pass after the loop; appearances now
    const now = new Map()
    for (const o of track) {
      const tag = bodyOf(o)
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3()
      o.matrixWorld.decompose(p, q, s)
      now.set(o, { p, q, shown: visible(o), id: tag.id, speed: tag.speed ?? (o.userData.body ? LIMITS.pace[tag.kind] ?? LIMITS.speed : LIMITS.speed), label: o.name || (o.isMesh ? `a ${o.geometry.type.replace("Geometry", "").toLowerCase()}` : "a group") })
    }
    if (before && !cutAt(i)) {
      for (const a of list) {
        const was = before.bodies.get(a.id)?.shown ?? false
        if (was === a.shown || a.id === SCENERY.id) continue
        const event = rules.events.find((e) => e.id === a.id && Math.abs(e.at - t) <= 1.5 / fps)
        if (!event) note("smooth", a.id, i, a.shown ? "appears with no declared event" : "vanishes with no declared event")
        // A declared event still has to happen out of sight (behind a door, inside a hopper), unless it says
        // it is meant to be seen (`seen: true`: waste that lands and is drawn as part of a heap).
        else if (!event.seen) pending.push({ id: a.id, i, appears: a.shown })
      }
    }

    // 6. people: how much of each person is unhidden, and where their silhouettes are
    const people = {}
    const meshes = []
    for (const b of list) for (const q of b.boxes) if (!q.clear) meshes.push(q.mesh)
    for (const a of list) if (a.kind === "person" && a.shown) people[a.id] = { seen: unhidden(camera, a, meshes), rect: rectOf(camera, a.boxes) }

    // Sight lines are cast now, while the scene stands at this frame: each step's subjects and callout anchors at
    // the step's still, and a body with a declared event around it.
    const sight = {}, blocked = {}
    figure.steps.forEach((_, step) => {
      if (Math.round(figure.stills[step] * fps) !== i) return
      for (const id of rules.subjects[step] ?? []) { const b = bodies.get(id); if (b?.shown) sight[id] = unhidden(camera, b, meshes) }
      for (const [key] of figure.callouts[step] ?? []) {
        const id = rules.anchors[key], fixed = figure.anchors[key], world = (cam.anchors ?? {})[key] ?? (fixed ? new THREE.Vector3(...fixed) : null)
        if (!id || !world || !bodies.get(id)?.shown) continue
        const own = new Set(bodies.get(id).boxes.map((q) => q.mesh))
        const dir = world.clone().sub(camera.position), dist = dir.length()
        raycaster.set(camera.position, dir.normalize()); raycaster.far = dist - 0.15
        const hit = raycaster.intersectObjects(meshes.filter((m) => !own.has(m)), false)[0]
        if (hit) blocked[key] = bodyOf(hit.object).id
      }
    })
    for (const e of rules.events) if (Math.abs(e.at - t) <= 2.5 / fps) { const b = bodies.get(e.id); if (b?.shown) sight[e.id] = unhidden(camera, b, meshes) }

    frames.push({ t, sight, blocked, cam: { pos: cam.pos.clone(), target: cam.target.clone(), fov: cam.fov ?? 20 }, camera, bodies, anchors: cam.anchors ?? {}, people, now })
    before = { bodies, camera }
  }

  // 3. smooth, second half: faster than the body may go, or a step that is not the motion on either side of it:
  // the change of an object's displacement from the frame before AND to the frame after is large (a teleport,
  // a 15 cm drop off a kerb in one frame), or it turns many times more than its neighbours do.
  const stepOfObject = (o, j) => { if (j < 1 || j >= count || cutAt(j)) return null; const x = frames[j - 1].now.get(o), y = frames[j].now.get(o); return x.shown && y.shown ? { v: y.p.clone().sub(x.p), turn: x.q.angleTo(y.q) } : null }
  for (const o of track) {
    for (let i = 1; i < count; i++) {
      const here = stepOfObject(o, i)
      if (!here) continue
      const b = frames[i].now.get(o), move = here.v.length()
      if (move * fps > b.speed) { note("smooth", b.id, i, `${b.label} moves at ${(move * fps).toFixed(0)} m/s`); continue }
      const sides = [stepOfObject(o, i - 1), stepOfObject(o, i + 1)].filter(Boolean)
      if (!sides.length) continue
      const { jump } = LIMITS
      const kick = Math.min(...sides.map((s) => here.v.distanceTo(s.v)))
      // something in flight may stop dead where it lands
      const landing = rules.free.some(([id, from, to]) => id === b.id && between(time(i), from - 2 / fps, to + 2 / fps))
      if (kick > jump.move && !landing) note("smooth", b.id, i, `${b.label} jumps ${kick.toFixed(2)} m in one frame`)
      else if (here.turn > jump.turn && sides.every((s) => here.turn > jump.ratio * s.turn + 0.02)) note("smooth", b.id, i, `${b.label} turns ${here.turn.toFixed(2)} rad in one frame`)
    }
  }

  // 3. smooth, appearances: a declared event still has to happen out of sight (behind a door, inside a hopper),
  // unless it says it is meant to be seen (`seen: true`: waste that lands and is drawn as part of a heap).
  for (const e of pending) {
    const seen = frames[e.appears ? e.i : e.i - 1].sight[e.id] ?? 0
    if (seen > 0) note("smooth", e.id, e.i, e.appears ? "appears in plain sight" : "vanishes in plain sight")
  }

  // 4. framed, 5. held, 6. people: per step
  const frameAt = (t) => frames[Math.min(count - 1, Math.max(0, Math.round(t * fps)))]
  const centreIn = (r) => { const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2; return r.front && cx >= LIMITS.margin && cx <= STAGE.width - LIMITS.margin && cy >= LIMITS.margin && cy <= STAGE.height - LIMITS.margin }
  figure.steps.forEach(([from, to], step) => {
    const still = figure.stills[step], at = frameAt(still), si = Math.round(still * fps)
    const span = frames.filter((f) => f.t >= from && f.t < to)

    // 5. held
    for (const f of frames) {
      if (Math.abs(f.t - still) > LIMITS.hold + 1e-6) continue
      if (f.cam.pos.distanceTo(at.cam.pos) > 1e-4 || f.cam.target.distanceTo(at.cam.target) > 1e-4 || Math.abs(f.cam.fov - at.cam.fov) > 1e-4) { note("held", `still ${step + 1}`, si, `the camera moves within ${LIMITS.hold} s of ${still} s`); break }
    }

    // 5. held, the scene too: a still is a settled frame, so nothing named is moving through it
    for (const j of [si, si + 1]) {
      const moving = track.map((o) => ({ o, s: stepOfObject(o, j) })).find(({ o, s }) => s && frames[j].now.get(o).id !== SCENERY.id && (s.v.length() > LIMITS.still.move || s.turn > LIMITS.still.turn))
      if (moving) { note("held", `still ${step + 1}`, si, `${frames[j].now.get(moving.o).id} is moving at ${still} s`); break }
    }

    // 4. framed: the subjects
    for (const id of rules.subjects[step] ?? []) {
      const b = at.bodies.get(id)
      if (!b?.shown) { note("framed", id, si, `the subject of step ${step + 1} is not there at its still`); continue }
      const r = rectOf(at.camera, b.boxes)
      if (!centreIn(r) || area(clip(r, FRAME)) < LIMITS.inFrame * area(r)) note("framed", id, si, `the subject of step ${step + 1} is not in frame at its still`)
      else if (Math.min(r.x1 - r.x0, r.y1 - r.y0) < LIMITS.size) note("framed", id, si, `the subject of step ${step + 1} is ${Math.min(r.x1 - r.x0, r.y1 - r.y0).toFixed(0)} px across at its still`)
      else if ((at.sight[id] ?? 0) < LIMITS.seen) note("framed", id, si, `the subject of step ${step + 1} is hidden at its still (${Math.round((at.sight[id] ?? 0) * 100)} % unhidden)`)
      const there = span.filter((f) => f.bodies.get(id)?.shown)
      const ok = there.filter((f) => centreIn(rectOf(f.camera, f.bodies.get(id).boxes)))
      if (there.length && ok.length < LIMITS.window * there.length) note("framed", id, Math.round(from * fps), `in frame for ${Math.round((100 * ok.length) / there.length)} % of step ${step + 1}`)
    }
    // 4. framed: the callouts' anchors
    for (const [key] of figure.callouts[step] ?? []) {
      const fixed = figure.anchors[key]
      const world = at.anchors[key] ?? (fixed ? new THREE.Vector3(...fixed) : null)
      if (!world) { note("framed", `anchor ${key}`, si, `step ${step + 1} hangs a callout on an anchor the scene does not give`); continue }
      const p = project(at.camera, world)
      if (!p.front || p.x < 12 || p.x > STAGE.width - 12 || p.y < 12 || p.y > STAGE.height - 12) { note("framed", `anchor ${key}`, si, `off the frame at still ${step + 1} (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`); continue }
      const id = rules.anchors[key]
      if (id === undefined) { note("framed", `anchor ${key}`, si, `names no body (declare check.anchors.${key})`); continue }
      if (id === null) continue // an anchor on something that is not a body (a band on the road, a place)
      const b = at.bodies.get(id)
      if (!b?.shown) { note("framed", `anchor ${key}`, si, `its body ${id} is not there at still ${step + 1}`); continue }
      const r = rectOf(at.camera, b.boxes)
      if (p.x < r.x0 - 6 || p.x > r.x1 + 6 || p.y < r.y0 - 6 || p.y > r.y1 + 6) note("framed", `anchor ${key}`, si, `not on ${id} at still ${step + 1}`)
      else if (at.blocked[key]) note("framed", `anchor ${key}`, si, `hidden behind ${at.blocked[key]} at still ${step + 1}`)
    }

    // 6. people
    const named = rules.people[step] ?? []
    for (const id of named) {
      const p = at.people[id]
      if (!p) { note("people", id, si, `step ${step + 1} is about a person who is not there at its still`); continue }
      if (p.seen < LIMITS.seen) note("people", id, si, `${Math.round(p.seen * 100)} % unhidden at still ${step + 1}`)
      const there = span.filter((f) => f.people[id])
      const ok = there.filter((f) => f.people[id].seen >= LIMITS.seen)
      if (there.length && ok.length < LIMITS.window * there.length) note("people", id, Math.round(from * fps), `mostly unhidden for only ${Math.round((100 * ok.length) / there.length)} % of step ${step + 1}`)
      // never wholly out of sight for more than a blink, unless an event says he leaves or enters there
      let run = 0
      for (const f of span) {
        run = (f.people[id]?.seen ?? 0) > 0 ? 0 : run + 1
        if (run === LIMITS.gone + 1 && !rules.events.some((e) => e.id === id && Math.abs(e.at - f.t) <= (LIMITS.gone + 2) / fps)) note("people", id, Math.round(f.t * fps), `out of sight during step ${step + 1}`)
      }
    }
    for (let a = 0; a < named.length; a++) for (let b = a + 1; b < named.length; b++) {
      const merged = (f) => { const x = f.people[named[a]], y = f.people[named[b]]; return x && y && area(clip(x.rect, y.rect)) > LIMITS.merged * Math.min(area(x.rect), area(y.rect)) }
      if (merged(at)) note("people", `${named[a]} and ${named[b]}`, si, `one silhouette at still ${step + 1}`)
      const both = span.filter((f) => f.people[named[a]] && f.people[named[b]])
      if (both.length && both.filter(merged).length > (1 - LIMITS.window) * both.length) note("people", `${named[a]} and ${named[b]}`, Math.round(from * fps), `one silhouette for much of step ${step + 1}`)
    }
  })

  // 4. framed: the labels that stay for the whole figure sit inside the frame (they are placed at the first still)
  for (const [key, text, dx = 0, dy = 0] of figure.labels ?? []) {
    const at = frameAt(figure.stills[0]), fixed = figure.anchors[key]
    const world = at.anchors[key] ?? (fixed ? new THREE.Vector3(...fixed) : null)
    if (!world) { note("framed", `label ${text}`, 0, "hangs on an anchor the scene does not give"); continue }
    const p = project(at.camera, world)
    if (!p.front || p.x + dx < 12 || p.x + dx > STAGE.width - 12 || p.y + dy < 8 || p.y + dy > STAGE.height - 8) note("framed", `label ${text}`, 0, `off the frame (${(p.x + dx).toFixed(0)}, ${(p.y + dy).toFixed(0)})`)
  }

  // Findings that follow each other frame to frame are one incident.
  const incidents = []
  for (const f of found.sort((a, b) => (a.kind + a.who).localeCompare(b.kind + b.who) || a.i - b.i)) {
    const last = incidents.at(-1)
    if (last && last.kind === f.kind && last.who === f.who && f.i - last.to <= 2) { last.to = f.i; if (f.detail > last.worst) last.worst = f.detail }
    else incidents.push({ kind: f.kind, who: f.who, from: f.i, to: f.i, worst: f.detail })
  }
  return incidents.map((n) => ({ kind: n.kind, who: n.who, from: Number(time(n.from).toFixed(3)), to: Number(time(n.to).toFixed(3)), detail: n.worst }))
}

export const KINDS = ["apart", "ground", "smooth", "framed", "held", "people"]
export const tally = (incidents) => Object.fromEntries(KINDS.map((kind) => [kind, incidents.filter((n) => n.kind === kind).length]))
export const sentence = (n) => `${n.kind}: ${n.who} ${n.from === n.to ? `at ${n.from} s` : `from ${n.from} to ${n.to} s`} (${n.detail})`

export const checkFigure = async (root, dossier, id) => checkScene(await loadFigure(root, dossier, id))
