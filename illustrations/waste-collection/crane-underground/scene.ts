// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/crane-underground — scene module.
// Contract: duration, stills[], captions[], build(studio) -> { update(t) } where
// update is pure in t (no clock, no rAF) and returns { pos, target, fov, anchors }.
// Published geometry: pit inner 1670 x 1670 x 2750 mm (AMS-04); safety floor
// and bottom flaps behaviour (AMS-03). Everything else is drawn schematically.
import { THREE, M, cutMaterials, rbox, boxAt, cyl, rodBetween } from "../../../lib/dossiers/illustrations/studio.ts"
import { cityChassis } from "../../../lib/dossiers/illustrations/city-chassis.ts"
import { body, hollow } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 17.8
export const stills = [1.95, 5.05, 10.35, 15.3]

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, u) => a + (b - a) * u
// Minimum-jerk profile, warped so heavy loads accelerate briskly and arrive slowly.
const mj = (u) => { u = clamp(u); u = Math.pow(u, 0.82); return u * u * u * (10 - 15 * u + 6 * u * u) }
const seg = (t, t0, t1) => mj((t - t0) / (t1 - t0))
// Critically damped spring from 0 to 1 starting at t0 (no overshoot).
const spring = (t, t0, w) => { const s = Math.max(0, t - t0) * w; return t < t0 ? 0 : 1 - (1 + s) * Math.exp(-s) }
// Ease with a cruise: sine-blended run-up and run-down over the first and last 30 %, constant speed between.
// Its peak speed is 1.43 times the mean (minimum jerk peaks at 1.9), so a long carry stays at a hoisting pace.
const ez = (u) => {
  u = clamp(u); const a = 0.3, vm = 1 / (1 - a), ramp = (x) => vm * (x / 2 - a / (2 * Math.PI) * Math.sin(Math.PI * x / a))
  return u < a ? ramp(u) : u > 1 - a ? 1 - ramp(1 - u) : vm * (u - a / 2)
}

// ---------- world layout (metres; x along the truck, +z towards the kerb) ----------
const PIT = { x: 0.4, z: 3.2, half: 0.835, wall: 0.2, top: 0.15, depth: 2.75 }
const ZC = PIT.z + PIT.half // section plane on the pit's inner near face
// Truck (cab towards -x): low-entry crew cab, loader crane in the gap behind it,
// top-loading body with its hopper at the front, under the crane (vehicle-references §1).
const CAB = { x0: -4.15, x1: -2.15 }
const BODY = { x0: -0.75, x1: 5.5, y0: 1.1 }
const ROOF = 3.35
const COL = V(-1.6, 1.25, 0) // slew ring top, directly behind the cab
const PH = 2.5 // pivot at 3.75 m: the stowed boom clears the hopper rim
// Four-section telescopic boom: base plus three telescopes sliding equally.
const LB = 3.5, TS = 3.2, STROKE = 2.3
const LMIN = LB + 0.24, LMAX = LMIN + 3 * STROKE
const CHAIN = 0.6 // hook eye to head top
const EYE = 0.055 // the last link sits on the head's knob, this far above its top
// Boom tip to hook eye: the hoist line. Long, so the boom reaches over the body's corner to the pit and stands
// clear of the bin's platform over the hopper.
const DROP_PIT = 2.8, DROP_HOP = 2.3
const HEAD_SEATED = V(PIT.x, PIT.top + 1.2, PIT.z) // head top when the bin is home
const BIN_DROP = 3.95 // head top to bin floor
const HOPPER = { x: 0.95, z: 0, h: 1.0, top: 1.9, bot: 1.3, y0: ROOF - 1.0, rim: ROOF + 0.12 }
const HEAD_OVER = V(HOPPER.x, HOPPER.rim + 1.05 + BIN_DROP, 0)

// ---------- timeline ----------
const T = {
  hookDown: [0.4, 1.8], take: [2.15, 2.5], lift: [2.5, 4.65],
  swing: [5.35, 8.4], sleeve: [8.5, 8.9], flapsOpen: 8.85, flapsClose: [10.6, 11.2],
  back: [11.5, 14.2], press: [14.2, 15.0], lower: [15.6, 16.8], release: [16.9, 17.3],
}
// The bin pauses with its floor just under the safety floor's hinges: the two halves pressed half open.
const PRESS = 0.03

