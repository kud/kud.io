// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/bin-lifter-rear: the bin on the lifter, and who brings it. The loader, a two-wheel bin tipped back
// on its wheels in his hands, pushes it from the pavement, down the kerb, to the tailgate; he sets it upright and its lip
// locks on the comb (drawn schematic: comb pitch and chair are not published, the EN tables being paywalled); he
// steps back; the near half of the tailgate fades to a section, the lifter raises the bin and tips it into the
// hopper opening, the lid falling open by gravity, and the waste falls from its mouth into the hopper; the
// lifter returns it and the loader pulls it back to its spot by the handle. The four-wheel trunnion variant
// exists and is not drawn (STD-05).
import { THREE, M, cutMaterials, rodBetween } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, seg, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, face, bin2, shade } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body, hollow } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 12.45
export const stills = [0.25, 3.1, 6.05, 12.25]
export { steps, captions, callouts, meta } from "./meta.ts"

const T = {
  roll: [0.3, 2.3], offer: [2.4, 2.8], release: [3.35, 3.65], aside: [3.4, 4.1], cutaway: [3.4, 4.0],
  rise: [4.1, 4.6], tip: [4.55, 5.8], pour: 6.3, untip: [7.3, 8.55], lower: [8.45, 8.95], whole: [8.5, 9.1],
  comeback: [8.55, 9.25], grip: [9.15, 9.45], tiltBack: [9.45, 9.8], back: [9.75, 11.7], settle: [11.7, 12.0],
}
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const KERB = 0.15       // the pavement above the road
const LEAN = 0.3        // how far back the bin is tipped on its wheels to be wheeled, radians
const AXLE = V(0.2, 0.11, 0) // the wheels' axle, in the bin's own frame
const HANDLE = V(0.34, 0.95, 0)
const RISE = 0.25, TIP = 2.356 // the lift that brings the lip level with the hopper's sill, and the tip: 135 degrees
const STANCE = 0.65     // the loader stands this far behind the axle
const STRIDE = 1.5      // metres walked in one cycle of the gait

