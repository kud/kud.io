// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/trade-street: an inner-London street at dawn, the problem case (commercial collection). One
// firm, one lorry, idling the whole time. The commercial containers are kept indoors: every one is fetched from a
// door and taken back to it. The collector has walked ahead: as the lorry pulls up he is already wheeling the
// first container out of an open doorway and down the kerb ramp. He swings it onto the lifter, stands clear
// while it is tipped into the hopper opening, and wheels it back in. The next door is shut, so he knocks and
// waits while the lorry idles; the leaves slide open and he pulls the container out. Two bollards stand at the
// kerb in front of that door and a shop's step stands out beside it, with stacked café tables just beyond: he
// swings the container round between them, pushes it along the shop fronts and down the same ramp to the
// lifter; then starts back with it. A cut, to a view along the fronts at the two doorways: he wheels
// it up to its threshold, lets go and sets off along the pavement, towards the lens (the view is from over the
// lorry's kerb-side edge, the cab's end). A second cut, to the kerb side of the cab,
// where the terrace ends: he walks up to the crew door, pulls it open, steps up behind it and in; the door
// stands open as he comes up into the doorway, seated; he reaches out and pulls it shut, and the lorry, engine
// still running, eases forward and stops. The dawn
// is implied by closed
// shutters and an empty street, never by the light. The stop's duration is not published: its band on the
// carriageway is hatched, "observed, not published". The setting is "an inner-London street": never anyone's
// home or street.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, ramp, camAt } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, bin4, shade, at, CAB } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body, hollow, clear } from "../../../lib/dossiers/illustrations/bodies.ts"

// The clock, in clip seconds. A lifter cycle: the lip latches, the container is tipped, held, lowered.
const LATCH = 0.08, UP = 0.8, HOLD1 = 0.52, HOLD2 = 0.1
const CYC1 = LATCH + 2 * UP + HOLD1, CYC2 = LATCH + 2 * UP + HOLD2
const T = {
  stop: 0.55,                   // the lorry is at rest
  f1: [-0.53, 1.92],            // container 1 from its door to the comb: the clip opens with it on its way
  b1: [4.12, 6.52],             // and back into its doorway (the lifter has it from f1[1] for CYC1)
  w1: [6.52, 7.42],             // the walk to the shut door
  knock: [7.48, 7.86],          // two raps; his fist then rests on the leaf until it moves
  open2: [8.42, 9.02],          // the leaves slide aside
  o2a: [9.04, 9.93],            // container 2 pulled out and half swung round, between the bollards and the step
  o2b: [10.6, 12.6],            // after a breath: swung on round, pushed along the fronts and down to the comb
  b2: [14.38, 17.28],           // and back the same way (the lifter has it from o2b[1] for CYC2)
  cut: 440.5 / 30,              // the first cut, midway between two frames, as he swings it off the comb
  skip: 2.247,                  // the seconds that cut leaves out: after it he is wheeling it up to its doorway
  // from here on the times are the story's own: the second cut leaves out SKIP2 seconds of his walk, and what
  // follows it plays that much sooner in the clip
  w3: [15.0, 20.0],             // the walk from that door along the pavement to the cab's kerb-side crew door
  cut2: 500.5 / 30,             // the second cut, midway between two frames, a few paces into that walk
  pull: [19.85, 20.25],         // he pulls the door open: its leaf swings out between him and the camera
  in: [20.2, 21.1],             // up the two steps behind it and into the cab
  sat: [21.2, 21.5],            // he comes up into the doorway, seated, seen through the open leaf's glass
  reach: [21.5, 21.8],          // he leans out and his hand goes to the handle at the leaf's outer edge
  shut: [21.8, 22.4],           // and pulls it shut
  tuck: [22.4, 22.65],          // the arm comes back down
  leave: [22.75, 23.75],        // the lorry eases forward and stops again
}
const SKIP2 = 88 / 30            // the seconds the second cut leaves out: after it he is two strides from the door
const AHEAD = 0.88                // how far the lorry eases forward at the end
export const duration = 642 / 30
export const stills = [92 / 30, 244 / 30, 308 / 30, 633 / 30]
export { steps, captions, callouts, meta } from "./meta.ts"