// Head-top path while hanging; cylindrical interpolation around the slew axis
// so the swing is a true arc, not a straight line.
const LIFT_TOP = HEAD_SEATED.clone().add(V(0, 3.3, 0))
const HEAD_PRESS = V(PIT.x, PIT.top - 0.12 - PRESS + BIN_DROP, PIT.z)
const polar = (a) => [Math.hypot(a.x - COL.x, a.z - COL.z), Math.atan2(a.z - COL.z, a.x - COL.x)]
// How far the slew has carried the bin from the pit (0) to the hopper (1), and how far it has risen with it.
function carry(t) {
  if (t < T.swing[0] || t >= T.lower[0]) return [0, 0]
  if (t < T.back[0]) { const u = (t - T.swing[0]) / (T.swing[1] - T.swing[0]); return [ez(u * 1.25 - 0.25), ez(u * 1.6)] } // rise leads the slew
  const u = (t - T.back[0]) / (T.back[1] - T.back[0])
  return [1 - ez(u * 1.15), 1 - ez(u * 1.5 - 0.5)] // slew leads the descent
}
function headPath(t) {
  if (t < T.take[1]) return HEAD_SEATED.clone().add(V(0, 0.03 * seg(t, ...T.take), 0))
  if (t < T.swing[0]) return HEAD_SEATED.clone().lerp(LIFT_TOP, seg(t, ...T.lift))
  if (t < T.press[0]) {
    const [uh, uv] = carry(t), [ra, pa] = polar(LIFT_TOP), [rb, pb] = polar(HEAD_OVER)
    const r = lerp(ra, rb, uh), p = lerp(pa, pb, uh)
    return V(COL.x + r * Math.cos(p), lerp(LIFT_TOP.y, HEAD_OVER.y, uv), COL.z + r * Math.sin(p))
  }
  if (t < T.lower[0]) return LIFT_TOP.clone().lerp(HEAD_PRESS, seg(t, ...T.press))
  return HEAD_PRESS.clone().lerp(HEAD_SEATED, ez((t - T.lower[0]) / (T.lower[1] - T.lower[0])))
}
const dropAt = (t) => lerp(DROP_PIT, DROP_HOP, carry(t)[0])
// Hook eye position: above the head by the chain for the whole hang (the chain stays taut)
function hookPath(t) {
  if (t < T.hookDown[1] + 0.35) {
    const start = HEAD_SEATED.clone().add(V(0.1, 2.6, 0.3))
    return start.lerp(HEAD_SEATED.clone().add(V(0, CHAIN, 0)), seg(t, ...T.hookDown))
  }
  const h = headPath(t).add(V(0, CHAIN, 0))
  if (t > T.release[0]) {
    h.y -= 0.08 * seg(t, T.release[0], T.release[0] + 0.25)
    h.y += 0.68 * ez((t - T.release[0] - 0.3) / (duration - 0.2 - T.release[0] - 0.3))
  }
  return h
}
const hung = (t) => t > T.take[1] && t < T.lower[1]

// Pendulum sway of the hung assembly, integrated once from the hook's
// horizontal acceleration (deterministic table, so update(t) stays pure).
const SWAY = (() => {
  const dt = 1 / 480, n = Math.ceil(duration / dt) + 2, L = 2.4, g = 9.81, w0 = Math.sqrt(g / L), zeta = 0.38
  const out = new Float32Array(n * 2)
  let ax = 0, vx = 0, az = 0, vz = 0
  const acc = (t) => { const e = 1 / 120, a = headPath(t - e), b = headPath(t), c = headPath(t + e); return V((a.x - 2 * b.x + c.x) / (e * e), 0, (a.z - 2 * b.z + c.z) / (e * e)) }
  for (let i = 0; i < n; i++) {
    const t = i * dt
    if (hung(t)) {
      const a = acc(t)
      vx += (-w0 * w0 * ax - 2 * zeta * w0 * vx - 0.3 * a.x / L) * dt; ax += vx * dt
      vz += (-w0 * w0 * az - 2 * zeta * w0 * vz - 0.3 * a.z / L) * dt; az += vz * dt
    } else { ax *= 0.9; az *= 0.9; vx = vz = 0 }
    out[i * 2] = ax; out[i * 2 + 1] = az
  }
  return (t) => { const i = clamp(Math.round(t / dt), 0, n - 1); return [out[i * 2], out[i * 2 + 1]] }
})()

function assemblyPose(t) {
  const head = headPath(t)
  let [sx, sz] = SWAY(t)
  // guides in the pit damp the sway as the bin goes home
  const binBottom = head.y - BIN_DROP
  const guide = clamp((binBottom - 0.0) / 1.2)
  sx = Math.max(-0.06, Math.min(0.06, sx * guide)); sz = Math.max(-0.06, Math.min(0.06, sz * guide))
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(sz, 0, -sx))
  if (!hung(t)) q.identity()
  // hanging from the chain: rotate about the hook eye
  const hook = hung(t) ? head.clone().add(V(0, CHAIN, 0)) : head.clone()
  const pos = head.clone().sub(hook).applyQuaternion(q).add(hook)
  return { pos, q, binBottom }
}

