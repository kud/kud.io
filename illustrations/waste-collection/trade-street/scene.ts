// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/trade-street: an inner-London street at dawn, the problem case (commercial collection). One
// firm, one lorry, idling the whole time. The commercial containers are kept indoors: every one is fetched from a
// door and taken back to it. The collector has walked ahead: as the lorry pulls up he is already wheeling the
// first container out of an open doorway and down the kerb ramp. He swings it onto the lifter, stands clear
// while it is tipped against the hopper opening, and wheels it back in. The next door is shut, so he knocks and
// waits while the lorry idles; the leaves slide open and he pulls the container out. Stacked café tables, a row
// of bollards and a shop's step stand between that door and the kerb, so he swings it round between them, pushes
// it along the shop fronts and down the same ramp to the lifter; then starts back with it. One cut: at the cab he
// slides the crew door open, climbs the two steps, turns and sits at the window by the tablet, engine still
// running, and the lorry pulls away. The dawn is implied by closed shutters and an empty street, never by the
// light. The stop's duration is not published: its band on the carriageway is hatched, "observed, not
// published". The setting is "an inner-London street": never anyone's home or street.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, ramp, camAt } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, bin4, shade, at, CAB } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body, hollow, clear } from "../../../lib/dossiers/illustrations/bodies.ts"

// The clock, in clip seconds. A lifter cycle lasts CYC: the lip latches, the container is tipped, held, lowered.
const LATCH = 0.08, UP = 0.78, HOLD = 0.54, CYC = LATCH + 2 * UP + HOLD
const T = {
  stop: 0.55,                   // the lorry is at rest
  f1: [-0.78, 1.92],            // container 1 from its door to the comb: the clip opens with it on its way
  b1: [4.1, 6.8],               // and back into its doorway (the lifter has it from f1[1] for CYC)
  w1: [6.8, 7.85],              // the walk to the shut door
  knock: [7.91, 8.29],          // two raps; his fist then rests on the leaf until it moves
  open2: [8.85, 9.45],          // the leaves slide aside
  o2: [9.47, 12.62],            // container 2 pulled out, swung round and pushed to the comb
  b2: [14.8, 17.5],             // and back the same way: the cut comes as he swings it off the comb
  cut: 457.5 / 30,              // the one cut: midway between two frames
  // at the cab, in seconds after the cut: his hand on the leaf, the leaf sliding, the two steps, the quarter
  // turn, down onto the seat, the leaf sliding shut, the lorry pulling away
  press: 0.12, slide: [0.06, 0.44], climb: [0.3, 1.2], turn: [1.12, 1.4], sit: [1.32, 1.64], shut: [1.58, 1.9], leave: 2.41,
}
export const duration = 18
export const stills = [91 / 30, 257 / 30, 412 / 30, 522 / 30]
export { steps, captions, callouts, meta } from "./meta.ts"

const KZ = 1.5                 // the kerb line
const FZ = 3.45                // the shop fronts
const RAMP = { x0: 6.4, x1: 8.95, len: 0.6 } // the kerb ramp: where a wheel and a foot can cross the kerb
const L = 5.95 + 0.22          // the lifter's pivot x (END + 0.22)
const E = V(L + 0.5, 0, 0)     // where a 1100 L bin sits when its lip is on the comb
const H0 = 0.22                // the comb sits higher for the larger container
const TIP = 1.7                // radians: the mouth stands against the hopper opening, nothing enters the tailgate
const DOOR1 = [6.25, 7.85], DOOR2 = [8.05, 10.05]
const D1 = 7.05, D2 = 9.05     // the doors' centre lines
const HOME = FZ + 0.68         // where a container stands indoors, just behind the door line
const STACK = V(10.85, 0, KZ + 0.47) // the café tables, stacked at the kerb just past the second door
const PI = Math.PI, HP = Math.PI / 2
const REACH = 1.2              // from a container's centre back to the collector's feet
const HIP = 0.82               // the pictogram's leg, hip to sole
const PACE = 3.3               // radians of gait a metre walked

