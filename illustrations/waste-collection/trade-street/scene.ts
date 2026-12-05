// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/trade-street: an inner-London street at dawn, the problem case (commercial collection). One
// firm, one lorry, idling the whole time. The commercial containers are kept indoors: every one is fetched from a
// door and taken back to it. The first stands ready in an open doorway: the collector pulls it out, swings it onto
// the lifter, tips it and wheels it back in. The next door is shut, so he knocks and waits while the lorry idles;
// the door opens, he steps in and pulls the container out, and because stacked café tables and a row of bollards
// stand between the door and the kerb he wheels it along the shop fronts and round them to the lifter; then back
// the same way and in through the door. He walks round the tail to the cab, climbs in and sits checking where to
// go next, engine still running, and the lorry leaves. The dawn is implied by closed shutters and an empty
// street, never by the light. The stop's duration is not published: its band on the carriageway is hatched,
// "observed, not published". The setting is "an inner-London street": never anyone's home or street.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, handsAt, bin4, shade, at, CAB } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 16.4
export const stills = [1.98, 4.95, 6.33, 15.1]
export { steps, captions, callouts, meta } from "./meta.ts"

// The clock, in clip seconds. A lifter cycle lasts CYC: up, tipped and held, down.
const CYC = 1.2
const T = {
  stop: 0.45,                   // the lorry is at rest
  c1: 1.2,                      // container 1 on the comb
  b1: [2.45, 3.8],              // container 1 back to its door
  w1: [3.8, 4.4],               // the walk to the shut door
  knock: 4.72, open2: [5.0, 5.3],
  in2: [5.2, 5.5],              // he steps into the doorway
  o2: [5.5, 6.25],              // container 2 pulled out and swung round
  p2: [6.42, 7.72],             // pushed along the shop fronts, round the tables, to the lifter
  c2: 7.72,
  b2: [8.97, 10.77],            // and back in through the door
  w2: [10.8, 14.2],             // the walk round the tail to the cab
  shut2: [11.3, 11.7],
  cut: 12.45,                   // the one cut: midway between frames 373 and 374
  cabOpen: [13.95, 14.22], climb: [14.25, 14.65], sit: [14.5, 14.72], cabShut: [14.7, 14.95],
  leave: 15.2,
}

const FZ = 4.5                 // the shop fronts
const L = 5.95 + 0.22          // the lifter's pivot x (END + 0.22)
const E = V(L + 0.5, 0, 0)     // where a 1100 L bin sits when its lip is on the comb
const H0 = 0.22                // the comb sits higher for the larger container
const DOOR1 = [6.3, 7.9], DOOR2 = [8.8, 10.4]
const STACK = V(8.7, 0, 2.2)   // the café tables, stacked at the kerb
const PI = Math.PI, HP = Math.PI / 2
const REACH = 1.25             // from a container's centre back to the collector's feet