export function build(studio, opts = {}) {
  const { scene } = studio
  const C = cutMaterials()

  // ---------- plinth: road, kerb, pavement, earth in section, concrete pit ----------
  const X0 = -5.6, X1 = 5.4, Z0 = -3.0, YB = -3.5, KERB = 1.7
  const earthFaces = (top) => [C.earthCut, C.earthCut, top, M.earth, C.earthCut, M.earth]
  scene.add(boxAt(X0, X1, YB, 0, Z0, KERB, earthFaces(M.road)))
  scene.add(boxAt(X0, X1, YB, PIT.top, KERB, PIT.z - PIT.half - PIT.wall, earthFaces(M.pave)))
  const px0 = PIT.x - PIT.half - PIT.wall, px1 = PIT.x + PIT.half + PIT.wall
  scene.add(boxAt(X0, px0, YB, PIT.top, PIT.z - PIT.half - PIT.wall, ZC, earthFaces(M.pave)))
  scene.add(boxAt(px1, X1, YB, PIT.top, PIT.z - PIT.half - PIT.wall, ZC, earthFaces(M.pave)))
  const floorY = PIT.top - PIT.depth
  scene.add(boxAt(px0, px1, YB, floorY - 0.25, PIT.z - PIT.half - PIT.wall, ZC, earthFaces(M.earth)))
  const conc = [C.concreteCut, C.concreteCut, M.concrete, M.concrete, C.concreteCut, M.concrete]
  const concIn = [M.concrete, M.concrete, M.concrete, M.concrete, C.concreteCut, M.concrete]
  const pit = body(new THREE.Group(), "pit", "prop"); scene.add(pit)
  pit.add(boxAt(px0, px1, floorY - 0.25, PIT.top, PIT.z - PIT.half - PIT.wall, PIT.z - PIT.half, concIn))
  pit.add(boxAt(px0, PIT.x - PIT.half, floorY - 0.25, PIT.top, PIT.z - PIT.half, ZC, conc))
  pit.add(boxAt(PIT.x + PIT.half, px1, floorY - 0.25, PIT.top, PIT.z - PIT.half, ZC, conc))
  pit.add(boxAt(PIT.x - PIT.half, PIT.x + PIT.half, floorY - 0.25, floorY, PIT.z - PIT.half, ZC, conc))
  // kerb stone and a lane line
  scene.add(boxAt(X0, X1, -0.02, PIT.top + 0.005, KERB - 0.02, KERB + 0.16, [C.earthCut, C.earthCut, M.white, M.white, M.white, M.white]))
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.1 })); shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = YB - 0.002; shadowPlane.receiveShadow = true; scene.add(shadowPlane)
  for (let x = X0 + 0.4; x < X1 - 1; x += 2.2) scene.add(boxAt(x, x + 1.2, 0, 0.006, -2.55, -2.45, M.white))

  // ---------- safety floor halves (hinged on the side walls) ----------
  const floorHalves = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(PIT.x + s * PIT.half, PIT.top - 0.12, 0)
    const plate = boxAt(-0.0, PIT.half - 0.01, -0.025, 0.025, PIT.z - PIT.half, ZC, M.steel)
    plate.position.x = -s * (PIT.half - 0.01) / 2
    g.add(plate); g.userData.s = s
    const pin = cyl(0.035, 0.035, PIT.half, M.dark, 16); pin.rotation.x = Math.PI / 2; pin.position.set(0, 0, PIT.z - PIT.half / 2); g.add(pin)
    scene.add(body(g, s < 0 ? "floor-leaf-a" : "floor-leaf-b", "part")); return g
  })

  // ---------- truck: 6x2 low-entry chassis, steered tag axle ----------
  // v5 "reads as real" pass (spec §6 checklist): value blocking white over a dark
  // running gear, a true wheel arch, a truck face, real wheels, mudguards, rear lamps.
  const truck = body(new THREE.Group(), "truck", "vehicle"); scene.add(truck)
  cityChassis(truck, { CAB, BODY })
  // top-loading body built round its front hopper well (open roof, sloped inner walls)
  const BH = ROOF - BODY.y0, hx0 = HOPPER.x - HOPPER.top / 2, hx1 = HOPPER.x + HOPPER.top / 2, hz = HOPPER.top / 2, bz = 1.25
  const front = rbox(hx0 - BODY.x0, BH, 2 * bz, M.white, 0.1, 3); front.position.set((BODY.x0 + hx0) / 2, BODY.y0 + BH / 2, 0); truck.add(front)
  const rear = rbox(BODY.x1 - hx1, BH, 2 * bz, M.white, 0.1, 3); rear.position.set((hx1 + BODY.x1) / 2, BODY.y0 + BH / 2, 0); truck.add(rear)
  for (const s of [-1, 1]) truck.add(boxAt(hx0 - 0.02, hx1 + 0.02, BODY.y0, ROOF, s > 0 ? hz : -bz, s > 0 ? bz : -hz, M.white))
  truck.add(boxAt(hx0 - 0.02, hx1 + 0.02, BODY.y0, HOPPER.y0, -hz, hz, M.white))
  for (const s of [-1, 1]) {
    for (let x = hx1 + 0.55; x < BODY.x1 - 0.3; x += 0.9) { const r = rbox(0.07, BH - 0.3, 0.05, M.light, 0.02); r.position.set(x, BODY.y0 + BH / 2, s * (bz + 0.01)); truck.add(r) }
    // lower rub rail and the corner posts that frame the body
    truck.add(boxAt(BODY.x0 + 0.1, BODY.x1 - 0.05, BODY.y0 + 0.08, BODY.y0 + 0.2, s * bz - 0.04, s * bz + 0.04, M.mid))
    const post = rbox(0.12, BH - 0.1, 0.08, M.light, 0.03); post.position.set(BODY.x1 - 0.07, BODY.y0 + BH / 2, s * (bz + 0.01)); truck.add(post)
  }
  // top-hinged tailgate
  const tail = rbox(0.24, BH + 0.05, 2.4, M.light, 0.1); tail.position.set(BODY.x1 + 0.13, BODY.y0 + BH / 2 - 0.02, 0); truck.add(tail)
  const hinge = cyl(0.07, 0.07, 2.3, M.steel, 16); hinge.rotation.x = Math.PI / 2; hinge.position.set(BODY.x1 + 0.08, ROOF - 0.02, 0); truck.add(hinge)
  // rear: tall lamp clusters, top marker lamps, underrun bar on brackets
  for (const z of [-1.0, 1.0]) {
    const lamp = rbox(0.08, 0.62, 0.24, M.dark, 0.03); lamp.position.set(BODY.x1 + 0.28, 1.55, z); truck.add(lamp)
    for (const y of [1.36, 1.55, 1.74]) { const l = rbox(0.04, 0.13, 0.18, y > 1.7 ? M.white : M.light, 0.02); l.position.set(BODY.x1 + 0.32, y, z); truck.add(l) }
    const mk = rbox(0.06, 0.1, 0.16, M.dark, 0.02); mk.position.set(BODY.x1 + 0.27, ROOF - 0.12, z * 1.05); truck.add(mk)
    truck.add(boxAt(BODY.x1 - 0.2, BODY.x1 + 0.2, 0.55, 0.98, z * 0.6 - 0.05, z * 0.6 + 0.05, M.dark))
  }
  const underrun = rbox(0.16, 0.16, 2.3, M.dark, 0.04); underrun.position.set(BODY.x1 + 0.22, 0.55, 0); truck.add(underrun)
  const hop = body(new THREE.Group(), "hopper", "part"); hop.position.set(HOPPER.x, HOPPER.y0, HOPPER.z); truck.add(hop)
  const sq = (s) => s / Math.SQRT2
  const well = new THREE.Mesh(new THREE.CylinderGeometry(sq(HOPPER.top) * Math.SQRT2, sq(HOPPER.bot) * Math.SQRT2, HOPPER.h, 4, 1, true), M.void.clone())
  well.material.side = THREE.BackSide; well.rotation.y = Math.PI / 4; well.position.y = HOPPER.h / 2; well.receiveShadow = true; hop.add(well)
  hollow(well) // the hopper's cavity: four sloped inner faces with no lid, so its bounding box is the air the waste falls through
  hop.add(boxAt(-HOPPER.bot / 2, HOPPER.bot / 2, 0.0, 0.02, -HOPPER.bot / 2, HOPPER.bot / 2, M.void))
  const rimW = 0.1, a = HOPPER.top / 2 + rimW / 2
  for (const [x, z, w, d] of [[0, a, HOPPER.top + 2 * rimW, rimW], [0, -a, HOPPER.top + 2 * rimW, rimW], [a, 0, rimW, HOPPER.top], [-a, 0, rimW, HOPPER.top]]) {
    const r = rbox(w, 0.12, d, M.steel, 0.02); r.position.set(x, HOPPER.h + 0.06, z); hop.add(r)
  }

  // ---------- loader crane: outriggers, slew ring, column, 4-section telescopic boom, luffing ram ----------
  truck.add(boxAt(COL.x - 0.22, COL.x + 0.22, 0.78, 1.0, -1.5, 1.5, M.steel))
  const outrig = new THREE.Group(); truck.add(outrig)
  for (const z of [-1.42, 1.42]) { // the kerb-side pad stands on the road, short of the kerb stone
    outrig.add(boxAt(COL.x - 0.09, COL.x + 0.09, 0.08, 0.95, z - 0.09, z + 0.09, M.steel))
    const pad = cyl(0.2, 0.22, 0.06, M.dark, 24); pad.position.set(COL.x, 0.04, z); outrig.add(pad)
  }
  truck.add(boxAt(COL.x - 0.5, COL.x + 0.5, 1.0, 1.06, -0.62, 0.62, M.steel))
  const ring = cyl(0.5, 0.52, 0.2, M.steel, 40); ring.position.set(COL.x, 1.15, 0); truck.add(ring)
  const slew = body(new THREE.Group(), "crane", "part"); slew.position.copy(COL); scene.add(slew)
  const colM = rbox(0.62, PH + 0.25, 0.6, M.light, 0.06); colM.position.y = (PH + 0.25) / 2; slew.add(colM)
  const turret = cyl(0.42, 0.46, 0.22, M.mid, 32); turret.position.y = 0.11; slew.add(turret)
  const boomG = new THREE.Group(); boomG.position.y = PH; slew.add(boomG)
  const base = rbox(LB + 0.35, 0.44, 0.36, M.light, 0.06); base.position.x = (LB - 0.35) / 2; boomG.add(base)
  for (const z of [-0.2, 0.2]) { const h = cyl(0.028, 0.028, LB - 0.4, M.dark, 10); h.rotation.z = Math.PI / 2; h.position.set(LB / 2, 0.06, z); boomG.add(h) }
  const pin1 = cyl(0.12, 0.12, 0.46, M.steel, 24); pin1.rotation.x = Math.PI / 2; boomG.add(pin1)
  const teles = [[0.36, 0.29], [0.3, 0.23], [0.24, 0.18]].map(([h, d], i) => {
    const m = rbox(TS, h, d, i % 2 ? M.light : M.white, 0.04); boomG.add(m)
    m.userData.x0 = LB + 0.08 * (i + 1) - TS / 2; return m
  })
  const nose = rbox(0.3, 0.3, 0.22, M.steel, 0.05); boomG.add(nose)
  const sheave = cyl(0.13, 0.13, 0.12, M.steel, 24); sheave.rotation.x = Math.PI / 2; boomG.add(sheave)
  const barrel = cyl(0.14, 0.14, 1, M.steel, 24); slew.add(barrel)
  const ramRod = cyl(0.075, 0.075, 1, M.rod, 20); slew.add(ramRod)

  // hook block and chain
  const hookG = body(new THREE.Group(), "hook", "part"); scene.add(hookG)
  const block = rbox(0.36, 0.44, 0.26, M.steel, 0.05); block.position.y = 0.26; hookG.add(block)
  for (const z of [-0.14, 0.14]) { const pl = rbox(0.3, 0.3, 0.03, M.dark, 0.02); pl.position.set(0, 0.3, z); hookG.add(pl) }
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 12, 28, Math.PI * 1.5), M.dark); hk.rotation.z = Math.PI; hk.castShadow = true; hookG.add(hk)
  const line = body(cyl(0.03, 0.03, 1, M.dark, 10), "hook", "part"); scene.add(line)
  const NL = 14
  const linkGeo = new THREE.TorusGeometry(0.035, 0.012, 8, 16)
  const links = Array.from({ length: NL }, () => { const m = new THREE.Mesh(linkGeo, M.dark); m.scale.set(1, 1.6, 1); m.castShadow = true; scene.add(body(m, "chain", "part")); return m })

  // ---------- underground assembly (origin = head top) ----------
  const asm = body(new THREE.Group(), "bin", "container"); scene.add(asm)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), C.schematic); cap.scale.y = 0.6; cap.position.y = -0.1; cap.castShadow = true; asm.add(cap)
  const capBase = cyl(0.17, 0.17, 0.03, C.schematic, 32); capBase.position.y = -0.105; asm.add(capBase)
  const stem = cyl(0.055, 0.055, 0.12, C.schematic, 20); stem.position.y = -0.17; asm.add(stem)
  const column = rbox(0.44, 1.0, 0.44, M.accentLight, 0.05); column.position.y = -0.73; asm.add(column)
  const slot = rbox(0.3, 0.1, 0.03, M.void, 0.02); slot.position.set(0, -0.48, 0.225); asm.add(slot)
  // release sleeve: a collar on the column that slides down to let the bottom flaps go, the chain staying taut
  const SLEEVE = { up: -0.72, travel: 0.34 }
  const sleeve = rbox(0.54, 0.16, 0.54, M.steel, 0.03); sleeve.position.y = SLEEVE.up; asm.add(sleeve)
  const plat = rbox(1.6, 0.06, 1.6, M.accentLight, 0.02); plat.position.y = -1.23; asm.add(plat)
  const binTop = -1.75, binH = 2.2, BW = 1.5, th = 0.045
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const p = boxAt(x - 0.03, x + 0.03, binTop, -1.26, z - 0.03, z + 0.03, M.steel); asm.add(p) }
  const binWall = (w, d, x, z) => { const m = rbox(w, binH, d, M.accent, 0.03); m.position.set(x, binTop - binH / 2, z); asm.add(m) }
  binWall(BW, th, 0, BW / 2 - th / 2); binWall(BW, th, 0, -BW / 2 + th / 2)
  binWall(th, BW, BW / 2 - th / 2, 0); binWall(th, BW, -BW / 2 + th / 2, 0)
  const lid = rbox(BW, 0.06, BW, M.accent, 0.03); lid.position.y = binTop; asm.add(lid)
  for (const y of [binTop - 0.7, binTop - 1.45]) { const b = rbox(BW + 0.03, 0.05, BW + 0.03, M.accent, 0.02); b.position.y = y; asm.add(b) }
  const inside = boxAt(-BW / 2 + th, BW / 2 - th, binTop - binH + 0.01, binTop - 0.05, -BW / 2 + th, BW / 2 - th, M.void.clone()); inside.material.side = THREE.BackSide; inside.castShadow = false; asm.add(inside)
  hollow(inside) // the bin's dark interior: a box drawn inside out, standing for the space the waste lies in
  const flaps = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * BW / 2, binTop - binH, 0)
    const f = rbox(BW / 2 - 0.01, 0.05, BW - 0.02, M.accent, 0.02); f.position.x = -s * BW / 4; g.add(f)
    const h = cyl(0.03, 0.03, BW, M.steel, 12); h.rotation.x = Math.PI / 2; g.add(h)
    asm.add(body(g, "flaps", "part")); return g
  })

  // waste pieces, seeded
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pieceMats = [M.white, M.light, M.mid, M.steel]
  const pieces = Array.from({ length: 30 }, (_, i) => {
    const r = 0.09 + rnd() * 0.1
    const m = new THREE.Mesh(i % 3 ? new THREE.IcosahedronGeometry(r, 0) : new THREE.BoxGeometry(r * 1.6, r * 1.2, r), pieceMats[i % 4])
    m.castShadow = m.receiveShadow = true
    const gx = (i % 5) / 4 - 0.5, gz = (Math.floor(i / 5) % 6) / 5 - 0.5
    const lim = BW / 2 - th - r - 0.03
    const local = V(clamp(gx * 1.2 + (rnd() - 0.5) * 0.1, -lim, lim), binTop - binH + 0.08 + r + rnd() * 0.5, clamp(gz * 1.2 + (rnd() - 0.5) * 0.1, -lim, lim))
    const rot = V(rnd() * 6, rnd() * 6, rnd() * 6), turn = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(7)
    scene.add(body(m, "waste", "bag"))
    return { m, r, R: i % 3 ? r : r * 1.12, local, rot, turn, jit: rnd() } // R: the reach of the piece from its centre
  })

  // ---------- how the load leaves the bin ----------
  // Worked out once, piece by piece, so update(t) stays pure. A piece is let go from the bottom of the pile
  // upwards, falls under gravity, cannot pass through a flap leaf (it slides down the leaf to the gap between
  // the two tips), and from below the tips flies to its own place on the heap in the hopper's well.
  const FL = binTop - binH, LEAF = BW / 2 - 0.005, FLAP_OPEN = 1.35, DT = 1 / 480
  const flapAngle = (t) => FLAP_OPEN * spring(t, T.flapsOpen, 7)
  {
    const yLow = Math.min(...pieces.map((p) => p.local.y)), ySpan = Math.max(...pieces.map((p) => p.local.y)) - yLow
    for (const p of pieces) p.tr = T.flapsOpen + 0.03 + 0.4 * (p.local.y - yLow) / ySpan + 0.04 * p.jit
    // places on the heap: sixteen on the well's floor, nine on them, five on top; the first out lie lowest
    const order = [...pieces].sort((a, b) => a.tr - b.tr)
    const grid = (n, pitch, y) => Array.from({ length: n * n }, (_, k) => V(((k % n) - (n - 1) / 2) * pitch, y, (Math.floor(k / n) - (n - 1) / 2) * pitch))
    const layers = [grid(4, 0.29, 0.02), grid(3, 0.3, 0.27), [V(0, 0.52, 0), V(-0.17, 0.52, -0.17), V(0.17, 0.52, -0.17), V(-0.17, 0.52, 0.17), V(0.17, 0.52, 0.17)]]
    let from = 0
    for (const spots of layers) {
      // within a layer, each piece takes the place nearest to where it lay in the bin, so paths do not cross
      const lot = order.slice(from, from + spots.length); from += spots.length
      const n = Math.round(Math.sqrt(spots.length))
      if (n * n === spots.length) {
        lot.sort((a, b) => a.local.z - b.local.z)
        for (let row = 0; row < n; row++) lot.slice(row * n, row * n + n).sort((a, b) => a.local.x - b.local.x).forEach((p, k) => { p.spot = spots[row * n + k] })
      } else lot.forEach((p, k) => { p.spot = spots[k] })
    }
    const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3()
    for (const p of pieces) {
      // inside the bin, in the bin's own frame (x across the flaps, y up)
      const reach = p.R + 0.04, xGap = clamp(p.local.x * 0.6, -(0.5 - p.R), 0.5 - p.R), w = 9
      let x = p.local.x, y = p.local.y, vx = 0, vy = 0, n = 0
      const path = [x, y], yClear = FL - LEAF * Math.sin(FLAP_OPEN) - reach
      while (y > yClear && n < 1440) {
        const t = p.tr + n * DT
        vx += (-w * w * (x - xGap) - 2 * w * vx) * DT; vy -= 9.81 * DT
        x += vx * DT; y += vy * DT
        const a = flapAngle(t + DT), rate = (a - flapAngle(t)) / DT
        for (const s of [-1, 1]) {
          const hx = s * BW / 2, ux = -s * Math.cos(a), uy = -Math.sin(a)
          const k = clamp((x - hx) * ux + (y - FL) * uy, 0, LEAF)
          const qx = hx + ux * k, qy = FL + uy * k
          let dx = x - qx, dy = y - qy; const d = Math.hypot(dx, dy)
          if (d >= reach || d < 1e-6) continue
          dx /= d; dy /= d; x = qx + dx * reach; y = qy + dy * reach
          const vn = (vx - rate * k * s * Math.sin(a)) * dx + (vy + rate * k * Math.cos(a)) * dy
          if (vn < 0) { vx -= vn * dx; vy -= vn * dy }
        }
        n++; path.push(x, y)
      }
      p.path = path; p.tOut = p.tr + n * DT
      // below the tips: in the world, on a ballistic fall whose sideways drift ends on the piece's place
      const pose = assemblyPose(p.tOut)
      p.w0 = V(x, y, p.local.z).applyQuaternion(pose.q).add(pose.pos)
      p.v0 = V(vx, vy, 0).applyQuaternion(pose.q)
      // it comes to rest on its lowest corner, in the attitude it has turned to by then
      tmpQ.setFromEuler(tmpE.set(p.rot.x + p.turn.x, p.rot.y + p.turn.y, p.rot.z + p.turn.z))
      const at = p.m.geometry.attributes.position; let low = 0
      for (let k = 0; k < at.count; k++) low = Math.min(low, tmpV.fromBufferAttribute(at, k).applyQuaternion(tmpQ).y)
      p.end = V(HOPPER.x + p.spot.x, HOPPER.y0 + p.spot.y - low + 0.004, HOPPER.z + p.spot.z)
      p.fall = (p.v0.y + Math.sqrt(p.v0.y * p.v0.y + 2 * 9.81 * (p.w0.y - p.end.y))) / 9.81
      p.tLand = p.tOut + p.fall
    }
  }
  const hermite = (a, va, b, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * va + (3 * u2 - 2 * u3) * b }

  // ---------- camera keys: wide, pit, hopper, wide ----------
  const camAt = (target, dist, az = 38, el = 27, fov = 20) => {
    const a = az * Math.PI / 180, e = el * Math.PI / 180
    return { pos: target.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist)), target, fov }
  }
  const WIDE = camAt(V(0.7, 2.6, 1.6), 46, 50, 26)
  const PITC = camAt(V(0.45, 2.3, 3.3), 38, 30, 16)
  const HOPC = camAt(V(0.9, 5.6, 0.4), 35, 44, 24)
  // Three moves, each while the load is only being carried; at rest whenever a mechanism acts.
  const keys = [[0, WIDE], [2.2, WIDE], [3.5, PITC], [5.35, PITC], [7.6, HOPC], [11.5, HOPC], [13.6, PITC], [duration, PITC]]
  function camera(t) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++
    const [t0, A] = keys[i], [t1, B] = keys[i + 1]
    const u = mj((t - t0) / (t1 - t0))
    return { pos: A.pos.clone().lerp(B.pos, u), target: A.target.clone().lerp(B.target, u), fov: lerp(A.fov, B.fov, u) }
  }

  const tmpM = new THREE.Matrix4()
  // Telescopic crane: slew, boom angle and extension. The tip lies on the boom
  // axis, so a straight line from the pivot to the tip gives all three.
  function poseCrane(phi, al, e) {
    e = clamp(e, 0, LMAX - LMIN)
    slew.rotation.y = phi; boomG.rotation.z = al
    teles.forEach((m, i) => { m.position.x = m.userData.x0 + e * (i + 1) / 3 })
    const tipX = LMIN + e
    nose.position.x = tipX - 0.1; sheave.position.x = tipX
    // luffing ram from the column foot to the underside of the base section
    const R = (x, y, a) => V(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0)
    const A = V(0.3, PH - 1.75, 0), B = R(1.3, -0.24, al).add(V(0, PH, 0))
    const d = B.clone().sub(A), L = d.length()
    rodBetween(barrel, A, A.clone().addScaledVector(d, Math.min(1.35, L * 0.62) / L))
    rodBetween(ramRod, A.clone().addScaledVector(d, Math.min(1.2, L * 0.55) / L), B)
  }
  function solveCrane(tip) {
    const dx = tip.x - COL.x, dz = tip.z - COL.z, r = Math.hypot(dx, dz), dy = tip.y - (COL.y + PH)
    poseCrane(Math.atan2(-dz, dx), Math.atan2(dy, r), Math.hypot(r, dy) - LMIN)
  }
  // Stowed: retracted and folded flat rearwards over the body roof and its hopper.
  const stowCrane = () => poseCrane(0, 0, 0)

  const UP = V(0, 1, 0)
  // when the rising bin's lower edge comes up to the hinges and lets the halves go
  const tLeave = (() => { let lo = T.lift[0], hi = T.lift[1]; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; (headPath(m).y - BIN_DROP > PIT.top - 0.12 - 0.25) ? hi = m : lo = m } return hi })()
  function update(t) {
    const hook = hookPath(t), tip = hook.clone().add(V(0, dropAt(t), 0))
    solveCrane(tip)
    hookG.position.copy(hook)
    rodBetween(line, tip, hook.clone().add(V(0, 0.35, 0)))

    const P = assemblyPose(t)
    asm.position.copy(P.pos); asm.quaternion.copy(P.q)
    const headTop = P.pos.clone()

    // chain: its last link sits on the head's knob for as long as the hook is within the chain's length of it,
    // and hangs free under the hook once the hook is higher (before hooking on, after letting go). One law for
    // both, so the chain neither snaps onto the head nor off it.
    const seat = V(0, EYE, 0).applyQuaternion(P.q).add(P.pos), LC = CHAIN - EYE
    const sway = 0.05 * Math.sin(t * 3.2) * Math.exp(-Math.max(0, t - (t < 5 ? T.hookDown[1] : T.release[0])) * 0.4)
    const off = clamp((hook.y - LC - seat.y) / 0.12), offS = off * off * (3 - 2 * off)
    const end = seat.clone().lerp(hook.clone().add(V(sway, -LC, sway * 0.6)), offS)
    const slackAmt = Math.max(0, LC - hook.distanceTo(end))
    const side = V(0.7, 0, 0.7).normalize()
    const at = (u) => hook.clone().lerp(end, u).addScaledVector(side, Math.sin(Math.PI * u) * slackAmt * 0.9)
    for (let i = 0; i < NL; i++) {
      const u = (i + 0.5) / NL, p = at(u)
      links[i].position.copy(p)
      // The link's long axis points up the chain. Turning it from straight up (never from straight down, where
      // the shortest turn is undefined and the twist flips) keeps the twist fixed; alternate links at 90 degrees.
      links[i].quaternion.setFromUnitVectors(UP, at(u - 0.01).sub(p).normalize())
      links[i].rotateY(i % 2 ? Math.PI / 2 : 0)
    }

    // safety floor: each half is sprung up against the bin. While the bin's lower edge is beside or below the
    // hinge, the half lies tangent to that edge (pressed open on the way down, following it shut on the way
    // up); once the bin has cleared it, the half is shut.
    const yHinge = PIT.top - 0.12
    const gap = PIT.half - BW / 2, rest = 0.06 // hinge to bin side; leaf centre line to the bin's edge when they touch
    const depth = yHinge - P.binBottom, far = Math.hypot(gap, depth)
    const inPit = Math.abs(P.pos.x - PIT.x) < 0.2 && Math.abs(P.pos.z - PIT.z) < 0.2
    const tangent = inPit && far > rest ? clamp(Math.atan2(depth, gap) + Math.asin(rest / far), 0, Math.PI / 2) : 0
    // On the way up the bin leaves faster than a sprung half can follow: it swings shut behind the bin.
    const openA = t < T.swing[0] ? Math.max(tangent, Math.PI / 2 * (1 - spring(t, tLeave, 9))) : tangent
    for (const g of floorHalves) g.rotation.z = g.userData.s * openA

    // release sleeve: down before the flaps open, back up as they close
    sleeve.position.y = SLEEVE.up - SLEEVE.travel * (seg(t, ...T.sleeve) - seg(t, ...T.flapsClose))
    // bottom flaps
    const open = spring(t, T.flapsOpen, 7) * (1 - seg(t, ...T.flapsClose))
    flaps[0].rotation.z = -FLAP_OPEN * open; flaps[1].rotation.z = FLAP_OPEN * open

    // waste: rides in the bin, slides out between the flaps, falls to its place in the hopper
    scene.updateMatrixWorld(true)
    for (const p of pieces) {
      const turned = clamp((t - p.tr) / (p.tLand - p.tr))
      p.m.rotation.set(p.rot.x + p.turn.x * turned, p.rot.y + p.turn.y * turned, p.rot.z + p.turn.z * turned)
      if (t <= p.tr) p.m.position.copy(p.local).applyMatrix4(asm.matrixWorld)
      else if (t < p.tOut) {
        const f = (t - p.tr) / DT, k = Math.min(Math.floor(f), p.path.length / 2 - 2), u = f - k
        p.m.position.set(lerp(p.path[2 * k], p.path[2 * k + 2], u), lerp(p.path[2 * k + 1], p.path[2 * k + 3], u), p.local.z).applyMatrix4(asm.matrixWorld)
      } else {
        const s = Math.min(t - p.tOut, p.fall), u = s / p.fall
        p.m.position.set(hermite(p.w0.x, p.v0.x * p.fall, p.end.x, u), s < p.fall ? p.w0.y + p.v0.y * s - 0.5 * 9.81 * s * s : p.end.y, hermite(p.w0.z, p.v0.z * p.fall, p.end.z, u))
      }
    }

    if (opts.stowed) { stowCrane(); outrig.position.y = 0.55; hookG.visible = line.visible = false; for (const l of links) l.visible = false }
    const cam = camera(t)
    if (opts.cam) { const c = opts.cam.split(",").map(Number); cam.pos = V(c[0], c[1], c[2]); cam.target = V(c[3], c[4], c[5]); cam.fov = c[6] || 20 }
    cam.anchors = {
      head: headTop.clone(),
      pit: V(PIT.x + PIT.half + 0.1, -1.5, ZC),
      floor: V(0.45, 0.03, ZC - 0.03).applyMatrix4(floorHalves[0].matrixWorld), // the front edge of the left half
      flaps: V(-0.4, 0.03, 0.6).applyMatrix4(flaps[1].matrixWorld), // the outer face of the leaf towards the camera
      hopper: V(HOPPER.x - HOPPER.top * 0.25, HOPPER.rim, HOPPER.top / 2 + 0.06),
    }
    return cam
  }
  // ---------- what the continuity check may take as given ----------
  // The waste is one body of thirty pieces; its windows are the first and last times worked out above.
  const firstDrop = Math.min(...pieces.map((p) => p.tr)), lastOut = Math.max(...pieces.map((p) => p.tOut)), lastLand = Math.max(...pieces.map((p) => p.tLand))
  const leaves = ["floor-leaf-a", "floor-leaf-b"]
  const check = {
    contacts: [
      { of: ["bin", "flaps"] }, // the flaps hinge on the bin's lower edge
      { of: ["truck", "crane"] }, // the column stands in its slew ring on the chassis
      { of: ["bin", "chain"], from: T.hookDown[1] - 0.2, to: T.release[0] + 0.5 }, // the chain's last link on the head's knob
      { of: ["waste", "bin"], to: lastOut, inside: true }, // the load lies in the bin until the last piece is below the flaps
      { of: ["waste", "flaps"], to: lastOut }, // it rests on the shut flaps and slides down them as they open
      ...leaves.flatMap((id) => [
        { of: ["bin", id], from: T.lift[0], to: T.lift[1] }, // the halves ride on the bin's edge until it has left
        { of: ["bin", id], from: T.press[0], to: T.lower[1] }, // lowering presses them open
      ]),
    ],
    cuts: [],
    events: [],
    free: [["waste", firstDrop, lastLand]], // falling from the bin into the hopper
    subjects: [["hook"], ["bin", "floor-leaf-a"], ["bin", "flaps"], ["bin", "floor-leaf-a"]],
    people: [[], [], [], []],
    anchors: { head: "bin", pit: "pit", floor: "floor-leaf-a", flaps: "flaps", hopper: "hopper", cab: "truck" },
  }
  return { update, check }
}
export { steps, captions, callouts, calloutFrom, meta } from "./meta.ts"