const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
// A steady pace with a short start and stop: the peak is barely above the mean.
const glide = (u, a = 0.16) => { u = clamp(u); return u < a ? (u * u) / (2 * a * (1 - a)) : u < 1 - a ? (u - a / 2) / (1 - a) : 1 - ((1 - u) * (1 - u)) / (2 * a * (1 - a)) }
const mixAng = (a, b, u) => a + (((((b - a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI) * u
// The ground under a wheel or a foot: the carriageway, the pavement, and the ramp between them.
const surf = (x, z) => (z >= KZ ? 0.15 : x > RAMP.x0 && x < RAMP.x1 && z > KZ - RAMP.len ? (0.15 * (z - (KZ - RAMP.len))) / RAMP.len : 0)

// A path over the ground through keys [x, z, heading]: the container's centre and the way its lip faces (a
// four-castor container turns freely, so its heading need not follow its travel). The collector stands REACH
// behind the lip. The path is measured by whichever of the two travels farther, so that neither is hurried
// when the container is swung round.
const pathOf = (keys) => {
  const n = keys.length - 1, N = n * 48
  const curve = new THREE.CatmullRomCurve3(keys.map((k) => V(k[0], 0, k[1])), false, "centripetal")
  const S = [0], X = [], Z = [], A = [], CX = [], CZ = []
  // the heading eased through the keys without stopping at each (a monotone cubic: it never overshoots a key)
  const dA = keys.slice(1).map((k, j) => k[2] - keys[j][2])
  const mA = keys.map((_, j) => (j === 0 || j === n || dA[j - 1] * dA[j] <= 0 ? 0 : (2 * dA[j - 1] * dA[j]) / (dA[j - 1] + dA[j])))
  for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N), f = (i / N) * n, j = Math.min(n - 1, Math.floor(f)), u = f - j
    const a = (2 * u * u * u - 3 * u * u + 1) * keys[j][2] + (u * u * u - 2 * u * u + u) * mA[j] + (-2 * u * u * u + 3 * u * u) * keys[j + 1][2] + (u * u * u - u * u) * mA[j + 1]
    X.push(p.x); Z.push(p.z); A.push(a); CX.push(p.x - REACH * Math.cos(a)); CZ.push(p.z - REACH * Math.sin(a))
    if (i) S.push(S[i - 1] + Math.max(Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]), Math.hypot(CX[i] - CX[i - 1], CZ[i] - CZ[i - 1])))
  }
  const len = S[N]
  const at_ = (s) => {
    s = clamp(s, 0, len)
    let lo = 0, hi = N
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m }
    const w = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo])
    return { x: lerp(X[lo], X[hi], w), z: lerp(Z[lo], Z[hi], w), a: lerp(A[lo], A[hi], w), cx: lerp(CX[lo], CX[hi], w), cz: lerp(CZ[lo], CZ[hi], w) }
  }
  return { len, at: at_ }
}
// A walk through points [x, z], by arc length.
const walkOf = (pts) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((k) => V(k[0], 0, k[1])), false, "centripetal")
  const len = curve.getLength()
  return { len, at: (s) => { const u = clamp(s / len), p = curve.getPointAt(u), d = curve.getTangentAt(u); return { x: p.x, z: p.z, fa: Math.atan2(d.z, d.x) } } }
}

