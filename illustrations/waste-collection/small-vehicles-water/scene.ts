// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/small-vehicles-water: two short panels played in sequence, joined by a hard cut. Amsterdam: a
// courier carries one bag at a time from a cargo bike along the quay and hands it to the crew of a waste barge
// moored on the Singel, who sets it down on the deck (AMS-19). São Paulo: a lutocar of 240 litres is pushed along
// a narrow lane and tipped into an electric tricycle that carries 280 kg (SAO-22, SAO-25). No dimension of the
// bike, the barge, the tricycle or the lutocar is published: each is a generic shape in the studio greys, and only
// the part that moves is the accent (the bags, then the lutocar). Nothing here is a mechanism, so nothing is hatched.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, seg, camAt } from "../../../lib/dossiers/illustrations/motion.ts"
import { person, walkPose, standPose, face, handsAt, bin2, sack, shade, at } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 16.7
// The city changes between two frames: frame 259 shows Amsterdam and frame 260 São Paulo. The switch sits midway
// between their times, so neither frame's shutter straddles it.
const CUT = 259.5 / 30
export const stills = [1.6, 5.85, 11.1, 14.6]
export { steps, captions, callouts, meta } from "./meta.ts"

const SP = V(60, 0, 0)
// The deck is the top of the hull's rounded edge (0.75 + 0.06). A sack's belly hangs 4 cm under its own origin,
// so it is stood SINK above a floor to rest on it.
const QUAY_Y = 1.1, DECK_Y = 0.81, SINK = 0.03

// ---------------------------------------------------------------- the people's arms
// A person's shoulder sits SH above the hip (which the pose sets: it drops with a stride); the arm is two links, UP and LOW.
const SH = 0.53, UP = 0.37, LOW = 0.36
// Puts both hands fx metres ahead of the feet and fy above them, the torso leaning `lean` radians forwards.
const reach = (p, fx, fy, lean = 0) => {
  p.torso.rotation.z = -lean
  const dx = fx - SH * Math.sin(lean), dy = fy - p.torso.position.y - SH * Math.cos(lean)
  const r = Math.min(Math.hypot(dx, dy), UP + LOW - 1e-3)
  const b = Math.acos(clamp((r * r - UP * UP - LOW * LOW) / (2 * UP * LOW), -1, 1))
  const a = Math.atan2(dx, -dy) - Math.atan2(LOW * Math.sin(b), UP + LOW * Math.cos(b)) + lean
  for (const arm of p.arms) { arm.up.rotation.z = a; arm.low.rotation.z = b }
}
const REST = [0.05, 0.74]      // hands hanging by the hips
const CARRY = [0.45, 0.95]     // a bag held in front of the belly
const HIGH = [0.5, 1.42]       // and held up at the chest, to clear the rim of the bike's box
const GRIP = 0.12              // a held bag's centre is this far ahead of the two hands, which take it by its sides
const BAG_R = 0.25, BAG_C = 0.26

