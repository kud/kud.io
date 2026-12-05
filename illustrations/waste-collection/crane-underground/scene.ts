// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/crane-underground — scene module.
// Contract: duration, stills[], captions[], build(studio) -> { update(t) } where
// update is pure in t (no clock, no rAF) and returns { pos, target, fov, anchors }.
// Published geometry: pit inner 1670 x 1670 x 2750 mm (AMS-04); safety floor
// and bottom flaps behaviour (AMS-03). Everything else is drawn schematically.
import { THREE, M, cutMaterials, rbox, boxAt, cyl, rodBetween } from "../../../lib/dossiers/illustrations/studio.ts"
import { cityChassis } from "../../../lib/dossiers/illustrations/city-chassis.ts"

export const duration = 16
export const stills = [1.9, 5.3, 9.5, 15.6]

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, u) => a + (b - a) * u
// Minimum-jerk profile, warped so heavy loads accelerate briskly and arrive slowly.
const mj = (u) => { u = clamp(u); u = Math.pow(u, 0.82); return u * u * u * (10 - 15 * u + 6 * u * u) }
const seg = (t, t0, t1) => mj((t - t0) / (t1 - t0))
// Critically damped spring from 0 to 1 starting at t0 (no overshoot).
const spring = (t, t0, w) => { const s = Math.max(0, t - t0) * w; return t < t0 ? 0 : 1 - (1 + s) * Math.exp(-s) }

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
const CHAIN = 0.6
const HOOK_DROP = 0.42 // boom tip to hook eye
const HEAD_SEATED = V(PIT.x, PIT.top + 1.2, PIT.z) // head top when the bin is home
const BIN_DROP = 3.95 // head top to bin floor
const HOPPER = { x: 0.95, z: 0, h: 1.0, top: 1.9, bot: 1.3, y0: ROOF - 1.0, rim: ROOF + 0.12 }
const HEAD_OVER = V(HOPPER.x, HOPPER.rim + 1.05 + BIN_DROP, 0)

// ---------- timeline ----------
const T = {
  hookDown: [0.5, 2.0], take: [2.35, 2.75], lift: [2.75, 4.9],
  swing: [5.7, 8.2], slack: [8.35, 8.75], flapsOpen: 8.7, flapsClose: [9.75, 10.35], taut: [10.35, 10.6],
  back: [10.7, 13.1], lower: [13.1, 14.8], release: [14.95, 15.35],
}