export function build(studio) {
  const { scene } = studio
  roadPlinth(scene, -40, 30, { kerbZ: KZ, paveDepth: FZ - KZ })
  const sch = cutMaterials()
  // the kerb ramp: a plate from the carriageway up to the kerb's edge
  {
    const run = Math.hypot(RAMP.len, 0.15), tilt = Math.atan2(0.15, RAMP.len)
    const plate = shade(new THREE.Mesh(new THREE.BoxGeometry(RAMP.x1 - RAMP.x0, 0.04, run), M.pave))
    plate.rotation.x = -tilt
    plate.position.set((RAMP.x0 + RAMP.x1) / 2, 0.075 - 0.02 * Math.cos(tilt), KZ - RAMP.len / 2 + 0.02 * Math.sin(tilt))
    scene.add(plate)
  }

  // ---- the street: a row of shop fronts behind the pavement, shutters down, two goods doors
  scene.add(boxAt(-14, 30, 2.3, 3.4, FZ, FZ + 2.5, M.mid))
  scene.add(boxAt(-14, 30, 3.4, 3.55, FZ - 0.1, FZ + 2.6, M.light))
  for (const [x0, x1] of [[-14, DOOR1[0]], [DOOR1[1], DOOR2[0]], [DOOR2[1], 30]]) scene.add(boxAt(x0, x1, 0, 2.3, FZ, FZ + 2.5, M.mid))
  for (const [x0, x1] of [[-14.1, -11.1], [-10.7, -7.7], [-7.3, -4.3], [-3.9, -0.9], [-0.5, 2.5], [2.9, 5.9], [11.6, 14.4], [14.8, 17.8], [18.2, 21.2], [21.6, 24.6], [25.0, 28.0]]) {
    scene.add(boxAt(x0, x1, 0.25, 2.8, FZ - 0.04, FZ, M.dark))
    for (let y = 0.4; y < 2.8; y += 0.22) scene.add(boxAt(x0, x1, y, y + 0.03, FZ - 0.06, FZ - 0.03, M.steel))
  }
  // each goods door: a dark room behind a pair of leaves that slide, one behind the other, into the wall beside
  // it. The first stands open throughout (its leaves are in their pocket); the second is shut until somebody
  // inside opens it
  for (const [x0, x1] of [DOOR1, DOOR2]) {
    scene.add(boxAt(x0, x1, -0.6, 0.15, FZ, FZ + 2.5, M.void))
    scene.add(boxAt(x0, x0 + 0.02, 0.15, 2.3, FZ + 0.06, FZ + 2.5, M.void), boxAt(x1 - 0.02, x1, 0.15, 2.3, FZ + 0.06, FZ + 2.5, M.void))
    scene.add(boxAt(x0, x1, 0.15, 2.3, FZ + 2.4, FZ + 2.5, M.void), boxAt(x0, x1, 2.28, 2.3, FZ, FZ + 2.5, M.void))
  }
  const LEAF = (DOOR2[1] - DOOR2[0]) / 2
  const leaves = [0, 1].map((k) => {
    const g = body(new THREE.Group(), "door-2", "part"); g.position.z = FZ + 0.03 + (1 - k) * 0.052; scene.add(g)
    g.add(boxAt(-LEAF / 2 + 0.005, LEAF / 2 - 0.005, 0.16, 2.28, -0.025, 0.025, M.white))
    return { g, k }
  })
  const setDoor = (open) => { for (const { g, k } of leaves) g.position.x = DOOR2[0] + LEAF * (k + 0.5 + (2 - k) * open) }
  // before anything opens: the café tables are stacked and chained, there is no A-board out. Bollards stand at
  // the kerb in front of the second door, a stack of tables beside them, and a shop's step stands out beside
  // the door: the kerb is shut to a container all the way along from the ramp
  for (const [x, z, n] of [[STACK.x, STACK.z, 4], [12.4, FZ - 0.75, 5]]) {
    // the stack at the kerb is the one the "obstacle" callout names
    const stack = new THREE.Group(); scene.add(stack)
    if (x === STACK.x) body(stack, "tables", "prop")
    for (let i = 0; i < n; i++) stack.add(at(cyl(0.45, 0.45, 0.05, M.light, 28), x, 0.9 + i * 0.07, z)) // tops, stacked
    stack.add(at(cyl(0.05, 0.05, 0.82, M.dark, 10), x, 0.45, z))                                          // the pedestals, stacked
    stack.add(at(cyl(0.22, 0.22, 0.03, M.dark, 20), x, 0.165, z))
    stack.add(at(cyl(0.2, 0.2, 0.05, M.steel, 20), x, 0.62, z))                                            // the chain round them
  }
  for (const x of [9.85, 10.3]) scene.add(at(cyl(0.09, 0.09, 0.95, M.dark, 14), x, 0.62, KZ + 0.15))
  scene.add(boxAt(10.6, 11.45, 0.15, 0.32, FZ - 0.42, FZ, M.light))

  // ---- the lorry: one firm, idling the whole time
  const truck = body(new THREE.Group(), "lorry", "vehicle"); scene.add(truck)
  const rl = rearLoader(truck, { comb: M.dark })
  const lifter = rl.lifter
  body(lifter.rise, "lifter", "part")
  // the road-side crew door: the fixed pane gives way to a sliding leaf with clear glass, over a dark opening
  const DX = CAB.x0 + 1.5, DZ = -1.34
  for (const m of truck.children) {
    if (!m.isMesh) continue
    if (m.material === M.glass && Math.abs(m.position.x - DX) < 0.01 && m.position.z < 0) m.visible = false
    // the cab is a shell the collector climbs into: its two halves stand for the room inside
    if (m.material === M.white && Math.abs(m.position.z) < 0.01 && (m.geometry.type === "ExtrudeGeometry" || Math.abs(m.position.x - (CAB.x0 + CAB.x1) / 2) < 0.01)) hollow(m)
    // the dark panel behind the crew door stands for its open doorway
    if (m.material === M.dark && Math.abs(m.position.x - DX) < 0.01 && Math.abs(m.position.y - 1.92) < 0.01 && m.position.z < 0) hollow(m)
  }
  const pane = new THREE.MeshStandardMaterial({ color: "#8fa0ae", roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.34 })
  const cabDoor = body(new THREE.Group(), "cab-door", "part"); cabDoor.position.set(DX, 1.92, DZ); truck.add(cabDoor)
  // the crew door's glass: the seated collector is seen through it
  cabDoor.add(clear(new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.5, 0.014), pane)))
  for (const y of [-0.77, 0.77]) cabDoor.add(at(rbox(0.72, 0.05, 0.03, M.dark, 0.01), 0, y, 0))
  for (const x of [-0.335, 0.335]) cabDoor.add(at(rbox(0.05, 1.58, 0.03, M.dark, 0.01), x, 0, 0))
  // the tablet on its mount at that window: he sits down in front of it
  const SEATZ = -1.292
  truck.add(at(rbox(0.035, 0.2, 0.048, M.white, 0.012), DX - 0.27, 2.0, SEATZ))
  // the hatched dwell band: where the lorry stands, for a time nobody has published
  scene.add(shade(boxAt(-4.7, 6.3, 0.003, 0.008, -2.1, KZ - 0.05, sch.schematic)))

  // ---- the collector and the containers (accent: the collector and the container he moves)
  const p = person({ mat: M.accent })
  // `man` carries him over the ground; at the cab window it presses him flat against the doorway, in profile
  const man = body(new THREE.Group(), "collector", "person"); man.add(p.group); scene.add(man)
  const bins = [bin4({ body: M.accent, lid: M.accentLight }), bin4({ body: M.accent, lid: M.accentLight })]
  bins.forEach((b, i) => { b.group.matrixAutoUpdate = false; scene.add(body(b.group, `bin-${i + 1}`, "container")) })
  // container 1: pulled straight out of its doorway and down the ramp, then swung round onto the comb
  const P1 = pathOf([[D1, HOME, HP], [D1, 3.0, HP], [D1, 2.0, HP], [D1, 0.85, HP], [7.12, 0.32, 0.75 * PI], [6.97, 0.03, PI], [E.x, 0, PI]])
  // container 2: pulled out, swung round between the tables and the step to head along the shop fronts, then
  // pushed lip first down the ramp and onto the comb
  const P2 = pathOf([[D2, HOME, HP], [D2, 3.8, HP], [D2, 3.5, HP], [8.87, 3.05, 0.75 * PI], [8.3, 2.62, PI], [7.75, 2.55, 1.06 * PI], [7.3, 2.1, 1.1 * PI], [7.15, 1.2, 1.1 * PI], [7.0, 0.4, 1.05 * PI], [6.85, 0.03, PI], [E.x, 0, PI]])
  // the collector's own walk from the first door to the second
  const KNOCK = [D2, FZ - 0.72]
  const W1 = walkOf([[D1, HOME - REACH], [8.05, FZ - 0.8], KNOCK])
  // at the cab: where he stands to slide the door, a pace nearer, and the toe-holds on the two steps under it
  // (the steps' tops and outer edge, from the chassis)
  const CABX = CAB.x1 - 0.32, NEARZ = -1.84, TOE = [-1.335, -1.32], STEPS = [0.445, 0.825]

  const s1 = (t) => (t < T.b1[0] ? P1.len * glide(ramp(t, T.f1[0], T.f1[1]), 0.12) : P1.len * (1 - glide(ramp(t, T.b1[0], T.b1[1]), 0.12)))
  const s2 = (t) => (t < T.b2[0] ? P2.len * glide(ramp(t, T.o2[0], T.o2[1]), 0.12) : t < T.cut ? P2.len * (1 - glide(ramp(t, T.b2[0], T.b2[1]), 0.12)) : 0)
  const cycle = (t, t0) => ({ a: TIP * (glide(ramp(t, t0 + LATCH, t0 + LATCH + UP), 0.18) - glide(ramp(t, t0 + CYC - UP, t0 + CYC), 0.18)), on: t >= t0 && t < t0 + CYC })
  const Mx = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, "YXZ")
  // a container on the ground at path distance s: each castor on the ground under it
  const onGround = (P, s, out) => {
    const q = P.at(s), yaw = PI - q.a, cy = Math.cos(yaw), sy = Math.sin(yaw)
    const h = (lx, lz) => surf(q.x + lx * cy + lz * sy, q.z - lx * sy + lz * cy)
    const fl = h(-0.38, -0.5), fr = h(-0.38, 0.5), rl_ = h(0.38, -0.5), rr = h(0.38, 0.5)
    EU.set(-Math.atan2((fr + rr - fl - rl_) / 2, 1.0), yaw, Math.atan2((rl_ + rr - fl - fr) / 2, 0.76)); Q.setFromEuler(EU)
    return out.compose(V(q.x, (fl + fr + rl_ + rr) / 4, q.z), Q, V(1, 1, 1))
  }
  // a container where it is at time t: on the ground, or hung on the comb
  const place = (bin, P, s, c) => {
    if (c.on) {
      Mx.copy(lifter.tilt.matrixWorld).multiply(M2.makeTranslation(bin.depth / 2, -(1.05 + H0), 0))
      bin.lid.rotation.z = -Math.max(0, c.a - HP) // the lid hangs from its hinge once the mouth is past upright
    } else { onGround(P, s, Mx); bin.lid.rotation.z = 0 }
    bin.group.matrix.copy(Mx); bin.group.matrixWorldNeedsUpdate = true
  }

  const WIDE = camAt(V(8.5, 1.0, 1.5), 25.5, 172, 30, 22)
  const CABC = camAt(V(-3.0, 1.75, -1.3), 14.5, 205, 8, 22)

  // his grip on a handle: on while he wheels, off while the lifter has the container
  const EASE = 0.4
  const grip = (t) => {
    const held = (t0) => ss((t - t0) / EASE) - ss((t - (t0 + CYC - EASE)) / EASE)
    if (t < T.open2[0] + 0.37) return (1 - held(T.f1[1])) * (1 - ss((t - (T.b1[1] - 0.15)) / EASE))
    if (t < T.cut) return ss((t - (T.open2[0] + 0.37)) / EASE) * (1 - held(T.o2[1])) // once the nearer leaf has passed
    return 0
  }
  // up the cab's two steps, `k` seconds after the cut: four beats (a foot up, the body after it, twice). Each
  // foot is [z, height of its sole]; one is always planted before the other leaves
  const climbAt = (k) => {
    const u = 4 * ramp(k, T.climb[0], T.climb[1]), rise = STEPS[1] - STEPS[0]
    const foot = (d) => [
      lerp(lerp(NEARZ, TOE[0], ss((u - d - 0.35) / 0.75)), TOE[1], ss(u - d - 2)),
      (STEPS[0] + 0.06) * ss((u - d) / 0.9) - 0.06 * ss((u - d - 0.8) / 0.4) + rise * ss((u - d - 2) / 0.95),
    ]
    return {
      z: lerp(lerp(NEARZ, TOE[0], ss((u - 0.8) / 1.5)), TOE[1], ss(u - 2.5)),
      y: STEPS[0] * ss((u - 0.8) / 1.4) + rise * ss((u - 2.6) / 1.4),
      feet: [foot(0), foot(1.05)],
    }
  }
  // where he is at time t and which way he faces
  const clearOf = (t, t0) => 0.42 * (ss((t - t0) / 0.5) - ss((t - (t0 + CYC - 0.5)) / 0.5)) // a pace back while the lifter works
  const where = (t) => {
    if (t < T.f1[1] || (t >= T.b1[0] && t < T.b1[1])) { const q = P1.at(s1(t)); return { x: q.cx, z: q.cz, fa: q.a } }
    if (t < T.b1[0]) return { x: E.x + REACH + clearOf(t, T.f1[1]), z: 0, fa: PI }
    if (t < T.w1[1]) {
      const s = W1.len * glide(ramp(t, T.w1[0], T.w1[1]), 0.14), q = W1.at(s)
      return { x: q.x, z: q.z, fa: mixAng(mixAng(HP, q.fa, ss(s / 1.0)), HP, ss((s - (W1.len - 1.0)) / 1.0)) }
    }
    if (t < T.o2[0]) return { x: KNOCK[0], z: lerp(KNOCK[1], HOME - REACH, ss((t - T.open2[0] - 0.1) / (T.o2[0] - T.open2[0] - 0.1))), fa: HP }
    if (t < T.o2[1] || (t >= T.b2[0] && t < T.cut)) { const q = P2.at(s2(t)); return { x: q.cx, z: q.cz, fa: q.a } }
    if (t < T.cut) return { x: E.x + REACH + clearOf(t, T.o2[1]), z: 0, fa: PI }
    const k = t - T.cut
    return { x: CABX, z: lerp(climbAt(k).z, SEATZ, ss((k - T.sit[0]) / (T.sit[1] - T.sit[0]))), fa: mixAng(HP, PI, ss((k - T.turn[0]) / (T.turn[1] - T.turn[0]))) }
  }
  // how far he has walked by time t, for his gait: summed once, over the whole clip (the cut is not a walk)
  const DT = 1 / 120, walked = [0]
  { let a = where(0); for (let i = 1; i * DT <= duration + 0.2; i++) { const b = where(i * DT), d = Math.hypot(b.x - a.x, b.z - a.z); walked.push(walked[i - 1] + (d < 0.2 ? d : 0)); a = b } }
  const walkedAt = (t) => { const f = clamp(t, 0, duration + 0.1) / DT, i = Math.min(walked.length - 2, Math.floor(f)); return lerp(walked[i], walked[i + 1], f - i) }
  // a leg from the hip to a foot `fwd` ahead and `down` below it: the pictogram has no knee, so it shortens instead
  const legTo = (leg, fwd, down) => { down = Math.max(0.05, down); leg.rotation.z = Math.atan2(fwd, down); leg.scale.y = Math.min(HIP, Math.hypot(fwd, down)) / HIP; leg.position.y = HIP }
  const armTo = (r, up, low, w) => { r.up.rotation.z = lerp(r.up.rotation.z, up, w); r.low.rotation.z = lerp(r.low.rotation.z, low, w) }
  const fade = (t, t0, t1) => ss((t - t0) / 0.12) * (1 - ss((t - (t1 - 0.12)) / 0.12))
  // while he wheels, his hands go to the handle, wherever the castors have put it (it swings a hand's breadth as
  // the container pitches on the ramp): how far that moves him, taken over half a second so that he
  // gives with it rather than jerks
  const HANDLE = V(0.52, 1.05, 0), hv = V(0, 0, 0)
  const toHandle = (t) => {
    let dx = 0, dz = 0
    for (const tau of [-0.24, -0.12, 0, 0.12, 0.24]) {
      const tt = t + tau, first = tt < T.w1[0], q = first ? P1.at(s1(tt)) : P2.at(s2(tt))
      hv.copy(HANDLE).applyMatrix4(onGround(first ? P1 : P2, first ? s1(tt) : s2(tt), M2))
      dx += (hv.x - (q.cx + (REACH - 0.52) * Math.cos(q.a))) / 5; dz += (hv.z - (q.cz + (REACH - 0.52) * Math.sin(q.a))) / 5
    }
    return [dx, dz]
  }

  function update(t) {
    const cab = t >= T.cut, k = t - T.cut
    truck.position.x = !cab ? 0.75 * Math.pow(1 - clamp(t / T.stop), 2.5) : -1.5 * Math.pow(Math.max(0, k - T.leave), 2)
    const c1 = cycle(t, T.f1[1]), c2 = cycle(t, T.o2[1])
    lifter.setPose(H0, c1.on ? c1.a : c2.on ? c2.a : 0); truck.updateMatrixWorld(true)
    place(bins[0], P1, s1(t), c1); place(bins[1], P2, s2(t), c2)
    setDoor(cab ? 0 : ss((t - T.open2[0]) / (T.open2[1] - T.open2[0])))
    cabDoor.position.x = DX + (cab ? 0.86 * (ss((k - T.slide[0]) / (T.slide[1] - T.slide[0])) - ss((k - T.shut[0]) / (T.shut[1] - T.shut[0]))) : 0)

    // the collector: his gait first (the arms swing against the legs), then what his hands are doing
    const w = where(t), g = grip(t)
    const amp = clamp((walkedAt(t + 0.08) - walkedAt(t - 0.08)) / 0.16 / 1.5), swing = Math.sin(walkedAt(t) * PACE) * 0.55 * amp
    standPose(p)
    walkPose(p, walkedAt(t) * PACE, amp)
    p.torso.position.y = HIP
    p.torso.rotation.z = -0.05 * amp - 0.05 * g
    if (t >= T.knock[0] - 0.55 && t < T.open2[0] + 0.4) { // he raps on the leaf: the forearm swings from the elbow, the fist stops at the door
      const up = ss((t - (T.knock[0] - 0.55)) / 0.55) * (1 - ss((t - T.open2[0]) / 0.4))
      const back = t > T.knock[0] && t < T.knock[1] ? Math.pow(Math.sin(((t - T.knock[0]) / (T.knock[1] - T.knock[0])) * 2 * PI), 2) : 0
      armTo(p.arms[0], 1.15, 0.42 + 0.3 * back, up)
    }
    if (g > 0) p.arms.forEach((r) => armTo(r, 1.0, 0.35, g))
    // each foot on the ground under it (the ramp slopes), the hip as high as the shorter reach allows
    let y, flat = 1
    if (!cab || k < T.climb[0]) {
      const fwd = [HIP * Math.sin(swing), -HIP * Math.sin(swing)], cf = Math.cos(w.fa), sf = Math.sin(w.fa)
      const ground = fwd.map((f) => surf(w.x + f * cf, w.z + f * sf) + 0.05 * Math.abs(f)) // a foot at the end of its stride is on its toe or its heel
      const reach = fwd.map((f, i) => ground[i] + Math.sqrt(HIP * HIP - f * f))
      const hip = -Math.log(Math.exp(-40 * reach[0]) + Math.exp(-40 * reach[1])) / 40 // the lower of the two, without a corner
      p.legs.forEach((leg, i) => legTo(leg, fwd[i], hip - ground[i]))
      y = hip - HIP
    } else {
      // two steps up, then a quarter turn and down onto the seat, both thighs forward
      const c = climbAt(k), sat = ss((k - T.sit[0]) / (T.sit[1] - T.sit[0]))
      y = c.y
      p.legs.forEach((leg, i) => legTo(leg, lerp(c.feet[i][0] - c.z, 0.37, sat), lerp(y + HIP - c.feet[i][1], 0.03, sat)))
      p.torso.rotation.z = -0.1 * Math.sin(PI * ramp(k, T.climb[0], T.climb[1])) * (1 - sat)
      p.arms.forEach((r) => armTo(r, 0.2, 1.6, sat)) // a hand to the tablet
      flat = lerp(1, 0.13, sat)
    }
    if (cab) armTo(p.arms[1], 2.1, 0.7, 1 - ss((k - T.press) / 0.62)) // his hand on the leaf as it starts to slide
    man.position.set(w.x + (cab ? truck.position.x : 0), y, w.z); man.scale.z = flat
    p.group.rotation.y = -w.fa
    const follow = cab ? 0 : fade(t, -1, T.f1[1]) + fade(t, T.b1[0], T.b1[1]) + fade(t, T.o2[0], T.o2[1]) + fade(t, T.b2[0], T.cut + 1)
    if (follow > 0) { const d = toHandle(t); man.position.x += d[0] * follow; man.position.z += d[1] * follow }

    const cam = cab ? { pos: CABC.pos.clone(), target: CABC.target.clone(), fov: CABC.fov } : { pos: WIDE.pos.clone(), target: WIDE.target.clone(), fov: WIDE.fov }
    cam.anchors = {
      lorry: V(6.02, 1.55, -1.12),             // the lorry's tail, at its road-side lamps: in frame in steps 1 and 3
      dwell: V(6.1, 0.02, -1.4),               // the hatched stop band, at its near end
      door: V(D2, 2.15, FZ),                   // the second goods door, above his head
      obstacle: V(STACK.x, 1.2, STACK.z),      // the stacked tables at the kerb, the bollards beside them
      cab: V(truck.position.x + DX, 2.45, DZ), // the crew door's window, above his head
    }
    return cam
  }

  // What is true by design, for the continuity check. His hands are on a container's handle while he wheels it
  // and off while the lifter has it; a container's lip is on the comb for one lifter cycle (and slides onto and
  // off it just before and after); he raps on the shut door; at the cab his hand is on the leaf he slides, then
  // his feet are on the lorry's steps, and once he has sat down he is inside the cab.
  const K = T.cut
  const check = {
    contacts: [
      { of: ["lorry", "lifter"] }, // the lifter is mounted on the tailgate
      { of: ["collector", "bin-1"], from: 0, to: T.f1[1] + EASE },
      { of: ["bin-1", "lifter"], from: T.f1[1] - 0.15, to: T.f1[1] + CYC + 0.15 },
      { of: ["collector", "bin-1"], from: T.f1[1] + CYC - EASE, to: T.b1[1] + EASE },
      { of: ["collector", "door-2"], from: T.knock[0] - 0.55, to: T.open2[0] + 0.4 },
      { of: ["collector", "bin-2"], from: T.open2[0] + 0.37, to: T.o2[1] + EASE },
      { of: ["bin-2", "lifter"], from: T.o2[1] - 0.15, to: T.o2[1] + CYC + 0.15 },
      { of: ["collector", "bin-2"], from: T.o2[1] + CYC - EASE, to: T.cut },
      { of: ["collector", "cab-door"], from: K, to: K + T.press + 0.62 },
      { of: ["collector", "lorry"], from: K + T.climb[0] + 0.2 * (T.climb[1] - T.climb[0]), to: K + T.sit[1] }, // a foot on its step
      { of: ["collector", "lorry"], from: K + T.sit[1], inside: true }, // seated in the cab
    ],
    cuts: [T.cut],
    events: [],
    free: [],
    subjects: [["collector", "bin-1"], ["collector"], ["collector", "bin-2"], ["collector"]],
    people: [["collector"], ["collector"], ["collector"], ["collector"]],
    anchors: { lorry: "lorry", dwell: null /* a band painted on the carriageway */, door: "door-2", obstacle: "tables", cab: "cab-door" },
  }
  return { update, check }
}