export function build(studio) {
  const { scene } = studio
  const C = cutMaterials()
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.402; shadow.receiveShadow = true; scene.add(shadow)
  const tiled = (m, w, h) => { const c = m.clone(); c.map = m.map.clone(); c.map.repeat.set(w / 3, h / 3); c.map.needsUpdate = true; return c }
  // An open box: a floor and four walls.
  const tub = (g, x0, x1, y0, y1, zh, floor, mat, wall = 0.05) => {
    g.add(shade(boxAt(x0, x1, y0, floor, -zh, zh, mat)))
    g.add(shade(boxAt(x0, x0 + wall, floor, y1, -zh, zh, mat)), shade(boxAt(x1 - wall, x1, floor, y1, -zh, zh, mat)))
    g.add(shade(boxAt(x0 + wall, x1 - wall, floor, y1, -zh, -zh + wall, mat)), shade(boxAt(x0 + wall, x1 - wall, floor, y1, zh - wall, zh, mat)))
  }
  const bag = () => { const b = sack(); b.scale.set(BAG_R / 0.26, 1, BAG_R / 0.26 / 0.9); return b }

  // ---------------------------------------------------------------- Amsterdam: the quay, the canal, the barge
  const ams = new THREE.Group(); scene.add(ams)
  // the canal is seen from the water: its bed in section, the water, the barge against the quay wall
  ams.add(boxAt(-12, 14, -1.4, -0.8, -4.2, 4.4, [tiled(C.earthCut, 8.6, 0.6), tiled(C.earthCut, 8.6, 0.6), M.earth, M.earth, M.earth, tiled(C.earthCut, 24, 0.6)]))
  ams.add(boxAt(-12, 14, -0.8, 0, -4.2, 4.4, M.water))
  ams.add(boxAt(-12, 14, -1.4, QUAY_Y, 4.4, 8.5, [tiled(C.concreteCut, 4.1, 2.5), tiled(C.concreteCut, 4.1, 2.5), M.pave, M.concrete, tiled(C.concreteCut, 24, 2.5), M.concrete]))
  ams.add(boxAt(-12, 14, 0.95, 1.12, 4.38, 4.62, M.light))    // quay coping
  ams.add(boxAt(-12, 14, 0.0, 0.95, 4.38, 4.41, M.concrete))   // quay wall face above the water
  ams.add(boxAt(-12, 14, 0.0, 0.012, 4.3, 4.38, M.dark))       // tide line at the foot of the wall
  const barge = body(new THREE.Group(), "barge", "vehicle", { rests: false }); barge.position.set(4.0, 0, 2.7); ams.add(barge)   // bow towards -x, in the foreground
  {
    const L = 17, B = 3.0, FB = 0.75, DR = 0.9, t = barge
    const plan = new THREE.Shape()
    plan.moveTo(-L / 2 + 1.6, -B / 2); plan.lineTo(L / 2 - 0.5, -B / 2)
    plan.quadraticCurveTo(L / 2, -B / 2, L / 2, -B / 2 + 0.5); plan.lineTo(L / 2, B / 2 - 0.5); plan.quadraticCurveTo(L / 2, B / 2, L / 2 - 0.5, B / 2)
    plan.lineTo(-L / 2 + 1.6, B / 2); plan.quadraticCurveTo(-L / 2, B / 2, -L / 2, 0); plan.quadraticCurveTo(-L / 2, -B / 2, -L / 2 + 1.6, -B / 2)
    const hull = (y0, y1) => { const g = new THREE.ExtrudeGeometry(plan, { depth: y1 - y0, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 24 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g }
    t.add(shade(new THREE.Mesh(hull(-DR + 0.02, -0.02), M.dark)))
    t.add(shade(new THREE.Mesh(hull(0.0, FB - 0.12), M.light)))
    t.add(shade(new THREE.Mesh(hull(FB - 0.12, FB), M.mid)))
    for (const s of [-1, 1]) t.add(boxAt(-L / 2 + 1.2, L / 2 - 0.3, FB - 0.34, FB - 0.2, s * (B / 2 + 0.02) - 0.06, s * (B / 2 + 0.02) + 0.06, M.dark))
    // the hold under five cambered hatch covers; forward of it an open working deck where the bags are set down
    const H0 = -1.4, H1 = 3.4, hz = B / 2 - 0.45
    t.add(shade(boxAt(H0, H1, FB, FB + 0.45, -hz, hz, M.light)))
    const n = 5, hw = (H1 - H0) / n, coverMat = M.mid.clone(); coverMat.side = THREE.DoubleSide
    for (let i = 0; i < n; i++) {
      const cx = H0 + hw * (i + 0.5)
      const cover = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, hw - 0.06, 48, 1, true, Math.PI / 2 - Math.asin(hz / 6), 2 * Math.asin(hz / 6)), coverMat)
      cover.rotation.z = Math.PI / 2; cover.position.set(cx, FB + 0.45 - Math.sqrt(36 - hz * hz), 0); t.add(shade(cover))
      t.add(at(rbox(0.06, 0.06, 2 * hz + 0.04, M.dark, 0.02), H0 + hw * i, FB + 0.5, 0))
    }
    t.add(at(rbox(0.06, 0.06, 2 * hz + 0.04, M.dark, 0.02), H1, FB + 0.5, 0))
    t.add(shade(at(rbox(1.0, 0.18, 1.5, M.steel, 0.08), -6.9, FB + 0.09, 0)))
    for (const x of [-7.6, 7.6]) for (const s of [-1, 1]) t.add(at(cyl(0.1, 0.12, 0.3, M.dark, 16), x, FB + 0.15, s * 1.05))
    const WX0 = 4.7, WX1 = 7.4, WY = 2.75
    t.add(shade(at(rbox(WX1 - WX0, 0.9, 2.2, M.white, 0.1), (WX0 + WX1) / 2, FB + 0.45, 0)))
    t.add(shade(at(rbox(WX1 - WX0 - 0.2, WY - FB - 0.9, 2.0, M.white, 0.12), (WX0 + WX1) / 2, (FB + 0.9 + WY) / 2, 0)))
    t.add(shade(at(rbox(WX1 - WX0 + 0.3, 0.12, 2.4, M.light, 0.05), (WX0 + WX1) / 2, WY + 0.05, 0)))
    const gy = (FB + 0.9 + WY) / 2 + 0.1, gh = WY - FB - 1.25
    t.add(at(rbox(0.04, gh + 0.08, 1.7, M.dark, 0.04), WX0 + 0.08, gy, 0)); t.add(at(rbox(0.05, gh, 1.6, M.glass, 0.04), WX0 + 0.07, gy, 0))
    for (const s of [-1, 1]) for (const x of [WX0 + 0.75, WX0 + 1.75]) { t.add(at(rbox(0.86, gh + 0.08, 0.04, M.dark, 0.04), x, gy, s * 1.0)); t.add(at(rbox(0.78, gh, 0.05, M.glass, 0.04), x, gy, s * 1.005)) }
    t.add(at(rbox(0.3, 0.2, 0.05, M.dark, 0.02), WX1 - 0.4, FB + 0.5, 1.12))
    t.add(boxAt(-L / 2 + 1.6, L / 2 - 0.5, 0.0, 0.02, -B / 2 - 0.03, B / 2 + 0.03, M.dark))   // the waterline, along the straight sides
  }
  // a generic cargo bike: a frame, three small wheels, a saddle, an open grey box with one bag still to go
  const BIKE = V(-1.6, QUAY_Y, 6.2), BOX_FLOOR = 0.78, BOX_Z = 0.475, TAKE_X = 0.56
  const bike = body(new THREE.Group(), "bike", "vehicle"); bike.position.copy(BIKE); ams.add(bike)
  tub(bike, -0.3, 1.0, 0.5, 1.05, BOX_Z, BOX_FLOOR, M.mid)
  bike.add(boxAt(-0.85, 1.0, 0.38, 0.46, -0.4, 0.4, M.dark))
  for (const [x, z] of [[1.0, -0.42], [1.0, 0.42], [-1.0, 0]]) { const w = cyl(0.28, 0.28, 0.06, M.dark, 20); w.rotation.x = Math.PI / 2; bike.add(shade(at(w, x, 0.28, z))) }
  bike.add(boxAt(-1.0, -0.9, 0.6, 1.2, -0.04, 0.04, M.dark)); bike.add(boxAt(-1.1, -0.8, 1.15, 1.2, -0.3, 0.3, M.dark))
  bike.add(boxAt(-0.62, -0.56, 0.46, 0.96, -0.03, 0.03, M.dark)); bike.add(at(rbox(0.3, 0.07, 0.2, M.dark, 0.03), -0.6, 0.98, 0))
  bike.add(body(at(bag(), 0.0, BOX_FLOOR + SINK, 0), "bike-bag", "bag"))

  // the courier (a dark cap) and the barge's crew (a dark band round the chest), so the two read apart
  const courier = person(), crew = person()
  courier.torso.add(at(cyl(0.11, 0.112, 0.08, M.dark, 20), 0, 0.84, 0), at(rbox(0.1, 0.025, 0.14, M.dark, 0.01), 0.13, 0.815, 0))
  crew.torso.add(at(rbox(0.275, 0.13, 0.43, M.dark, 0.05), 0, 0.33, 0))
  body(courier.group, "courier", "person"); body(crew.group, "crew", "person")
  ams.add(courier.group, crew.group)
  // the bag that changes hands starts in the bike's box; two more are already on the deck
  const moving = body(bag(), "bag", "bag"); ams.add(moving)
  const HX = 1.6                                                   // the hand-over, along the quay
  const AT_BOX = V(BIKE.x + TAKE_X, QUAY_Y, BIKE.z - BOX_Z - 0.4) // the courier beside the box, on its canal side
  const EDGE = V(HX, QUAY_Y, 4.85), CREW = V(HX, DECK_Y, 3.6)
  const GIVE = V(HX, 2.0, (EDGE.z + CREW.z) / 2)                   // the bag's centre when both hold it
  const SET_AHEAD = 0.68                                           // how far ahead of his feet the crew sets it down
  const SET = V(CREW.x - SET_AHEAD, DECK_Y + SINK, CREW.z)
  for (const [i, [x, z]] of [[0.9, 2.95], [0.35, 3.3]].entries()) ams.add(body(at(bag(), x, DECK_Y + SINK, z), `deck-bag-${i + 1}`, "bag"))
  // the courier's way: a straight line from the box to the quay edge, a turn on the spot at each end
  const WAY = EDGE.clone().sub(AT_BOX), WAY_LEN = WAY.length(), STEPS = 4
  const A_BOX = -Math.PI / 2, A_WAY = Math.atan2(-WAY.z, WAY.x), A_EDGE = Math.PI / 2   // facing the box, the way, the canal
  const T = {
    lift: [0.35, 1.15], turnA: [1.9, 2.45], walk: [2.45, 4.5], lower: [2.45, 3.2], turnB: [4.5, 5.0], give: [5.0, 5.6],
    let: [6.1, 6.6], draw: [6.1, 6.6], turn: [6.6, 7.1], bow: [7.1, 7.7], rise: [7.9, 8.45],
  }
  const IN_BOX = [BIKE.z - AT_BOX.z - GRIP, BOX_FLOOR + SINK + BAG_C]   // the hands on the bag where it lies in the box
  const GIVE_C = [EDGE.z - GIVE.z - GRIP, GIVE.y - QUAY_Y], GIVE_W = [GIVE.z - CREW.z - GRIP, GIVE.y - DECK_Y]
  const LUNGE = 0.25, BOW = 1.05, LEG = 0.82, LET_GO = 0.07, DROP = 0.12   // the crew lets go a hand's breadth above the deck
  const held = (p) => { p.group.updateWorldMatrix(true, true); const a = p.group.rotation.y; return handsAt(p).add(V(Math.cos(a) * GRIP, -BAG_C, -Math.sin(a) * GRIP)) }

  // ---------------------------------------------------------------- São Paulo: a lane, a tricycle, a lutocar
  const lane = new THREE.Group(); lane.position.copy(SP); scene.add(lane)
  lane.add(boxAt(-12, 12, -0.6, 0, -3.5, 3.5, [C.earthCut, C.earthCut, M.road, M.earth, tiled(C.earthCut, 24, 0.6), M.earth]))
  lane.add(boxAt(-12, 12, 0, 3.4, -3.5, -1.9, M.mid))     // the high wall, far side
  for (const x of [-7, -3.5, 0.5, 4, 7.5]) { lane.add(boxAt(x - 0.5, x + 0.5, 0.0, 2.1, -1.9, -1.86, M.dark)); lane.add(boxAt(x + 1.3, x + 2.1, 1.3, 2.3, -1.9, -1.86, M.glass)) }
  // the near wall is cut away to its footing, so the lane and whoever works in it are seen whole
  lane.add(boxAt(-12, 12, 0, 0.14, 1.9, 3.5, [C.concreteCut, C.concreteCut, M.concrete, M.concrete, tiled(C.concreteCut, 24, 0.14), M.light]))
  // the electric tricycle: three wheels, a small cab, an open box part-filled (280 kg, no published dimensions)
  const TRI = V(-1.2, 0, -0.3), RIM = 0.95, LOAD = 0.78
  const tri = body(new THREE.Group(), "tricycle", "vehicle"); tri.position.copy(TRI); lane.add(tri)
  tri.add(shade(at(rbox(0.9, 0.9, 0.95, M.light, 0.1), -0.95, 0.85, 0)))
  tri.add(at(rbox(0.5, 0.4, 0.9, M.glass, 0.06), -1.25, 1.05, 0))
  tri.add(boxAt(-1.4, 1.38, 0.3, 0.42, -0.4, 0.4, M.dark))
  tub(tri, -0.3, 1.4, 0.42, RIM, 0.575, 0.6, M.mid)
  tri.add(shade(boxAt(-0.25, 1.35, 0.6, LOAD, -0.525, 0.525, M.steel)))
  for (const [x, z] of [[-1.15, 0], [1.0, -0.5], [1.0, 0.5]]) { const w = cyl(0.3, 0.3, 0.1, M.dark, 20); w.rotation.x = Math.PI / 2; tri.add(shade(at(w, x, 0.3, z))) }
  const XR = TRI.x + 1.4                                           // the rear wall of the box, where the lutocar tips
  const lut = bin2({ body: M.accent, lid: M.accentLight }); lane.add(lut.group); lut.group.matrixAutoUpdate = false
  body(lut.group, "lutocar", "container")
  const walker = person(); lane.add(body(walker.group, "pusher", "person"))
  // the lutocar: rolled tilted back on its two wheels, stood up with its lip on the rim, tipped about the rim
  const AXLE = [0.2, 0.11], LIP = [-0.27, 0.96], PARK = XR - LIP[0], RUN = 1.85, ROLL_END = CUT + 2.02, TILT = 0.3, TIP = 1.95
  const STAND = [CUT + 2.92, CUT + 3.32], TIP_UP = [CUT + 3.52, CUT + 4.92], TIP_DOWN = [CUT + 6.22, CUT + 7.42]
  // where the hands hold it, in the lutocar's own frame: the handle, then down its back to the base as it goes over
  const HOLD = [[0.34, 0.95], [0.34, 0.05], [0.1, -0.03]]
  // the lutocar's place at t: rolled tilted back on its two wheels, stood up, then turned about its lip on the rim
  const tipAt = (t) => TIP * (seg(t, ...TIP_UP) - seg(t, ...TIP_DOWN))
  const runAt = (t) => { const r = clamp((t - CUT) / (ROLL_END - CUT)); return r < 0.6 ? 1.25 * r : 1.25 * r - 1.25 * (r - 0.6) * (r - 0.6) / 0.8 }
  const R4 = new THREE.Matrix4(), T4 = new THREE.Matrix4()
  const place = (t, m) => {
    if (t < STAND[1]) return m.makeTranslation(PARK + RUN * (1 - runAt(t)) + AXLE[0], AXLE[1], TRI.z).multiply(R4.makeRotationZ(-TILT * (1 - seg(t, ...STAND)))).multiply(T4.makeTranslation(-AXLE[0], -AXLE[1], 0))
    return m.makeTranslation(XR, LIP[1], TRI.z).multiply(R4.makeRotationZ(tipAt(t))).multiply(T4.makeTranslation(-LIP[0], -LIP[1], 0))
  }
  // the waste: ten pieces that ride inside the lutocar, slide out of its mouth once it is over the box, and fall
  // to the load. One body: the pieces of a heap lie against each other.
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const SLIDE = 0.3, FALL = 0.45, MOUTH = 1.14
  const waste = body(new THREE.Group(), "waste", "bag"); lane.add(waste)
  const OVER = place(TIP_UP[1], new THREE.Matrix4()).clone()
  const bits = Array.from({ length: 10 }, (_, i) => {
    const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.03, 0), [M.white, M.light, M.mid][i % 3])); waste.add(m)
    const z = (rnd() - 0.5) * 0.32, x = (rnd() - 0.5) * 0.2
    const inside = V(x, 0.3 + 0.5 * rnd(), z), mouth = V(0.8 * x, MOUTH, z)
    return { m, inside, mouth, out: TIP_UP[1] + 0.045 * i, from: mouth.clone().applyMatrix4(OVER), end: V(XR - 0.3 - 0.11 * ((i * 3) % 5) - 0.04 * rnd(), LOAD + 0.08, TRI.z - 0.32 + 0.32 * (i % 3) + 0.06 * rnd()), spin: 2 + rnd() * 3 }
  })
  const FIRST_OUT = bits[0].out, LAST_DOWN = bits.at(-1).out + FALL

  // One held view of the quay from over the water, the bike in the foreground; one of the lane.
  const QUAY = camAt(V(1.2, 1.9, 5.0), 19.5, 278, 21, 18)
  const LANE = camAt(V(SP.x + 0.6, 1.1, -0.3), 24.5, 38, 18, 18)
  const camera = (t) => { const c = t >= CUT ? LANE : QUAY; return { pos: c.pos.clone(), target: c.target.clone(), fov: c.fov } }

  const M4 = new THREE.Matrix4(), P = new THREE.Vector3()
  function update(t) {
    const inLane = t >= CUT
    ams.visible = !inLane; lane.visible = inLane

    // ---- Amsterdam
    // the courier lifts a bag out of the bike's box, turns, walks it to the edge, turns to the barge and holds it out
    {
      const up = seg(t, ...T.lift), a = seg(t, ...T.turnA), b = seg(t, ...T.turnB), low = seg(t, ...T.lower), g = seg(t, ...T.give), l = seg(t, ...T.let)
      const u = clamp((t - T.walk[0]) / (T.walk[1] - T.walk[0])), s = u * u * (3 - 2 * u)
      courier.group.position.copy(AT_BOX).addScaledVector(WAY, s)
      courier.group.rotation.y = lerp(lerp(A_BOX, A_WAY, a), A_EDGE, b)
      standPose(courier); walkPose(courier, STEPS * Math.PI * s, 1)
      let fx = lerp(IN_BOX[0], HIGH[0], a), fy = lerp(IN_BOX[1], HIGH[1], up)
      fx = lerp(fx, CARRY[0], low); fy = lerp(fy, CARRY[1], low)
      fx = lerp(lerp(fx, GIVE_C[0], g), REST[0], l); fy = lerp(lerp(fy, GIVE_C[1], g), REST[1], l)
      reach(courier, fx, fy, lerp(lerp(lerp(0.25, 0.08, up), 0.22, g), 0, l))
    }
    // the crew takes it, draws it in, turns, bows to set it on the deck, and stands up again
    {
      const g = seg(t, ...T.give), draw = seg(t, ...T.draw), turn = seg(t, ...T.turn), low = seg(t, ...T.bow), rise = seg(t, ...T.rise)
      const down = low * (1 - rise), splay = LUNGE * down, drop = LEG * (1 - Math.cos(splay))
      crew.group.position.set(CREW.x, DECK_Y - drop, CREW.z); crew.group.rotation.y = -Math.PI / 2 * (1 + turn)
      standPose(crew); crew.legs[0].rotation.z = splay; crew.legs[1].rotation.z = -splay
      let fx = lerp(REST[0], GIVE_W[0], g), fy = lerp(REST[1], GIVE_W[1], g)
      fx = lerp(fx, CARRY[0], draw); fy = lerp(fy, CARRY[1], draw)
      fx = lerp(fx, SET_AHEAD - GRIP, low); fy = lerp(fy, SINK + BAG_C + LET_GO, low) + drop
      fx = lerp(fx, REST[0], rise); fy = lerp(fy, REST[1], rise)
      reach(crew, fx, fy, lerp(0.1 * g, BOW, low) * (1 - rise))
    }
    if (t < T.give[1]) moving.position.copy(held(courier))
    else if (t < T.bow[1]) moving.position.copy(held(crew))
    else { const f = clamp((t - T.bow[1]) / DROP); moving.position.set(SET.x, SET.y + LET_GO * (1 - f * f), SET.z) }

    // ---- São Paulo
    // rolled in at a steady pace, slowing over the last stretch
    const run = runAt(t), ox = PARK + RUN * (1 - run)
    const tilt = TILT * (1 - seg(t, ...STAND)), tip = tipAt(t), over = tip / TIP
    place(t, M4)
    lut.group.matrix.copy(M4); lut.group.matrixWorldNeedsUpdate = true
    lut.lid.rotation.z = -1.1 * clamp((tip - 0.9) / 0.8)
    // the pusher walks behind the handle, then stands and lifts, giving the base room as it swings past
    walker.group.position.set(ox + 1.0 + 0.12 * Math.sin(Math.PI * over), 0, TRI.z); face(walker.group, -1, 0)
    standPose(walker); walkPose(walker, Math.PI / 2 + 2.5 * Math.PI * run, 1)
    const k = [(1 - over) * (1 - over), 2 * over * (1 - over), over * over]
    const hold = V(k[0] * HOLD[0][0] + k[1] * HOLD[1][0] + k[2] * HOLD[2][0], k[0] * HOLD[0][1] + k[1] * HOLD[1][1] + k[2] * HOLD[2][1], 0).applyMatrix4(M4)
    reach(walker, walker.group.position.x - hold.x, hold.y, lerp(lerp(0.3, 0.1, tilt / TILT), 0.15, over))
    for (const b of bits) {
      const slide = clamp((t - (b.out - SLIDE)) / SLIDE), f = clamp((t - b.out) / FALL)
      if (t < b.out) b.m.position.copy(P.copy(b.inside).lerp(b.mouth, slide * slide).applyMatrix4(M4))
      else b.m.position.set(lerp(b.from.x, b.end.x, f), lerp(b.from.y, b.end.y, f * f), lerp(b.from.z, b.end.z, f))
      b.m.rotation.set(f * b.spin, f * 3, 0)
    }

    const cam = camera(t)
    cam.anchors = {
      bike: V(BIKE.x + 0.35, QUAY_Y + 0.8, BIKE.z + BOX_Z),      // the street side of the box
      barge: V(-1.5, DECK_Y, 3.9),                                // the open working deck, towards the bow
      handover: V(GIVE.x, GIVE.y + 0.3, GIVE.z),                  // the bag, between the two pairs of hands
      lutocar: V(0, 0.6, 0.29).applyMatrix4(M4).add(SP),         // the near side of its body
      tricycle: V(SP.x + TRI.x + 0.55, 0.7, TRI.z + 0.575),      // the near side of its box
    }
    return cam
  }
  // What the continuity check may take as given (lib/dossiers/illustrations/bodies.ts).
  const check = {
    cuts: [CUT],
    contacts: [
      { of: ["barge", "scenery"], inside: true },                                  // the hull floats in the canal's water
      { of: ["bike-bag", "bike"], inside: true },                                  // the bag still to go lies in the bike's box
      { of: ["bag", "bike"], to: T.lift[1], inside: true },                        // and so does this one, until it is lifted clear
      { of: ["courier", "bag"], to: T.let[0] },                                    // two hands on its sides until the courier lets go
      { of: ["crew", "bag"], from: T.give[1], to: T.bow[1] },                      // from the hand-over until it is let go over the deck
      { of: ["pusher", "lutocar"], from: CUT },                                    // his hands stay on it: the handle, then its back
      { of: ["lutocar", "tricycle"], from: STAND[1] },                             // its lip on the rim of the box
      { of: ["waste", "lutocar"], from: CUT, to: LAST_DOWN, inside: true },        // the waste rides in the lutocar until the last piece has left its mouth
      { of: ["waste", "tricycle"], from: FIRST_OUT, inside: true },                // and lies in the tricycle's load once fallen
    ],
    free: [["waste", FIRST_OUT, LAST_DOWN]],                                       // the pieces fall from the mouth to the load
    subjects: [["bag"], ["bag"], ["lutocar"], ["lutocar"]],
    people: [["courier"], ["courier", "crew"], ["pusher"], ["pusher"]],
    anchors: { bike: "bike", barge: "barge", handover: "bag", lutocar: "lutocar", tricycle: "tricycle" },
  }
  return { update, check }
}