export function build(studio) {
  const { scene } = studio
  roadPlinth(scene, -12, 16, { paveDepth: 4.5 })
  const sch = cutMaterials()
  const truck = new THREE.Group(); scene.add(truck)
  const rl = rearLoader(truck, { comb: sch.schematic })
  const lifter = rl.lifter
  const PIV = V(rl.END + 0.22, 1.05, 0)
  // the packer plate is drawn back out of the mouth: the hopper stands open to take the bin's load
  rl.plate.visible = false
  // what the continuity check is told: the lorry, and the lifter that rises and tips on it
  body(truck, "lorry", "vehicle")
  body(lifter.rise, "lifter", "part")
  truck.traverse((o) => {
    if (!o.isMesh) return
    // the hopper's dark cavity behind the mouth: a box drawn for the void the lid and the waste fall into
    if (o.material === M.void) hollow(o)
    // the tailgate's side profile (two extruded halves and the cut face between them): its bounding box also
    // covers the open mouth, a notch 0.32 m deep, which is where the tipped bin puts its mouth and its lid
    const g = o.geometry
    if (g.type === "ExtrudeGeometry" || g.type === "ShapeGeometry") { g.computeBoundingBox(); if (g.boundingBox.max.x > rl.END - 0.1) hollow(o) }
  })
  // the fittings of the tailgate's near side at the tail (lamps, crew step, grab handle): they go with the near
  // half when it fades to the section, so each gets its own copy of its material to fade with
  const nearFittings = truck.children.filter((o) => o.isMesh && o.position.z > 0.75 && o.position.x > rl.END - 0.6)
  for (const o of nearFittings) { o.material = o.material.clone(); o.material.transparent = true }
  // the lifter's two rams, redrawn here so that they follow the lifter round as it tips
  const rods = truck.children.filter((o) => o.isMesh && o.material === M.rod).slice(-2)
  const rams = rods.map((rod, k) => ({ rod, bar: truck.children[truck.children.indexOf(rod) - 1], s: k ? 1 : -1 }))

  const bin = bin2({ body: M.accent, lid: M.accentLight }); scene.add(bin.group)
  bin.group.matrixAutoUpdate = false
  body(bin.group, "bin", "container")
  const p = person(); scene.add(p.group)
  body(p.group, "loader", "person")

  // the way in, drawn for the axle: from the spot on the pavement straight down the kerb, then round to the
  // lifter, arriving square along -x. Sampled by length, so the pace and the gait follow the distance covered.
  const E = V(PIV.x + bin.depth / 2 + AXLE.x, 0, 0), S = V(7.75, 0, 2.1), C = V(7.75, 0, 0)
  const bez = (u) => { const a = 1 - u; return V(a * a * S.x + 2 * a * u * C.x + u * u * E.x, 0, a * a * S.z + 2 * a * u * C.z + u * u * E.z) }
  const tan = (u) => { const a = 1 - u; return V(2 * a * (C.x - S.x) + 2 * u * (E.x - C.x), 0, 2 * a * (C.z - S.z) + 2 * u * (E.z - C.z)).normalize() } // towards the truck
  const N = 240, lengths = [0]
  for (let i = 1; i <= N; i++) lengths.push(lengths[i - 1] + bez(i / N).distanceTo(bez((i - 1) / N)))
  const LENGTH = lengths[N]
  const uAt = (s) => { s = clamp(s, 0, LENGTH); let i = 1; while (i < N && lengths[i] < s) i++; return (i - 1 + (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1])) / N }
  // metres covered along the way at t: out to the lifter, and back again
  const along = (t) => LENGTH * (seg(t, ...T.roll) - seg(t, ...T.back))
  // the wheels roll off the kerb's edge: the axle comes down over the 30 cm past it
  const wheelY = (z) => KERB * smooth((z - 1.3) / 0.3)
  // the loader steps off the kerb where his feet pass the edge together (the gait is timed for it below)
  const stepY = (z) => KERB * smooth((z - 1.33) / 0.27)
  // the length at which the loader, a stance behind the axle, is at the kerb's edge: his feet are together there
  let sKerb = 0
  for (let i = 0; i <= N; i++) { const u = i / N, g = bez(u), tg = tan(u); if (g.z - tg.z * STANCE > 1.6) sKerb = lengths[i] }

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion()
  // the bin on its wheels at `s` metres along the way, tipped back by `lean` about the axle
  const binOnGround = (s, lean) => {
    const u = uAt(s), g = bez(u), tg = tan(u)
    g.y = AXLE.y + wheelY(g.z)
    Q.setFromEuler(new THREE.Euler(0, Math.atan2(tg.z, -tg.x), 0))
    M4.compose(g, Q, V(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationZ(-lean)).multiply(new THREE.Matrix4().makeTranslation(-AXLE.x, -AXLE.y, 0))
    return { g, tg }
  }
  const WIDE = camAt(V(7.1, 1.0, 1.3), 21, 52, 22), CLOSE = camAt(V(6.5, 1.2, 0.3), 12.5, 50, 16), SIDE = camAt(V(6.65, 1.45, 0), 11, 6, 9)
  const camera = cameraOf([
    [0, WIDE], [2.2, WIDE], [2.8, CLOSE], [3.35, CLOSE], [4.05, SIDE], [8.95, SIDE], [9.6, WIDE], [duration, WIDE],
  ])

  // the waste: schematic pieces that slide out of the tipped bin's mouth and fall into the hopper
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const waste = body(new THREE.Group(), "waste", "bag"); scene.add(waste)
  const bits = Array.from({ length: 14 }, (_, i) => { const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.05, 0), [M.white, M.steel, M.mid][i % 3])); waste.add(m); return { m, d: rnd() * 0.45, dx: -0.05 + rnd() * 0.25, dz: (rnd() - 0.5) * 0.36 } })
  const FALL = 0.55 // how long each piece takes from the bin to the hopper
  const spill = [T.pour + Math.min(...bits.map((b) => b.d)), T.pour + Math.max(...bits.map((b) => b.d)) + FALL]

  const home = V(E.x + STANCE, 0, 0), aside = V(E.x + STANCE + 0.5, 0, 0.5)
  const AWAY = home.distanceTo(aside)

  function update(t) {
    // the tailgate's near half fades to a section while the lifter works
    const whole = 1 - seg(t, ...T.cutaway) + seg(t, ...T.whole)
    rl.fade(whole)
    for (const o of nearFittings) { o.material.opacity = whole; o.visible = whole > 0.01 }

    // the lifter, and its rams
    const h = RISE * (seg(t, ...T.rise) - seg(t, ...T.lower))
    const a = TIP * (seg(t, ...T.tip) - seg(t, ...T.untip))
    lifter.setPose(h, a)
    lifter.rise.updateMatrixWorld(true)
    for (const { rod, bar, s } of rams) {
      const from = V(rl.END - 0.15, 1.12, s * 0.62), to = lifter.tilt.localToWorld(V(-0.13, -0.35, s * 0.62)), d = to.clone().sub(from)
      rodBetween(bar, from, from.clone().addScaledVector(d, 0.55)); rodBetween(rod, from.clone().addScaledVector(d, 0.45), to)
    }

    // the bin: tipped back on its wheels along the way, upright at each end of it, or hung on the comb
    const lean = LEAN * (1 - seg(t, ...T.offer) + seg(t, ...T.tiltBack) - seg(t, ...T.settle))
    const s = along(t)
    const { g: axle, tg } = binOnGround(s, lean)
    if (t >= T.rise[0] && t <= T.lower[1]) M4.copy(lifter.tilt.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(bin.depth / 2, -PIV.y, 0))
    bin.group.matrix.copy(M4); bin.group.matrixWorldNeedsUpdate = true
    // past the horizontal the lid falls open and hangs into the hopper, pushed a little further by the load
    bin.lid.rotation.z = -(TIP - Math.PI / 2 + 0.5) * smooth((a - 1.5) / (TIP - 1.5))

    // the loader: a stance behind the axle with his hands on the handle; back and aside while the lifter works
    const speed = (f) => Math.abs(f(t + 0.01) - f(t - 0.01)) / 0.02
    let pos, phase, amp
    const away = (x) => AWAY * (seg(x, ...T.aside) - seg(x, ...T.comeback))
    if (t > T.aside[0] && t < T.comeback[1]) {
      pos = home.clone().lerp(aside, away(t) / AWAY)
      phase = (2 * Math.PI * away(t)) / 1.1; amp = Math.min(0.6, speed(away) / 1.2)
    } else {
      pos = V(axle.x - tg.x * STANCE, 0, axle.z - tg.z * STANCE); pos.y = stepY(pos.z)
      phase = (2 * Math.PI * (s - sKerb)) / STRIDE; amp = Math.min(0.8, speed(along) / 1.5)
    }
    standPose(p)
    if (amp > 0) walkPose(p, phase, amp)
    face(p.group, tg.x, tg.z)
    p.group.position.copy(pos)
    // the grip is let go, and taken again, over a third of a second; while it holds, the arms reach the handle
    const hw = t < T.release[0] ? 1 : t < T.grip[0] ? 1 - seg(t, ...T.release) : seg(t, ...T.grip)
    if (hw > 0) {
      const lean2 = 0.12, L1 = 0.37, L2 = 0.36
      const handle = HANDLE.clone().applyMatrix4(M4)
      const shoulder = V(pos.x + tg.x * 0.53 * Math.sin(lean2), pos.y + p.torso.position.y + 0.53 * Math.cos(lean2), pos.z + tg.z * 0.53 * Math.sin(lean2))
      const f = (handle.x - shoulder.x) * tg.x + (handle.z - shoulder.z) * tg.z, k = shoulder.y - handle.y
      const d = Math.min(Math.hypot(f, k), L1 + L2 - 0.005)
      const bend = Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1))
      const up = Math.atan2(f, k) - Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend)) + lean2
      p.torso.rotation.z = lerp(p.torso.rotation.z, -lean2, hw)
      p.arms.forEach((r) => { r.up.rotation.z = lerp(r.up.rotation.z, up, hw); r.low.rotation.z = lerp(r.low.rotation.z, bend, hw) })
    }

    // the waste: out of the bin along its axis, then down and forward into the hopper's dark
    for (const b of bits) {
      const x = t - (T.pour + b.d)
      if (x < 0 || x > FALL) { b.m.visible = false; continue }
      b.m.visible = true
      const u = Math.pow(x / FALL, 1.5), w = 1 - u
      const from = V(b.dx, 0.72, b.dz).applyMatrix4(M4), mid = V(b.dx, 1.25, b.dz).applyMatrix4(M4), to = V(rl.END - 0.37 + b.dx * 0.3, 1.36, b.dz * 0.8)
      b.m.position.set(w * w * from.x + 2 * w * u * mid.x + u * u * to.x, w * w * from.y + 2 * w * u * mid.y + u * u * to.y, w * w * from.z + 2 * w * u * mid.z + u * u * to.z)
      b.m.rotation.set(u * 5, u * 3, 0)
    }

    const cam = camera(t)
    cam.anchors = {
      bin: V(0, 0.95, 0).applyMatrix4(M4),
      comb: lifter.tilt.localToWorld(V(0.02, 0.07, 0.55)),
      lip: V(-0.26, 1.0, 0).applyMatrix4(M4),
      lifter: lifter.tilt.localToWorld(V(0, -0.2, 0.85)),
    }
    return cam
  }
  const check = {
    contacts: [
      // his hands on the handle: on the way in until he lets go, and from when he takes it again to the end
      { of: ["loader", "bin"], from: 0, to: T.release[1] },
      { of: ["loader", "bin"], from: T.grip[0], to: duration },
      // the lip on the comb: from when the bin is set upright against the lifter until it is tipped back to leave
      { of: ["bin", "lifter"], from: T.offer[0], to: T.tiltBack[1] },
      // the lifter is mounted on the tailgate
      { of: ["lorry", "lifter"] },
      // the waste starts inside the bin and leaves it through its mouth
      { of: ["waste", "bin"], from: spill[0], to: spill[1], inside: true },
      // and ends inside the lorry's hopper
      { of: ["waste", "lorry"], from: spill[0], to: spill[1], inside: true },
    ],
    cuts: [],
    // the waste shows inside the bin, hidden by it, and is gone once in the dark of the hopper
    events: [{ id: "waste", at: spill[0] }, { id: "waste", at: spill[1] }],
    free: [["waste", spill[0], spill[1]]],
    subjects: [["bin"], ["bin"], ["bin"], ["bin"]],
    people: [["loader"], [], [], ["loader"]],
    anchors: { bin: "bin", comb: "lifter", lip: "bin", lifter: "lifter" },
  }
  return { update, check }
}