// Head-top path while hanging; cylindrical interpolation around the slew axis
// so the swing is a true arc, not a straight line.
function headPath(t) {
  if (t < T.take[1]) return HEAD_SEATED.clone().add(V(0, 0.03 * seg(t, ...T.take), 0))
  const liftTop = HEAD_SEATED.clone().add(V(0, 3.3, 0))
  if (t < T.swing[0]) return HEAD_SEATED.clone().lerp(liftTop, seg(t, ...T.lift))
  const arc = (a, b, u) => {
    const ra = Math.hypot(a.x - COL.x, a.z - COL.z), rb = Math.hypot(b.x - COL.x, b.z - COL.z)
    const pa = Math.atan2(a.z - COL.z, a.x - COL.x), pb = Math.atan2(b.z - COL.z, b.x - COL.x)
    const uh = mj(clamp(u * 1.06 - 0.07)), uv = mj(clamp(u * 1.5)) // rise leads the slew
    const r = lerp(ra, rb, uh), p = lerp(pa, pb, uh)
    return V(COL.x + r * Math.cos(p), lerp(a.y, b.y, uv), COL.z + r * Math.sin(p))
  }
  if (t < T.back[0]) return arc(liftTop, HEAD_OVER, (t - T.swing[0]) / (T.swing[1] - T.swing[0]))
  if (t < T.lower[0]) {
    const u = (t - T.back[0]) / (T.back[1] - T.back[0])
    const a = HEAD_OVER, b = liftTop
    const ra = Math.hypot(a.x - COL.x, a.z - COL.z), rb = Math.hypot(b.x - COL.x, b.z - COL.z)
    const pa = Math.atan2(a.z - COL.z, a.x - COL.x), pb = Math.atan2(b.z - COL.z, b.x - COL.x)
    const uh = mj(clamp(u * 1.1)), uv = mj(clamp(u * 1.3 - 0.3))
    const r = lerp(ra, rb, uh), p = lerp(pa, pb, uh)
    return V(COL.x + r * Math.cos(p), lerp(a.y, b.y, uv), COL.z + r * Math.sin(p))
  }
  return liftTop.clone().lerp(HEAD_SEATED, seg(t, ...T.lower))
}
// Hook eye position: above the head by the chain, except when the chain is slack
// or not yet engaged.
function hookPath(t) {
  if (t < T.hookDown[1] + 0.35) {
    const start = HEAD_SEATED.clone().add(V(0.1, 2.6, 0.3))
    return start.lerp(HEAD_SEATED.clone().add(V(0, CHAIN, 0)), seg(t, ...T.hookDown))
  }
  const h = headPath(t).add(V(0, CHAIN, 0))
  if (t > T.slack[0] && t < T.taut[1]) h.y -= 0.22 * (seg(t, ...T.slack) - seg(t, ...T.taut))
  if (t > T.release[0]) {
    h.y -= 0.18 * seg(t, T.release[0], T.release[0] + 0.25)
    h.y += 1.6 * seg(t, T.release[0] + 0.35, duration - 0.2)
    h.x += 0.25 * seg(t, T.release[0] + 0.35, duration - 0.2)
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
  const hook = hung(t) && !(t > T.slack[0] && t < T.taut[1]) ? head.clone().add(V(0, CHAIN, 0)) : head.clone()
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
  scene.add(boxAt(px0, px1, floorY - 0.25, PIT.top, PIT.z - PIT.half - PIT.wall, PIT.z - PIT.half, concIn))
  scene.add(boxAt(px0, PIT.x - PIT.half, floorY - 0.25, PIT.top, PIT.z - PIT.half, ZC, conc))
  scene.add(boxAt(PIT.x + PIT.half, px1, floorY - 0.25, PIT.top, PIT.z - PIT.half, ZC, conc))
  scene.add(boxAt(PIT.x - PIT.half, PIT.x + PIT.half, floorY - 0.25, floorY, PIT.z - PIT.half, ZC, conc))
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
    scene.add(g); return g
  })

  // ---------- truck: 6x2 low-entry chassis, steered tag axle ----------
  // v5 "reads as real" pass (spec §6 checklist): value blocking white over a dark
  // running gear, a true wheel arch, a truck face, real wheels, mudguards, rear lamps.
  const truck = new THREE.Group(); scene.add(truck)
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
  const hop = new THREE.Group(); hop.position.set(HOPPER.x, HOPPER.y0, HOPPER.z); truck.add(hop)
  const sq = (s) => s / Math.SQRT2
  const well = new THREE.Mesh(new THREE.CylinderGeometry(sq(HOPPER.top) * Math.SQRT2, sq(HOPPER.bot) * Math.SQRT2, HOPPER.h, 4, 1, true), M.void.clone())
  well.material.side = THREE.BackSide; well.rotation.y = Math.PI / 4; well.position.y = HOPPER.h / 2; well.receiveShadow = true; hop.add(well)
  hop.add(boxAt(-HOPPER.bot / 2, HOPPER.bot / 2, 0.0, 0.02, -HOPPER.bot / 2, HOPPER.bot / 2, M.void))
  const rimW = 0.1, a = HOPPER.top / 2 + rimW / 2
  for (const [x, z, w, d] of [[0, a, HOPPER.top + 2 * rimW, rimW], [0, -a, HOPPER.top + 2 * rimW, rimW], [a, 0, rimW, HOPPER.top], [-a, 0, rimW, HOPPER.top]]) {
    const r = rbox(w, 0.12, d, M.steel, 0.02); r.position.set(x, HOPPER.h + 0.06, z); hop.add(r)
  }

  // ---------- loader crane: outriggers, slew ring, column, 4-section telescopic boom, luffing ram ----------
  truck.add(boxAt(COL.x - 0.22, COL.x + 0.22, 0.78, 1.0, -1.7, 1.7, M.steel))
  const outrig = new THREE.Group(); truck.add(outrig)
  for (const z of [-1.62, 1.62]) {
    outrig.add(boxAt(COL.x - 0.09, COL.x + 0.09, 0.08, 0.95, z - 0.09, z + 0.09, M.steel))
    const pad = cyl(0.2, 0.22, 0.06, M.dark, 24); pad.position.set(COL.x, 0.04, z); outrig.add(pad)
  }
  truck.add(boxAt(COL.x - 0.5, COL.x + 0.5, 1.0, 1.06, -0.62, 0.62, M.steel))
  const ring = cyl(0.5, 0.52, 0.2, M.steel, 40); ring.position.set(COL.x, 1.15, 0); truck.add(ring)
  const slew = new THREE.Group(); slew.position.copy(COL); scene.add(slew)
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
  const hookG = new THREE.Group(); scene.add(hookG)
  const block = rbox(0.36, 0.44, 0.26, M.steel, 0.05); block.position.y = 0.26; hookG.add(block)
  for (const z of [-0.14, 0.14]) { const pl = rbox(0.3, 0.3, 0.03, M.dark, 0.02); pl.position.set(0, 0.3, z); hookG.add(pl) }
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 12, 28, Math.PI * 1.5), M.dark); hk.rotation.z = Math.PI; hk.castShadow = true; hookG.add(hk)
  const line = cyl(0.03, 0.03, 1, M.dark, 10); scene.add(line)
  const NL = 14
  const linkGeo = new THREE.TorusGeometry(0.035, 0.012, 8, 16)
  const links = Array.from({ length: NL }, () => { const m = new THREE.Mesh(linkGeo, M.dark); m.scale.set(1, 1.6, 1); m.castShadow = true; scene.add(m); return m })

  // ---------- underground assembly (origin = head top) ----------
  const asm = new THREE.Group(); scene.add(asm)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), C.schematic); cap.scale.y = 0.6; cap.position.y = -0.1; cap.castShadow = true; asm.add(cap)
  const capBase = cyl(0.17, 0.17, 0.03, C.schematic, 32); capBase.position.y = -0.105; asm.add(capBase)
  const stem = cyl(0.055, 0.055, 0.12, C.schematic, 20); stem.position.y = -0.17; asm.add(stem)
  const column = rbox(0.44, 1.0, 0.44, M.accentLight, 0.05); column.position.y = -0.73; asm.add(column)
  const slot = rbox(0.3, 0.1, 0.03, M.void, 0.02); slot.position.set(0, -0.48, 0.225); asm.add(slot)
  const plat = rbox(1.6, 0.06, 1.6, M.accentLight, 0.02); plat.position.y = -1.23; asm.add(plat)
  const binTop = -1.75, binH = 2.2, BW = 1.5, th = 0.045
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const p = boxAt(x - 0.03, x + 0.03, binTop, -1.26, z - 0.03, z + 0.03, M.steel); asm.add(p) }
  const binWall = (w, d, x, z) => { const m = rbox(w, binH, d, M.accent, 0.03); m.position.set(x, binTop - binH / 2, z); asm.add(m) }
  binWall(BW, th, 0, BW / 2 - th / 2); binWall(BW, th, 0, -BW / 2 + th / 2)
  binWall(th, BW, BW / 2 - th / 2, 0); binWall(th, BW, -BW / 2 + th / 2, 0)
  const lid = rbox(BW, 0.06, BW, M.accent, 0.03); lid.position.y = binTop; asm.add(lid)
  for (const y of [binTop - 0.7, binTop - 1.45]) { const b = rbox(BW + 0.03, 0.05, BW + 0.03, M.accent, 0.02); b.position.y = y; asm.add(b) }
  const inside = boxAt(-BW / 2 + th, BW / 2 - th, binTop - binH + 0.01, binTop - 0.05, -BW / 2 + th, BW / 2 - th, M.void.clone()); inside.material.side = THREE.BackSide; inside.castShadow = false; asm.add(inside)
  const flaps = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * BW / 2, binTop - binH, 0)
    const f = rbox(BW / 2 - 0.01, 0.05, BW - 0.02, M.accent, 0.02); f.position.x = -s * BW / 4; g.add(f)
    const h = cyl(0.03, 0.03, BW, M.steel, 12); h.rotation.x = Math.PI / 2; g.add(h)
    asm.add(g); return g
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
    const rot = V(rnd() * 6, rnd() * 6, rnd() * 6), spin = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(8)
    scene.add(m); return { m, r, local, rot, spin, delay: Math.abs(gx) * 0.25 + rnd() * 0.3 }
  })

  // ---------- camera keys: wide, pit, hopper, wide ----------
  const camAt = (target, dist, az = 38, el = 27, fov = 20) => {
    const a = az * Math.PI / 180, e = el * Math.PI / 180
    return { pos: target.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist)), target, fov }
  }
  const WIDE = camAt(V(0.7, 2.6, 1.6), 46, 50, 26)
  const PITC = camAt(V(0.45, -0.4, 3.2), 26, 32, 24)
  const LIFTC = camAt(V(0.45, 1.7, 3.4), 33, 34, 20)
  const HOPC = camAt(V(0.9, 4.95, 0.4), 30, 44, 13)
  const keys = [[0, WIDE], [2.6, WIDE], [3.9, LIFTC], [5.5, LIFTC], [7.2, HOPC], [10.4, HOPC], [12.2, WIDE], [13.4, WIDE], [14.6, PITC], [16, PITC]]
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
    const A = V(0.3, PH - 1.75, 0), B = R(1.65, -0.24, al).add(V(0, PH, 0))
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

  function update(t) {
    const hook = hookPath(t)
    solveCrane(hook.clone().add(V(0, HOOK_DROP, 0)))
    hookG.position.copy(hook)
    rodBetween(line, hook.clone().add(V(0, HOOK_DROP, 0)), hook.clone().add(V(0, 0.35, 0)))

    const P = assemblyPose(t)
    asm.position.copy(P.pos); asm.quaternion.copy(P.q)
    const headTop = P.pos.clone()

    // chain: taut line, slack curve, or dangling end before engagement
    const engaged = t > T.hookDown[1] + 0.2 && t < T.release[0] + 0.3
    let end
    if (engaged) end = headTop
    else {
      const sw = 0.05 * Math.sin(t * 3.2) * Math.exp(-Math.max(0, t - (t < 5 ? T.hookDown[1] : T.release[0])) * 0.4)
      end = hook.clone().add(V(sw, -CHAIN, sw * 0.6))
    }
    const slackAmt = Math.max(0, CHAIN - hook.distanceTo(end))
    const side = V(0.7, 0, 0.7).normalize()
    for (let i = 0; i < NL; i++) {
      const u = (i + 0.5) / NL
      const p = hook.clone().lerp(end, u).addScaledVector(side, Math.sin(Math.PI * u) * slackAmt * 0.9)
      links[i].position.copy(p)
      const p2 = hook.clone().lerp(end, u + 0.01).addScaledVector(side, Math.sin(Math.PI * (u + 0.01)) * slackAmt * 0.9)
      links[i].quaternion.setFromUnitVectors(V(0, 1, 0), p2.sub(p).normalize())
      links[i].rotateY(i % 2 ? Math.PI / 2 : 0)
    }

    // safety floor: springs shut once the bin clears it, pressed open on the way back
    const yHinge = PIT.top - 0.12
    let shut
    if (t < T.back[0]) {
      const tClear = (() => { let lo = T.lift[0], hi = T.swing[0]; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; (headPath(m).y - BIN_DROP > yHinge + 0.05) ? hi = m : lo = m } return hi })()
      shut = spring(t, tClear, 9)
    } else shut = 1 - clamp((yHinge + 0.02 - P.binBottom) / 0.9)
    for (const g of floorHalves) g.rotation.z = g.userData.s * (-Math.PI / 2) * (1 - shut) * -1

    // bottom flaps
    const open = spring(t, T.flapsOpen, 7) * (1 - seg(t, ...T.flapsClose))
    flaps[0].rotation.z = -1.15 * open; flaps[1].rotation.z = 1.15 * open

    // waste: rides in the bin, then falls into the hopper
    asm.updateMatrixWorld(true)
    for (const p of pieces) {
      const tr = T.flapsOpen + 0.12 + p.delay
      // The release point is the piece's place in the bin at its own release time. One pose for all of them
      // (taken at the earliest release) moved every later piece sideways by the bin's sway, through the wall.
      const relPose = assemblyPose(tr)
      tmpM.compose(relPose.pos, relPose.q, V(1, 1, 1))
      if (t < tr) {
        p.m.position.copy(p.local).applyMatrix4(asm.matrixWorld)
        p.m.rotation.set(p.rot.x, p.rot.y, p.rot.z)
      } else {
        const s = t - tr, w0 = p.local.clone().applyMatrix4(tmpM)
        const floor = HOPPER.y0 + 0.04 + p.r * 0.8
        const fall = 0.5 * 9.81 * s * s, tLand = Math.sqrt(2 * Math.max(0, w0.y - floor) / 9.81)
        const ss = Math.min(s, tLand)
        // The piece falls straight down until it is below the bin's floor, and only then drifts towards the hopper:
        // drifting inside the bin pushed it through the walls (the bin is not centred over the hopper).
        const yOut = relPose.pos.y + binTop - binH - 0.05
        const tOut = Math.sqrt(2 * Math.max(0, w0.y - yOut) / 9.81)
        const spread = V(w0.x - HOPPER.x, 0, w0.z - HOPPER.z).multiplyScalar(-0.25 * Math.max(0, ss - tOut))
        p.m.position.set(w0.x + spread.x, Math.max(floor, w0.y - fall), w0.z + spread.z)
        p.m.rotation.set(p.rot.x + p.spin.x * ss, p.rot.y + p.spin.y * ss, p.rot.z + p.spin.z * ss)
      }
    }

    if (opts.stowed) { stowCrane(); outrig.position.y = 0.55; hookG.visible = line.visible = false; for (const l of links) l.visible = false }
    const cam = camera(t)
    if (opts.cam) { const c = opts.cam.split(",").map(Number); cam.pos = V(c[0], c[1], c[2]); cam.target = V(c[3], c[4], c[5]); cam.fov = c[6] || 20 }
    cam.anchors = {
      head: headTop.clone(),
      pit: V(PIT.x + PIT.half + 0.1, -1.5, ZC),
      floor: V(PIT.x - PIT.half * 0.5, yHinge, ZC - 0.05),
      flaps: V(P.pos.x + 0.6, P.pos.y - BIN_DROP - 0.35, P.pos.z + 0.6),
      hopper: V(HOPPER.x - HOPPER.top * 0.25, HOPPER.rim, HOPPER.top / 2 + 0.06),
    }
    return cam
  }
  return { update }
}
export { steps, captions, callouts, calloutFrom, meta } from "./meta.ts"