const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
// A steady pace with a short start and stop: the peak is barely above the mean.
const glide = (u, a = 0.16) => { u = clamp(u); return u < a ? (u * u) / (2 * a * (1 - a)) : u < 1 - a ? (u - a / 2) / (1 - a) : 1 - ((1 - u) * (1 - u)) / (2 * a * (1 - a)) }
const mixAng = (a, b, u) => a + (((((b - a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI) * u
// The kerb, as a wheel and as a foot meet it.
const kerbW = (z) => 0.15 * ss((z - 1.62) / 0.16)
const kerbP = (z) => 0.15 * ss((z - 1.5) / 0.3)

// A path over the ground through keys [x, z, heading]: position by arc length, the heading eased from key to key
// (a four-castor container turns freely, so its heading need not follow its travel).
const pathOf = (keys) => {
  const n = keys.length - 1, N = n * 48
  const curve = new THREE.CatmullRomCurve3(keys.map((k) => V(k[0], 0, k[1])), false, "centripetal")
  const S = [0], X = [keys[0][0]], Z = [keys[0][1]], A = [keys[0][2] ?? 0]
  for (let i = 1; i <= N; i++) {
    const p = curve.getPoint(i / N), f = (i / N) * n, j = Math.min(n - 1, Math.floor(f))
    S.push(S[i - 1] + Math.hypot(p.x - X[i - 1], p.z - Z[i - 1])); X.push(p.x); Z.push(p.z)
    A.push(lerp(keys[j][2] ?? 0, keys[j + 1][2] ?? 0, ss(f - j)))
  }
  const len = S[N]
  const at_ = (s) => {
    s = clamp(s, 0, len)
    let lo = 0, hi = N
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m }
    const w = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo])
    const a = Math.max(0, lo - 1), b = Math.min(N, hi + 1), d = Math.hypot(X[b] - X[a], Z[b] - Z[a]) || 1
    return { x: lerp(X[lo], X[hi], w), z: lerp(Z[lo], Z[hi], w), a: lerp(A[lo], A[hi], w), tx: (X[b] - X[a]) / d, tz: (Z[b] - Z[a]) / d }
  }
  return { len, keyS: keys.map((_, j) => S[j * 48]), at: at_ }
}

export function build(studio) {
  const { scene } = studio
  roadPlinth(scene, -40, 30, { paveDepth: FZ - 1.7 })
  const sch = cutMaterials()

  // ---- the street: a row of shop fronts behind the pavement, shutters down, two goods doors
  scene.add(boxAt(-14, 30, 2.3, 3.4, FZ, FZ + 2.5, M.mid))
  scene.add(boxAt(-14, 30, 3.4, 3.55, FZ - 0.1, FZ + 2.6, M.light))
  for (const [x0, x1] of [[-14, DOOR1[0]], [DOOR1[1], DOOR2[0]], [DOOR2[1], 30]]) scene.add(boxAt(x0, x1, 0, 2.3, FZ, FZ + 2.5, M.mid))
  for (const [x0, x1] of [[-14.1, -11.1], [-10.7, -7.7], [-7.3, -4.3], [-3.9, -0.9], [-0.5, 2.5], [2.9, 5.9], [10.8, 13.6], [14.0, 17.0], [17.4, 20.4], [20.8, 23.8], [24.2, 27.2]]) {
    scene.add(boxAt(x0, x1, 0.25, 2.8, FZ - 0.04, FZ, M.dark))
    for (let y = 0.4; y < 2.8; y += 0.22) scene.add(boxAt(x0, x1, y, y + 0.03, FZ - 0.06, FZ - 0.03, M.steel))
  }
  // each goods door: a dark room behind a pair of leaves that open inwards
  const leaves = [DOOR1, DOOR2].map(([x0, x1]) => {
    scene.add(boxAt(x0, x1, -0.6, 0.15, FZ, FZ + 2.5, M.void))
    scene.add(boxAt(x0, x0 + 0.02, 0.15, 2.3, FZ + 0.06, FZ + 2.5, M.void), boxAt(x1 - 0.02, x1, 0.15, 2.3, FZ + 0.06, FZ + 2.5, M.void))
    scene.add(boxAt(x0, x1, 0.15, 2.3, FZ + 2.4, FZ + 2.5, M.void), boxAt(x0, x1, 2.28, 2.3, FZ, FZ + 2.5, M.void))
    return [[x0, 1], [x1, -1]].map(([x, k]) => {
      const g = new THREE.Group(); g.position.set(x, 0, FZ + 0.03); scene.add(g)
      g.add(boxAt(k > 0 ? 0 : -0.79, k > 0 ? 0.79 : 0, 0.16, 2.28, -0.025, 0.025, M.white))
      return { g, k }
    })
  })
  const setDoor = (pair, open) => { for (const { g, k } of pair) g.rotation.y = -k * HP * open }
  // before anything opens: the café tables are stacked and chained, there is no A-board out. One stack stands at the
  // kerb where the row of bollards ends, so the kerb is shut to a container all the way along from the second door;
  // a shop's step stands out beside that door
  for (const [x, z, n] of [[STACK.x, STACK.z, 4], [11.9, 3.75, 5]]) {
    for (let i = 0; i < n; i++) scene.add(at(cyl(0.45, 0.45, 0.05, M.light, 28), x, 0.9 + i * 0.07, z)) // tops, stacked
    scene.add(at(cyl(0.05, 0.05, 0.82, M.dark, 10), x, 0.45, z))                                          // the pedestals, stacked
    scene.add(at(cyl(0.22, 0.22, 0.03, M.dark, 20), x, 0.165, z))
    scene.add(at(cyl(0.2, 0.2, 0.05, M.steel, 20), x, 0.62, z))                                            // the chain round them
  }
  for (const x of [9.3, 10.3, 11.3, 12.3, 13.3]) scene.add(at(cyl(0.09, 0.09, 0.95, M.dark, 14), x, 0.62, 1.9))
  scene.add(boxAt(10.55, 11.45, 0.15, 0.32, FZ - 0.42, FZ, M.light))

  // ---- the lorry: one firm, idling the whole time
  const truck = new THREE.Group(); scene.add(truck)
  const rl = rearLoader(truck, { comb: M.dark })
  const lifter = rl.lifter
  // the road-side crew door: the fixed pane gives way to a sliding leaf with clear glass, over a dark opening
  const DX = CAB.x0 + 1.5, DZ = -1.34
  for (const m of truck.children) if (m.material === M.glass && Math.abs(m.position.x - DX) < 0.01 && m.position.z < 0) m.visible = false
  const clear = new THREE.MeshStandardMaterial({ color: "#8fa0ae", roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.34 })
  const cabDoor = new THREE.Group(); cabDoor.position.set(DX, 1.92, DZ); truck.add(cabDoor)
  cabDoor.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.5, 0.014), clear))
  for (const y of [-0.77, 0.77]) cabDoor.add(at(rbox(0.72, 0.05, 0.03, M.dark, 0.01), 0, y, 0))
  for (const x of [-0.335, 0.335]) cabDoor.add(at(rbox(0.05, 1.58, 0.03, M.dark, 0.01), x, 0, 0))
  // the collector seated at that window, in profile, a tablet in his hand
  const seated = new THREE.Group(); truck.add(seated)
  seated.add(at(rbox(0.3, 0.56, 0.3, M.accent, 0.1, 3), 0.06, 1.9, 0))
  seated.add(at(shade(new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), M.accent)), 0.03, 2.36, 0))
  seated.add(at(rbox(0.36, 0.16, 0.26, M.accent, 0.06), -0.12, 1.62, 0))
  seated.add(at(rbox(0.3, 0.085, 0.2, M.accent, 0.04), -0.1, 1.92, 0))
  seated.add(at(rbox(0.035, 0.2, 0.3, M.white, 0.012), -0.27, 2.0, 0))
  seated.scale.z = 0.16
  // the hatched dwell band: where the lorry stands, for a time nobody has published
  scene.add(shade(boxAt(-4.7, 6.9, 0.004, 0.012, -2.1, 2.1, sch.schematic)))

  // ---- the collector and the containers (accent: the collector and the container he moves)
  const p = person({ mat: M.accent })
  scene.add(p.group)
  const bins = [bin4({ body: M.accent, lid: M.accentLight }), bin4({ body: M.accent, lid: M.accentLight })]
  for (const b of bins) { b.group.matrixAutoUpdate = false; scene.add(b.group) }
  // container 1: pulled straight out of its doorway and down the kerb, then swung round onto the comb
  const P1 = pathOf([[7.1, 4.9, HP], [7.1, 4.2, HP], [7.1, 3.4, HP], [7.1, 1.9, HP], [7.2, 0.9, 0.7 * PI], [7.25, 0.25, 0.95 * PI], [7.0, 0, PI], [E.x, 0, PI]])
  // container 2: pulled out, swung to head along the shop fronts, pushed past the tables, down the kerb, onto the comb
  const P2 = pathOf([[9.6, 5.9, HP], [9.6, 5.0, HP], [9.6, 4.4, HP], [9.6, 3.7, HP], [9.3, 3.5, PI], [8.75, 3.5, PI], [8.2, 3.5, PI], [7.55, 3.0, 1.3 * PI], [7.25, 1.9, 1.5 * PI], [7.3, 0.85, 1.4 * PI], [7.25, 0.25, 1.05 * PI], [7.0, 0, PI], [E.x, 0, PI]])
  const K2 = P2.keyS[4]
  // the collector's own walks: door to door, into the doorway, and round the tables and the tail to the cab
  const home = (P) => { const q = P.at(0); return [q.x - REACH * Math.cos(q.a), q.z - REACH * Math.sin(q.a)] }
  const KNOCK = [9.6, 3.95], CABSPOT = [DX, -1.85]
  const W1 = pathOf([home(P1), [8.3, 3.7], KNOCK])
  const WIN = pathOf([KNOCK, home(P2)])
  const W2 = pathOf([home(P2), [9.55, 4.0], [8.5, 3.4], [7.65, 2.4], [7.35, 0.6], [6.9, -1.0], [6.3, -1.75], [5.4, -1.85], [4.0, -1.85], [1.0, -1.85], CABSPOT])

  const s1 = (t) => (t < T.c1 ? P1.len * glide((t + 0.3) / (T.c1 + 0.3)) : t < T.b1[0] ? P1.len : P1.len * (1 - glide(ramp(t, T.b1[0], T.b1[1]))))
  const s2 = (t) => (t < T.o2[1] ? K2 * glide(ramp(t, T.o2[0], T.o2[1]), 0.2) : t < T.b2[0] ? K2 + (P2.len - K2) * glide(ramp(t, T.p2[0], T.p2[1])) : P2.len * (1 - glide(ramp(t, T.b2[0], T.b2[1]), 0.1)))
  const cycle = (t, t0) => {
    const u = (a, b) => seg(t, t0 + a, t0 + b)
    return { h: H0 + 1.5 * (u(0, 0.42) - u(0.86, CYC)), a: 2.4 * (u(0.25, 0.7) - u(0.86, 1.12)), on: t >= t0 && t < t0 + CYC }
  }
  const Mx = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, "YXZ")
  // a container on the ground at path distance s (riding the kerb on its wheels), or hung on the comb
  const place = (bin, P, s, c) => {
    if (c.on) { Mx.copy(lifter.tilt.matrixWorld).multiply(M2.makeTranslation(bin.depth / 2, -(1.05 + H0), 0)); bin.lid.rotation.z = -2.0 * clamp((c.a - 0.9) / 0.8) }
    else {
      const q = P.at(s), hx = Math.cos(q.a), hz = Math.sin(q.a)
      const yF = kerbW(q.z + 0.38 * hz), yR = kerbW(q.z - 0.38 * hz)
      EU.set(0, PI - q.a, Math.atan2(yR - yF, 0.76)); Q.setFromEuler(EU)
      Mx.compose(V(q.x, (yF + yR) / 2, q.z), Q, V(1, 1, 1)); bin.lid.rotation.z = 0
    }
    bin.group.matrix.copy(Mx); bin.group.matrixWorldNeedsUpdate = true
    return Mx.clone()
  }

  const WIDE = camAt(V(7.85, 1.6, 1.6), 24, 172, 30, 22)
  const CABW = camAt(V(-0.3, 1.6, -1.4), 22, 242, 8, 22), CABC = camAt(V(-3.0, 1.75, -1.3), 14.5, 205, 8, 22)
  const cabCam = cameraOf([[T.cut, CABW], [T.cut + 0.25, CABW], [T.cabOpen[0], CABC], [duration, CABC]])

  // the collector at time t: where he stands, which way he faces, how he moves
  const holding = (P, sOf, t) => {
    const s = sOf(t), q = P.at(s), v = (sOf(t + 0.02) - sOf(t - 0.02)) / 0.04
    const hx = Math.cos(q.a), hz = Math.sin(q.a), along = (q.tx * hx + q.tz * hz) * Math.sign(v)
    const amp = clamp(Math.abs(v) / 2.5)
    return { x: q.x - REACH * hx, z: q.z - REACH * hz, fa: q.a, amp, phase: s * 2.9, lean: (along > 0 ? -0.12 : -0.07) * along * amp - 0.04 }
  }
  const walking = (P, t, t0, t1, faIn, faOut) => {
    const sOf = (tt) => P.len * glide(ramp(tt, t0, t1), 0.12)
    const s = sOf(t), q = P.at(s), v = (sOf(t + 0.02) - sOf(t - 0.02)) / 0.04
    let fa = Math.atan2(q.tz, q.tx)
    if (faIn != null) fa = mixAng(faIn, fa, ss(s / 0.5))
    if (faOut != null) fa = mixAng(fa, faOut, ss((s - (P.len - 0.5)) / 0.5))
    return { x: q.x, z: q.z, fa, amp: clamp(v / 2.5), phase: s * 2.9, lean: -0.05 * clamp(v / 2.5) }
  }
  const who = (t) => {
    if (t < T.b1[1]) return holding(P1, s1, t)
    if (t < T.w1[1]) return walking(W1, t, T.w1[0], T.w1[1], HP, HP)
    if (t < T.in2[0]) return { x: KNOCK[0], z: KNOCK[1], fa: HP, knock: t < T.knock ? t - T.w1[1] : -1 }
    if (t < T.in2[1]) return walking(WIN, t, T.in2[0], T.in2[1], HP, HP)
    if (t < T.b2[1]) return holding(P2, s2, t)
    if (t < T.w2[1]) return walking(W2, t, T.w2[0], T.w2[1], HP, HP)
    const u = ramp(t, T.climb[0], T.climb[1])
    return { x: CABSPOT[0], z: lerp(lerp(CABSPOT[1], -1.42, ss(u / 0.5)), -0.7, ss((u - 0.45) / 0.55)), y: lerp(0.85 * ss(u / 0.5), 1.1, ss((u - 0.45) / 0.55)), fa: HP, climb: u, hidden: u >= 1 }
  }
  // his grip on a handle: on while he wheels, off while the lifter has the container
  const grip = (t) => {
    const off = (t0) => ss((t - t0) / 0.15) - ss((t - (t0 + CYC - 0.15)) / 0.15)
    if (t < T.b1[1]) return 1 - off(T.c1)
    if (t < T.in2[0]) return 1 - ss((t - T.b1[1]) / 0.12)
    if (t < T.b2[1]) return ss((t - (T.in2[1] - 0.12)) / 0.12) * (1 - off(T.c2))
    return 1 - ss((t - T.b2[1]) / 0.12)
  }

  function update(t) {
    truck.position.x = t < T.leave ? 3 * Math.pow(1 - clamp(t / T.stop), 2.5) : -15 * Math.pow(ramp(t, T.leave, duration - 0.1), 2)
    const c1 = cycle(t, T.c1), c2 = cycle(t, T.c2)
    const ci = c1.on ? c1 : c2.on ? c2 : { h: H0, a: 0 }
    lifter.setPose(ci.h, ci.a); truck.updateMatrixWorld(true)
    const B1 = place(bins[0], P1, s1(t), c1), B2 = place(bins[1], P2, s2(t), c2)

    setDoor(leaves[0], 1)
    setDoor(leaves[1], seg(t, T.open2[0], T.open2[1]) - seg(t, T.shut2[0], T.shut2[1]))
    cabDoor.position.x = DX + 0.74 * (seg(t, T.cabOpen[0], T.cabOpen[1]) - seg(t, T.cabShut[0], T.cabShut[1]))
    seated.visible = t >= T.sit[0]
    seated.position.set(DX, 0, lerp(-1.2, -1.292, seg(t, T.sit[0], T.sit[1])))

    // the collector
    const w = who(t), g = grip(t)
    standPose(p)
    if (w.amp) walkPose(p, w.phase, w.amp)
    p.torso.rotation.z = w.lean ?? 0
    if (w.knock >= 0) { const k = ss(w.knock / 0.08) * (1 - ss((w.knock - (T.knock - T.w1[1] - 0.08)) / 0.08)); p.arms[0].up.rotation.z = k * (1.45 + 0.35 * Math.sin(w.knock * 40)); p.arms[0].low.rotation.z = 0.05 + 0.5 * k }
    if (g > 0) p.arms.forEach((r) => { r.up.rotation.z = lerp(r.up.rotation.z, 1.0, g); r.low.rotation.z = lerp(r.low.rotation.z, 0.35, g) })
    if (w.climb != null) {
      const up = ss(w.climb / 0.5), inn = ss((w.climb - 0.45) / 0.55)
      p.torso.rotation.z = -0.5 * inn; p.legs[0].rotation.z = 0.9 * up * (1 - inn); p.arms.forEach((r) => { r.up.rotation.z = 0.7 * up; r.low.rotation.z = 0.4 * up })
    }
    p.group.position.set(w.x, w.y ?? kerbP(w.z), w.z); p.group.rotation.y = -w.fa
    p.group.visible = !w.hidden
    if (g > 0) {
      p.group.updateMatrixWorld(true)
      const d = V(0.52, 1.05, 0).applyMatrix4(t < T.w1[1] ? B1 : B2).sub(handsAt(p))
      p.group.position.x += d.x * g; p.group.position.z += d.z * g
    }

    const cam = t < T.cut ? { pos: WIDE.pos.clone(), target: WIDE.target.clone(), fov: WIDE.fov } : cabCam(t)
    cam.anchors = {
      lorry: V(6.02, 1.55, -1.12),             // the lorry's tail, at its road-side lamps: in frame in steps 1 and 3
      dwell: V(6.5, 0.02, -1.4),               // the hatched stop band, at its near end
      door: V(9.6, 2.15, FZ),                  // the second goods door, above his head
      obstacle: V(STACK.x, 1.2, STACK.z),      // the stacked tables at the kerb, the bollards beside them
      cab: V(truck.position.x + DX, 2.25, DZ), // the crew door's window
    }
    return cam
  }
  return { update }
}