const KZ = 1.5                 // the kerb line
const ROW = 4.1                // where the terrace of shop fronts ends
const FZ = 3.45                // the shop fronts
const RAMP = { x0: 6.47, x1: 8.95, len: 0.6 } // the kerb ramp: where a wheel and a foot can cross the kerb
const L = 5.95 + 0.22          // the lifter's pivot x (END + 0.22)
const E = V(L + 0.5, 0, 0)     // where a 1100 L bin sits when its lip is on the comb
const H0 = 0.22                // the comb sits higher for the larger container
const TIP = 1.9                // radians: the whole mouth is in the hopper opening, under its lintel
const DOOR1 = [6.3, 7.9], DOOR2 = [8.05, 10.05]
const D1 = 7.1, D2 = 9.05      // the doors' centre lines
const HOME = FZ + 0.62         // where a container stands indoors: at the threshold, just behind the door line
const STACK = V(11.1, 0, KZ + 0.47) // the café tables, stacked at the kerb just beyond the bollards and the step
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
  return { len, keyS: keys.map((_, j) => S[j * 48]), at: at_ }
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
  // (the terrace ends a little way ahead of the lorry's tail: beyond it the pavement is open)
  scene.add(boxAt(ROW, 30, 2.3, 3.4, FZ, FZ + 2.5, M.mid))
  scene.add(boxAt(ROW - 0.1, 30, 3.4, 3.55, FZ - 0.1, FZ + 2.6, M.light))
  for (const [x0, x1] of [[ROW, DOOR1[0]], [DOOR1[1], DOOR2[0]], [DOOR2[1], 30]]) scene.add(boxAt(x0, x1, 0, 2.3, FZ, FZ + 2.5, M.mid))
  for (const [x0, x1] of [[ROW + 0.3, 5.95], [11.6, 14.4], [14.8, 17.8], [18.2, 21.2], [21.6, 24.6], [25.0, 28.0]]) {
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
  // before anything opens: the café tables are stacked and chained, there is no A-board out. Two bollards stand
  // at the kerb in front of the second door and a shop's step stands out beside the door, with a stack of tables
  // just beyond them: the kerb is shut to a container all the way along from the ramp
  for (const [x, z, n] of [[STACK.x, STACK.z, 4], [12.4, FZ - 0.75, 5]]) {
    // the stack at the kerb is the one the "obstacle" callout names
    const stack = new THREE.Group(); scene.add(stack)
    if (x === STACK.x) body(stack, "tables", "prop")
    for (let i = 0; i < n; i++) stack.add(at(cyl(0.45, 0.45, 0.05, M.light, 28), x, 0.9 + i * 0.07, z)) // tops, stacked
    stack.add(at(cyl(0.05, 0.05, 0.82, M.dark, 10), x, 0.45, z))                                          // the pedestals, stacked
    stack.add(at(cyl(0.22, 0.22, 0.03, M.dark, 20), x, 0.165, z))
    stack.add(at(cyl(0.2, 0.2, 0.05, M.steel, 20), x, 0.62, z))                                            // the chain round them
  }
  for (const x of [9.25, 10.0]) scene.add(at(cyl(0.09, 0.09, 0.95, M.dark, 14), x, 0.62, KZ + 0.15))
  scene.add(boxAt(10.1, 10.95, 0.15, 0.32, FZ - 0.42, FZ, M.light))

  // ---- the lorry: one firm, idling the whole time
  const truck = body(new THREE.Group(), "lorry", "vehicle"); scene.add(truck)
  const rl = rearLoader(truck, { comb: M.dark })
  const lifter = rl.lifter
  body(lifter.rise, "lifter", "part")
  truck.traverse((m) => {
    if (!m.isMesh) return
    // the tailgate is a side profile extruded round the hopper opening: its box covers the opening itself
    if (m.geometry.type === "ExtrudeGeometry" || m.geometry.type === "ShapeGeometry") { m.geometry.computeBoundingBox(); if (m.geometry.boundingBox.max.x > rl.END - 0.1) hollow(m) }
    // the dark box behind the opening is the hopper's cavity
    if (m.material === M.void) hollow(m)
  })
  // the kerb-side crew door: the cab is a shell he climbs into, and the fixed pane on that side gives way to a
  // hinged leaf, solid below and glazed above, over a dark doorway that reaches down to the top step
  const DX = CAB.x0 + 1.5, DZ = 1.34
  for (const m of truck.children) {
    if (!m.isMesh) continue
    if (m.material === M.glass && Math.abs(m.position.x - DX) < 0.01 && m.position.z > 0) m.visible = false
    // the cab's two halves stand for the room inside
    if (m.material === M.white && Math.abs(m.position.z) < 0.01 && (m.geometry.type === "ExtrudeGeometry" || Math.abs(m.position.x - (CAB.x0 + CAB.x1) / 2) < 0.01)) hollow(m)
    // the dark panel behind the crew door stands for its open doorway
    if (m.material === M.dark && Math.abs(m.position.x - DX) < 0.01 && Math.abs(m.position.y - 1.92) < 0.01 && m.position.z > 0) hollow(m)
  }
  truck.add(hollow(boxAt(DX - 0.33, DX + 0.33, 0.85, 1.14, 1.2, 1.262, M.dark))) // the doorway, down to the top step
  const pane = new THREE.MeshStandardMaterial({ color: "#8fa0ae", roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.34 })
  const leaf = body(new THREE.Group(), "cab-door", "part"); leaf.position.set(DX - 0.36, 0, DZ); truck.add(leaf)
  leaf.add(boxAt(0.03, 0.69, 0.9, 1.93, -0.012, 0.012, M.light))
  // the leaf's glass: the seated collector is seen through it
  leaf.add(clear(at(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.014), pane), 0.36, 2.31, 0)))
  for (const y of [0.89, 1.94, 2.68]) leaf.add(at(rbox(0.72, 0.05, 0.03, M.dark, 0.01), 0.36, y, 0))
  for (const x of [0.025, 0.695]) leaf.add(at(rbox(0.05, 1.84, 0.03, M.dark, 0.01), x, 1.785, 0))
  // the collector seated at that window, head and shoulders in profile, a tablet in his hand: a second set of
  // meshes for the one man, which takes over while the shut door's solid half hides it
  // (the group's origin is at his hips, so that he can lean)
  const SEAT = 1.7
  const seated = body(new THREE.Group(), "collector-seated", "person"); seated.position.set(DX + 0.1, SEAT, 1.293); truck.add(seated)
  seated.add(at(rbox(0.34, 0.26, 0.05, M.accent, 0.02), 0, 2.08 - SEAT, 0))
  { const head = shade(cyl(0.115, 0.115, 0.05, M.accent, 24)); head.rotation.x = HP; seated.add(at(head, -0.03, 2.36 - SEAT, 0)) }
  seated.add(at(rbox(0.24, 0.075, 0.05, M.accent, 0.02), -0.17, 2.03 - SEAT, 0))
  seated.add(at(rbox(0.035, 0.18, 0.05, M.white, 0.012), -0.29, 2.08 - SEAT, 0))
  // his other arm, upper and fore: it hangs below the window until he reaches out for the handle on the leaf's
  // outer edge, the elbow out behind him
  const ARM = 0.36
  const arms2 = [0, 1].map(() => { const m = shade(new THREE.Mesh(new THREE.BoxGeometry(ARM, 0.07, 0.03), M.accent)); seated.add(m); return m })
  const SHOULDER = V(0.05, 2.14 - SEAT, 0), REST = V(-0.05, 1.55 - SEAT, 0), POLE = V(1, 0.05, 0.3), LEAN = 0.1
  const GRIP = [0.6, 2.06, -0.05] // the grip: along the leaf from its hinge, its height, just inside it
  leaf.add(at(rbox(0.03, 0.15, 0.02, M.white, 0.008), GRIP[0], GRIP[1], -0.024)) // the handle he pulls it shut by
  const bone = (m, a, b) => { // a box from a to b
    const x = b.clone().sub(a).normalize(), z = x.clone().cross(V(0, 1, 0)).normalize(), y = z.clone().cross(x)
    m.quaternion.setFromRotationMatrix(M2.makeBasis(x, y, z)); m.position.copy(a).add(b).multiplyScalar(0.5)
  }
  // the hatched dwell band: where the lorry stands, for a time nobody has published
  scene.add(shade(boxAt(-4.7, 6.3, 0.003, 0.008, -2.1, KZ - 0.05, sch.schematic)))

  // ---- the collector and the containers (accent: the collector and the container he moves)
  const p = person({ mat: M.accent })
  const man = body(p.group, "collector", "person"); scene.add(man)
  const bins = [bin4({ body: M.accent, lid: M.accentLight }), bin4({ body: M.accent, lid: M.accentLight })]
  bins.forEach((b, i) => { b.group.matrixAutoUpdate = false; scene.add(body(b.group, `bin-${i + 1}`, "container")) })
  // container 1: pulled straight out of its doorway and down the ramp, then swung round onto the comb
  const P1 = pathOf([[D1, HOME, HP], [D1, 3.0, HP], [D1, 2.0, HP], [D1, 0.85, HP], [7.15, 0.32, 0.75 * PI], [6.97, 0.03, PI], [E.x, 0, PI]])
  // container 2: pulled out, swung round between the bollards and the step to head along the shop fronts, then
  // pushed lip first down the ramp and onto the comb
  const P2 = pathOf([[D2, HOME, HP], [D2, 3.8, HP], [D2, 3.5, HP], [8.87, 3.05, 0.75 * PI], [8.3, 2.62, PI], [7.75, 2.55, 1.06 * PI], [7.3, 2.1, 1.1 * PI], [7.15, 1.2, 1.1 * PI], [7.0, 0.4, 1.05 * PI], [6.85, 0.03, PI], [E.x, 0, PI]])
  const HALF = P2.keyS[3]      // half swung round: where he stops for a breath
  // the collector's own walks: from the first door to the second, and from the second to the lorry's tail
  const KNOCK = [D2, FZ - 0.72]
  const W1 = walkOf([[D1, HOME - REACH], [8.05, FZ - 0.8], KNOCK])
  // at the cab: where he stands to pull the door, and the toe-holds on the two steps under it (their tops and
  // outer edge, from the chassis)
  const CABX = CAB.x1 - 0.35, PULL = [CAB.x1 + 0.1, 1.97], TOE = [1.335, 1.32], STEPS = [0.445, 0.825], INZ = 0.85
  const W3 = walkOf([[D2, HOME - REACH], [7.6, 2.45], [3.0, 2.3], [-1.0, 2.15], PULL])

  const late = (t) => (t < T.cut ? t : t + T.skip) // the clock the second container's return runs on
  const s1 = (t) => (t < T.b1[0] ? P1.len * glide(ramp(t, T.f1[0], T.f1[1]), 0.12) : P1.len * (1 - glide(ramp(t, T.b1[0], T.b1[1]), 0.12)))
  const s2 = (t) => (t < T.o2a[1] ? HALF * glide(ramp(t, T.o2a[0], T.o2a[1]), 0.25) : t < T.o2b[1] ? HALF + (P2.len - HALF) * glide(ramp(t, T.o2b[0], T.o2b[1]), 0.12) : P2.len * (1 - glide(ramp(late(t), T.b2[0], T.b2[1]), 0.12)))
  const HOME2 = T.b2[1] - T.skip // when the second container is back in its doorway
  const GONE = T.in[1], APPEAR = T.in[1] + 0.04 // when he is inside the cab, and when the seated figure takes over
  const cycle = (t, t0, cyc) => ({ a: TIP * (glide(ramp(t, t0 + LATCH, t0 + LATCH + UP), 0.18) - glide(ramp(t, t0 + cyc - UP, t0 + cyc), 0.18)), on: t >= t0 && t < t0 + cyc })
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
  // after the first cut: from over the lorry's kerb-side edge, looking along the fronts at the two doorways, so
  // that his walk to the cab comes towards the lens; after the second: from the open pavement ahead of the cab,
  // on its kerb side, where it still does
  const DOORS = { pos: V(-1.0, 6.0, 0.8), target: V(8.3, 1.0, 3.3), fov: 22 }
  const KERB = { pos: V(-7.9, 2.8, 7.2), target: V(CAB.x0 + 1.75, 1.9, 1.3), fov: 22 }

  // his grip on a handle: on while he wheels, off while the lifter has the container
  const EASE = 0.4
  const grip = (t) => {
    const held = (t0, cyc) => ss((t - t0) / EASE) - ss((t - (t0 + cyc - EASE)) / EASE)
    if (t < T.open2[0] + 0.37) return (1 - held(T.f1[1], CYC1)) * (1 - ss((t - (T.b1[1] - 0.15)) / EASE))
    return ss((t - (T.open2[0] + 0.37)) / EASE) * (1 - held(T.o2b[1], CYC2)) * (1 - ss((t - (HOME2 - 0.15)) / EASE)) // once the nearer leaf has passed
  }
  // up the cab's two steps and in: five beats (a foot across and up, the body after it; again; then through the
  // doorway). Each foot is [how far along from where he stood to the toe-hold, height of its sole]; one is
  // planted before the other leaves
  const stepIn = (t) => {
    const u = 5 * ramp(t, T.in[0], T.in[1]), rise = STEPS[1] - STEPS[0], lift = STEPS[0] - 0.15
    const foot = (d) => [ss((u - d - 0.1) / 1.25), 0.15 + (lift + 0.06) * ss((u - d) / 0.95) - 0.06 * ss((u - d - 0.85) / 0.4) + rise * ss((u - d - 2) / 0.95)]
    return { u, r: ss((u - 0.2) / 2.2), deep: ss((u - 3.6) / 1.4), y: 0.15 + lift * ss((u - 0.8) / 1.4) + rise * ss((u - 2.6) / 1.2), feet: [foot(0), foot(1.05)] }
  }
  // where he is at time t and which way he faces
  const clearOf = (t, t0, cyc) => 0.42 * (ss((t - t0) / 0.5) - ss((t - (t0 + cyc - 0.5)) / 0.5)) // a pace back while the lifter works
  const where = (t) => {
    if (t < T.f1[1] || (t >= T.b1[0] && t < T.b1[1])) { const q = P1.at(s1(t)); return { x: q.cx, z: q.cz, fa: q.a } }
    if (t < T.b1[0]) return { x: E.x + REACH + clearOf(t, T.f1[1], CYC1), z: 0, fa: PI }
    if (t < T.w1[1]) {
      const s = W1.len * glide(ramp(t, T.w1[0], T.w1[1]), 0.14), q = W1.at(s)
      return { x: q.x, z: q.z, fa: mixAng(mixAng(HP, q.fa, ss(s / 1.0)), HP, ss((s - (W1.len - 1.0)) / 1.0)) }
    }
    if (t < T.o2a[0]) return { x: KNOCK[0], z: lerp(KNOCK[1], HOME - REACH, ss((t - T.open2[0] - 0.1) / (T.o2a[0] - T.open2[0] - 0.1))), fa: HP }
    if (t < T.o2b[1] || (t >= T.b2[0] && t < HOME2)) { const q = P2.at(s2(t)); return { x: q.cx, z: q.cz, fa: q.a } }
    if (t < T.b2[0]) return { x: E.x + REACH + clearOf(t, T.o2b[1], CYC2), z: 0, fa: PI }
    if (t < T.w3[1]) {
      const s = W3.len * glide(ramp(t, T.w3[0], T.w3[1]), 0.08), q = W3.at(s)
      return { x: q.x, z: q.z, fa: mixAng(mixAng(HP, q.fa, ss(s / 1.0)), -HP, ss((s - (W3.len - 0.9)) / 0.9)) }
    }
    if (t < T.in[0]) return { x: PULL[0], z: PULL[1], fa: -HP } // beside the leaf's free edge as it swings out
    const c = stepIn(t)
    return { x: lerp(PULL[0], CABX, c.r), z: lerp(lerp(PULL[1], TOE[0], c.r), INZ, c.deep), fa: -HP, in: c }
  }
  // how far he has walked by time t, for his gait: summed once, over the whole clip (the cut is not a walk)
  const DT = 1 / 120, walked = [0]
  { let a = where(0); for (let i = 1; i * DT <= duration + SKIP2 + 0.2; i++) { const b = where(i * DT), d = Math.hypot(b.x - a.x, b.z - a.z); walked.push(walked[i - 1] + (d < 0.2 ? d : 0)); a = b } }
  const walkedAt = (t) => { const f = clamp(t, 0, duration + SKIP2 + 0.1) / DT, i = Math.min(walked.length - 2, Math.floor(f)); return lerp(walked[i], walked[i + 1], f - i) }
  // a leg from the hip to a foot `fwd` ahead and `down` below it: the pictogram has no knee, so a raised leg is drawn shorter
  const legTo = (leg, fwd, down) => { down = Math.max(0.05, down); leg.rotation.z = Math.atan2(fwd, down); leg.scale.y = Math.min(HIP, Math.hypot(fwd, down)) / HIP; leg.position.y = HIP }
  const armTo = (r, up, low, w) => { r.up.rotation.z = lerp(r.up.rotation.z, up, w); r.low.rotation.z = lerp(r.low.rotation.z, low, w) }
  const fade = (t, t0, t1) => ss((t - t0) / 0.12) * (1 - ss((t - (t1 - 0.12)) / 0.12))
  // while he wheels, his hands go to the handle, wherever the castors have put it (it swings a hand's breadth as
  // the container pitches on the ramp): how far that moves him, taken over half a second so that he gives with
  // it rather than jerks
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

  function update(clip) {
    const t = clip < T.cut2 ? clip : clip + SKIP2 // the story's time
    const after = t >= T.cut
    truck.position.x = t < T.leave[0] ? 0.75 * Math.pow(1 - clamp(t / T.stop), 2.5) : -AHEAD * ss((t - T.leave[0]) / (T.leave[1] - T.leave[0]))
    leaf.rotation.y = -HP * (ss((t - T.pull[0]) / (T.pull[1] - T.pull[0])) - ss((t - T.shut[0]) / (T.shut[1] - T.shut[0])))
    { const low = 1 - ss((t - T.sat[0]) / (T.sat[1] - T.sat[0])); seated.visible = t >= APPEAR; seated.position.y = SEAT - 0.75 * low; seated.rotation.z = 0.3 * low } // bent low behind the open leaf's solid half, then up
    { // his arm: he leans out, his hand goes to the handle, comes in with the leaf as it shuts, and back down
      const reach = ss((t - T.reach[0]) / (T.reach[1] - T.reach[0])), out = reach * (1 - ss((t - T.tuck[0]) / (T.tuck[1] - T.tuck[0]))), th = leaf.rotation.y
      seated.position.z = 1.293 + LEAN * reach * (1 - ss((t - T.shut[0]) / (T.shut[1] - T.shut[0])))
      const hand = V(leaf.position.x + GRIP[0] * Math.cos(th) + GRIP[2] * Math.sin(th), GRIP[1], leaf.position.z - GRIP[0] * Math.sin(th) + GRIP[2] * Math.cos(th)).sub(seated.position).lerp(REST, 1 - out)
      const d = hand.clone().sub(SHOULDER), len = Math.min(d.length(), 2 * ARM - 0.005), u = d.clone().normalize()
      hand.copy(SHOULDER).addScaledVector(u, len)
      // the elbow: out behind him while he pulls; it comes round from his side as he reaches, and goes back in
      // past his body as the leaf comes to
      const e1 = POLE.clone().addScaledVector(u, -POLE.dot(u)).normalize(), e2 = u.clone().cross(e1)
      const phi = PI * (1 - reach) - HP * (1 - ss(-th / HP / 0.6)) * reach - HP * ss((t - T.tuck[0]) / (T.tuck[1] - T.tuck[0]))
      const pole = e1.multiplyScalar(Math.cos(phi)).addScaledVector(e2, Math.sin(phi))
      const elbow = SHOULDER.clone().addScaledVector(u, len / 2).addScaledVector(pole, Math.sqrt(ARM * ARM - (len * len) / 4))
      bone(arms2[0], SHOULDER, elbow); bone(arms2[1], elbow, hand)
    }
    const c1 = cycle(t, T.f1[1], CYC1), c2 = cycle(t, T.o2b[1], CYC2)
    lifter.setPose(H0, c1.on ? c1.a : c2.on ? c2.a : 0); truck.updateMatrixWorld(true)
    place(bins[0], P1, s1(t), c1); place(bins[1], P2, s2(t), c2)
    setDoor(ss((t - T.open2[0]) / (T.open2[1] - T.open2[0])))

    // the collector: his gait first (the arms swing against the legs), then what his hands are doing
    const w = where(t), g = grip(t)
    const amp = w.in ? 0 : clamp((walkedAt(t + 0.08) - walkedAt(t - 0.08)) / 0.16 / 1.5), swing = Math.sin(walkedAt(t) * PACE) * 0.55 * amp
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
    let y
    if (!w.in) {
      // each foot on the ground under it (the ramp slopes), the hip as high as the shorter reach allows
      const fwd = [HIP * Math.sin(swing), -HIP * Math.sin(swing)], cf = Math.cos(w.fa), sf = Math.sin(w.fa)
      const ground = fwd.map((f) => surf(w.x + f * cf, w.z + f * sf) + 0.05 * Math.abs(f)) // a foot at the end of its stride is on its toe or its heel
      const reach = fwd.map((f, i) => ground[i] + Math.sqrt(HIP * HIP - f * f))
      const hip = -Math.log(Math.exp(-120 * reach[0]) + Math.exp(-120 * reach[1])) / 120 // the lower of the two, without a corner
      p.legs.forEach((leg, i) => legTo(leg, fwd[i], hip - ground[i]))
      y = hip - HIP
    } else {
      // up the steps: he faces the cab, so a foot ahead of him is nearer the lorry
      y = w.in.y
      p.legs.forEach((leg, i) => legTo(leg, (PULL[1] - TOE[0]) * (w.in.feet[i][0] - w.in.r), y + HIP - w.in.feet[i][1]))
    }
    if (t > T.w3[1] - 0.5) armTo(p.arms[0], 1.0, 0.5, ss((t - (T.w3[1] - 0.5)) / 0.5) * (1 - ss((t - (T.pull[0] + 0.15)) / 0.45))) // his hand on the leaf as it starts to swing
    man.position.set(w.x, y, w.z)
    man.rotation.y = -w.fa
    man.visible = t < GONE
    const follow = fade(t, -1, T.f1[1]) + fade(t, T.b1[0], T.b1[1]) + fade(t, T.o2a[0], T.o2b[1]) + (after ? fade(t, T.cut - 1, HOME2) : fade(t, T.b2[0], T.cut + 1))
    if (follow > 0) { const d = toHandle(t); man.position.x += d[0] * follow; man.position.z += d[1] * follow }

    const shot = clip >= T.cut2 ? KERB : after ? DOORS : WIDE
    const cam = { pos: shot.pos.clone(), target: shot.target.clone(), fov: shot.fov }
    cam.anchors = {
      lorry: V(6.02, 1.55, -1.12),             // the lorry's tail, at its road-side lamps: in frame in steps 1 and 3
      dwell: V(6.1, 0.02, -1.4),               // the hatched stop band, at its near end
      door: V(D2, 2.15, FZ),                   // the second goods door, above his head
      obstacle: V(STACK.x, 1.2, STACK.z),      // the stacked tables at the kerb, the bollards beside them
      cab: V(truck.position.x + DX, 2.4, DZ),  // the crew door's window, where he sits
    }
    return cam
  }

  // What is true by design, for the continuity check. His hands are on a container's handle while he wheels it
  // and off while the lifter has it; a container's lip is on the comb for one lifter cycle (and slides onto and
  // off it just before and after), and its mouth is in the hopper opening while it is tipped; he raps on the shut
  // door; at the cab his hand is on the leaf he pulls, his feet are on the lorry's steps, he goes in through the
  // doorway out of sight, and the seated figure that takes over is inside the cab, his hand on the leaf as he
  // pulls it shut.
  const check = {
    contacts: [
      { of: ["lorry", "lifter"] }, // the lifter is mounted on the tailgate
      { of: ["collector", "bin-1"], from: 0, to: T.f1[1] + EASE },
      { of: ["bin-1", "lifter"], from: T.f1[1] - 0.15, to: T.f1[1] + CYC1 + 0.15 },
      { of: ["collector", "bin-1"], from: T.f1[1] + CYC1 - EASE, to: T.b1[1] + EASE },
      { of: ["collector", "door-2"], from: T.knock[0] - 0.55, to: T.open2[0] + 0.4 },
      { of: ["collector", "bin-2"], from: T.open2[0] + 0.37, to: T.o2b[1] + EASE },
      { of: ["bin-2", "lifter"], from: T.o2b[1] - 0.15, to: T.o2b[1] + CYC2 + 0.15 },
      { of: ["collector", "bin-2"], from: T.o2b[1] + CYC2 - EASE, to: HOME2 + EASE },
      { of: ["collector", "cab-door"], from: T.w3[1] - 0.5 - SKIP2, to: T.pull[0] + 0.6 - SKIP2 },
      { of: ["collector", "lorry"], from: T.in[0] + 0.15 * (T.in[1] - T.in[0]) - SKIP2 }, // a foot on its step, then through its doorway
      { of: ["collector-seated", "lorry"], inside: true }, // seated in the cab
      { of: ["collector-seated", "cab-door"], from: T.reach[1] - SKIP2, to: T.tuck[0] - SKIP2 }, // his hand on the leaf as he pulls it shut
    ],
    cuts: [T.cut, T.cut2],
    events: [{ id: "collector", at: GONE - SKIP2 }, { id: "collector-seated", at: APPEAR - SKIP2 }], // he goes in behind the cab wall; the seated figure comes in bent low behind the open leaf's solid half
    free: [],
    subjects: [["collector", "bin-1"], ["collector"], ["collector", "bin-2"], ["collector-seated"]],
    people: [["collector"], ["collector"], ["collector"], []], // step 4 is about one man in two bodies: neither is there throughout it
    anchors: { lorry: "lorry", dwell: null /* a band painted on the carriageway */, door: "door-2", obstacle: "tables", cab: "cab-door" },
  }
  return { update, check }
}
