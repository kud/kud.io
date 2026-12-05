// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/small-vehicles-water: two short panels played in sequence. Amsterdam: a courier carries bags
// from a cargo bike along the quay and hands them to the crew of a waste barge moored on the Singel (AMS-19).
// São Paulo: a lutocar of 240 litres is pushed along a narrow lane and tipped into an electric tricycle that
// carries 280 kg (SAO-22, SAO-25). No dimension of the bike, the barge, the tricycle or the lutocar is published,
// so each is a generic shape drawn with the schematic hatch where it is the thing being described.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { person, walkPose, standPose, face, handsAt, bin2, sack, shade, at } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 16
export const stills = [3.4, 6.6, 10.6, 14.2]
export { steps, captions, callouts, meta } from "./meta.ts"

const AMS = V(0, 0, 0), SP = V(60, 0, 0)
const QUAY_Y = 1.1, DECK_Y = 0.75

export function build(studio) {
  const { scene } = studio
  const C = cutMaterials()
  const sch = C.schematic
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.402; shadow.receiveShadow = true; scene.add(shadow)

  // ---------------------------------------------------------------- Amsterdam: the quay, the canal, the barge
  const tiled = (m, w, h) => { const c = m.clone(); c.map = m.map.clone(); c.map.repeat.set(w / 3, h / 3); c.map.needsUpdate = true; return c }
  scene.add(boxAt(-12, 12, -1.4, 0, 0.2, 4.4, [tiled(C.earthCut, 4.2, 1.4), tiled(C.earthCut, 4.2, 1.4), M.water, M.earth, tiled(C.earthCut, 24, 1.4), M.earth]))
  scene.add(boxAt(-12, 12, -1.4, QUAY_Y, 4.4, 8.5, [tiled(C.concreteCut, 4.1, 2.5), tiled(C.concreteCut, 4.1, 2.5), M.pave, M.concrete, tiled(C.concreteCut, 24, 2.5), M.concrete]))
  scene.add(boxAt(-12, 12, 0.95, 1.12, 4.38, 4.62, M.light))    // quay coping
  scene.add(boxAt(-12, 12, 0.0, 0.95, 4.38, 4.41, M.concrete))   // quay wall face above the water
  scene.add(boxAt(-12, 12, 0.0, 0.012, 4.3, 4.38, M.dark))       // tide line at the foot of the wall
  const barge = new THREE.Group(); barge.position.z = 2.32; scene.add(barge)
  {
    const L = 17, B = 4.2, FB = 0.75, DR = 0.9, t = barge
    const plan = new THREE.Shape()
    plan.moveTo(-L / 2 + 1.6, -B / 2); plan.lineTo(L / 2 - 0.5, -B / 2)
    plan.quadraticCurveTo(L / 2, -B / 2, L / 2, -B / 2 + 0.5); plan.lineTo(L / 2, B / 2 - 0.5); plan.quadraticCurveTo(L / 2, B / 2, L / 2 - 0.5, B / 2)
    plan.lineTo(-L / 2 + 1.6, B / 2); plan.quadraticCurveTo(-L / 2, B / 2, -L / 2, 0); plan.quadraticCurveTo(-L / 2, -B / 2, -L / 2 + 1.6, -B / 2)
    const hull = (y0, y1) => { const g = new THREE.ExtrudeGeometry(plan, { depth: y1 - y0, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 24 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g }
    t.add(shade(new THREE.Mesh(hull(-DR + 0.02, -0.02), M.dark)))
    t.add(shade(new THREE.Mesh(hull(0.0, FB - 0.12), M.mid)))
    t.add(shade(new THREE.Mesh(hull(FB - 0.12, FB), M.light)))
    for (const s of [-1, 1]) t.add(boxAt(-L / 2 + 1.2, L / 2 - 0.3, FB - 0.34, FB - 0.2, s * (B / 2 + 0.02) - 0.06, s * (B / 2 + 0.02) + 0.06, M.dark))
    // the hold under seven cambered hatch covers: the covers are the schematic (no dimension is published)
    const H0 = -5.8, H1 = 4.0, hz = B / 2 - 0.45
    t.add(shade(boxAt(H0, H1, FB, FB + 0.45, -hz, hz, M.light)))
    const n = 7, hw = (H1 - H0) / n, hatchMat = sch.clone(); hatchMat.side = THREE.DoubleSide
    for (let i = 0; i < n; i++) {
      const cx = H0 + hw * (i + 0.5)
      const hatch = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, hw - 0.06, 48, 1, true, Math.PI / 2 - Math.asin(hz / 6), 2 * Math.asin(hz / 6)), hatchMat)
      hatch.rotation.z = Math.PI / 2; hatch.position.set(cx, FB + 0.45 - Math.sqrt(36 - hz * hz), 0); t.add(shade(hatch))
      t.add(at(rbox(0.06, 0.06, 2 * hz + 0.04, M.dark, 0.02), H0 + hw * i, FB + 0.5, 0))
    }
    t.add(shade(at(rbox(1.0, 0.18, 2.2, M.steel, 0.08), -6.8, FB + 0.09, 0)))
    for (const x of [-7.6, 7.6]) for (const s of [-1, 1]) t.add(at(cyl(0.1, 0.12, 0.3, M.dark, 16), x, FB + 0.15, s * 1.5))
    const WX0 = 4.7, WX1 = 7.4, WY = 2.75
    t.add(shade(at(rbox(WX1 - WX0, 0.9, 2.8, M.white, 0.1), (WX0 + WX1) / 2, FB + 0.45, 0)))
    t.add(shade(at(rbox(WX1 - WX0 - 0.2, WY - FB - 0.9, 2.6, M.white, 0.12), (WX0 + WX1) / 2, (FB + 0.9 + WY) / 2, 0)))
    t.add(shade(at(rbox(WX1 - WX0 + 0.3, 0.12, 3.0, M.light, 0.05), (WX0 + WX1) / 2, WY + 0.05, 0)))
    const gy = (FB + 0.9 + WY) / 2 + 0.1, gh = WY - FB - 1.25
    t.add(at(rbox(0.04, gh + 0.08, 2.3, M.dark, 0.04), WX0 + 0.08, gy, 0)); t.add(at(rbox(0.05, gh, 2.2, M.glass, 0.04), WX0 + 0.07, gy, 0))
    for (const s of [-1, 1]) for (const x of [WX0 + 0.75, WX0 + 1.75]) { t.add(at(rbox(0.86, gh + 0.08, 0.04, M.dark, 0.04), x, gy, s * 1.3)); t.add(at(rbox(0.78, gh, 0.05, M.glass, 0.04), x, gy, s * 1.305)) }
    t.add(at(rbox(0.3, 0.2, 0.05, M.dark, 0.02), WX1 - 0.4, FB + 0.5, 1.42))
    t.add(boxAt(-L / 2 - 0.02, L / 2 + 0.02, 0.0, 0.02, -B / 2 - 0.03, B / 2 + 0.03, M.dark))
  }
  // a generic cargo bike: a trike frame, three small wheels, a hatched cargo box
  const bike = new THREE.Group(); bike.position.set(-1.9, QUAY_Y, 6.2); scene.add(bike)
  bike.add(shade(at(rbox(1.3, 0.55, 0.95, sch, 0.06), 0.35, 0.78, 0)))
  bike.add(boxAt(-0.85, 1.0, 0.38, 0.46, -0.4, 0.4, M.dark))
  for (const [x, z] of [[1.0, -0.42], [1.0, 0.42], [-1.0, 0]]) { const w = cyl(0.28, 0.28, 0.06, M.dark, 20); w.rotation.x = Math.PI / 2; bike.add(shade(at(w, x, 0.28, z))) }
  bike.add(boxAt(-1.0, -0.9, 0.6, 1.2, -0.04, 0.04, M.dark)); bike.add(boxAt(-1.1, -0.8, 1.15, 1.2, -0.3, 0.3, M.dark))
  bike.rotation.y = 0

  // the courier, the crew, and two bags
  const courier = person(), crew = person()
  scene.add(courier.group, crew.group)
  const bags = [sack(), sack()]; bags.forEach((b) => { b.scale.setScalar(0.8); scene.add(b) })
  const BOX = [V(-1.55, QUAY_Y + 1.1, 6.05), V(-1.55, QUAY_Y + 1.1, 6.4)]
  const EDGE = V(1.15, QUAY_Y, 5.05), START = V(-0.6, QUAY_Y, 6.0), CREW = V(1.15, DECK_Y, 3.45), REST = [V(-0.4, DECK_Y + 0.2, 3.6), V(0.1, DECK_Y + 0.2, 3.6)]
  const carry = (p) => { p.torso.rotation.z = -0.05; p.arms.forEach((a, i) => { a.up.rotation.z = 1.05; a.low.rotation.z = 0.5 }) }

  // ---------------------------------------------------------------- São Paulo: a lane, a tricycle, a lutocar
  const lane = new THREE.Group(); lane.position.copy(SP); scene.add(lane)
  lane.add(boxAt(-12, 12, -0.6, 0, -3.5, 3.5, [C.earthCut, C.earthCut, M.road, M.earth, C.earthCut, M.earth]))
  lane.add(boxAt(-12, 12, 0, 3.4, -3.5, -1.9, M.mid))     // the high wall, far side
  for (const x of [-7, -3.5, 0.5, 4, 7.5]) { lane.add(boxAt(x - 0.5, x + 0.5, 0.0, 2.1, -1.9, -1.86, M.dark)); lane.add(boxAt(x + 1.3, x + 2.1, 1.3, 2.3, -1.9, -1.86, M.glass)) }
  lane.add(boxAt(-12, 12, 0, 0.9, 1.9, 3.5, M.light))       // the low wall, near side
  lane.add(boxAt(-12, 12, 0.9, 1.0, 1.85, 3.55, M.white))
  // the electric tricycle: three wheels, a small cab, a hatched open box (280 kg, no published dimensions)
  const tri = new THREE.Group(); tri.position.set(1.0, 0, -0.2); lane.add(tri)
  const TRI_BOX_RIM = V(1.0 + 0.6, 1.1, 0.55)
  tri.add(shade(at(rbox(0.9, 0.9, 0.95, M.white, 0.1), -0.95, 0.85, 0)))
  tri.add(at(rbox(0.5, 0.4, 0.9, M.glass, 0.06), -1.25, 1.05, 0))
  tri.add(boxAt(-1.4, 1.5, 0.3, 0.42, -0.4, 0.4, M.dark))
  const trBox = shade(at(rbox(1.7, 0.75, 1.15, sch, 0.06), 0.55, 0.78, 0)); tri.add(trBox)
  for (const [x, z] of [[-1.15, 0], [1.2, -0.5], [1.2, 0.5]]) { const w = cyl(0.3, 0.3, 0.1, M.dark, 20); w.rotation.x = Math.PI / 2; tri.add(shade(at(w, x, 0.3, z))) }
  const lut = bin2({ body: sch, lid: M.light }); lane.add(lut.group); lut.group.matrixAutoUpdate = false
  const walker = person(); lane.add(walker.group)

  // spilled waste: pieces that fall from the lutocar into the tricycle's box
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const bits = Array.from({ length: 10 }, (_, i) => { const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.05, 0), [M.white, M.light, M.mid][i % 3])); lane.add(m); return { m, d: rnd() * 0.5, dx: (rnd() - 0.5) * 0.8 } })

  const camera = cameraOf([
    [0, camAt(V(0.2, 2.3, 5.4), 22, 36, 18)], [3.3, camAt(V(0.2, 2.3, 5.4), 22, 36, 18)],
    [4.2, camAt(V(1.2, 1.9, 4.4), 12, 30, 14)], [7.9, camAt(V(1.2, 1.9, 4.4), 12, 30, 14)],
    [8.0, camAt(V(SP.x - 1.0, 1.6, 0), 15, 52, 14)], [11.8, camAt(V(SP.x - 1.0, 1.6, 0), 15, 52, 14)],
    [12.2, camAt(V(SP.x + 1.0, 1.7, 0.5), 12, 42, 18)], [16, camAt(V(SP.x + 1.0, 1.7, 0.5), 12, 42, 18)],
  ])

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion()
  function update(t) {
    // ---- Amsterdam
    const w = (a, b) => ramp(t, a, b)
    // courier: bike -> edge (0.8-3.6), stands (hand-over 4.2-6.2), then steps back
    const walk = t >= 0.8 && t < 3.6
    const cpos = t < 0.8 ? START : t < 3.6 ? START.clone().lerp(EDGE, seg(t, 0.8, 3.6)) : EDGE
    const cdir = EDGE.clone().sub(START).normalize()
    courier.group.position.copy(cpos); face(courier.group, cdir.x, cdir.z)
    standPose(courier); if (walk) walkPose(courier, t * 7, 1)
    if (t >= 0.5) carry(courier)
    crew.group.position.copy(CREW); face(crew.group, 0, 1)
    standPose(crew)
    const reach = seg(t, 4.0, 4.6) - seg(t, 6.4, 7.0)
    if (t >= 4.0) { crew.arms.forEach((a) => { a.up.rotation.z = 1.2 * reach + 0.0; a.low.rotation.z = 0.5 * reach }); crew.torso.rotation.z = -0.05 * reach }
    courier.group.updateMatrixWorld(true); crew.group.updateMatrixWorld(true)
    const hc = [0, 1].map((i) => { const v = new THREE.Vector3(); courier.arms[i].hand.getWorldPosition(v); return v.add(V(0, 0.2, 0)) })
    const hw = [0, 1].map((i) => { const v = new THREE.Vector3(); crew.arms[i].hand.getWorldPosition(v); return v.add(V(0, 0.2, 0)) })
    const handover = [[4.4, 5.0], [5.4, 6.0]], stow = [[5.0, 5.8], [6.0, 6.8]]
    bags.forEach((b, i) => {
      let p
      if (t < 0.9) p = BOX[i].clone().add(V(0, 0, 0))
      else if (t < handover[i][0]) p = hc[i]
      else if (t < handover[i][1]) p = hc[i].clone().lerp(hw[i], seg(t, ...handover[i]))
      else if (t < stow[i][0] + 0.0 && false) p = hw[i]
      else if (t < stow[i][1]) p = hw[i].clone().lerp(REST[i], seg(t, ...stow[i]))
      else p = REST[i]
      b.position.copy(p).sub(V(0, 0.32 * 0.8, 0)); b.visible = t < 8
    })
    bike.visible = t < 8; barge.visible = t < 8; courier.group.visible = t < 8; crew.group.visible = t < 8

    // ---- São Paulo
    const inLane = t >= 8
    lane.visible = inLane
    const LUT = [V(-5.0, 0, 2.7), V(0.55 + 0.0, 0, 1.55)]            // start, parked at the box
    const push = seg(t, 8.2, 11.4)
    const lpos = LUT[0].clone().lerp(LUT[1], push)
    const tip = 2.1 * (seg(t, 12.4, 13.6) - seg(t, 14.4, 15.6))
    if (t < 12.2) {
      // pushed along, then brought square to the box: front (-x local) towards -z
      Q.setFromEuler(new THREE.Euler(0, -Math.PI / 2 + (1 - seg(t, 8.2, 11.4)) * 0.0, 0))
      const yawHead = Math.atan2(-(LUT[1].z - LUT[0].z) * 0, 1)
      M4.compose(V(lpos.x, 0, lpos.z), Q, V(1, 1, 1))
    } else {
      // hooked on the rim of the box and tipped about it
      const P = V(TRI_BOX_RIM.x - 0.45, TRI_BOX_RIM.y, TRI_BOX_RIM.z)
      M4.makeTranslation(P.x, P.y, P.z)
        .multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2))
        .multiply(new THREE.Matrix4().makeRotationZ(tip))
        .multiply(new THREE.Matrix4().makeTranslation(lut.depth / 2, -1.05, 0))
    }
    lut.group.matrix.copy(M4); lut.group.matrixWorldNeedsUpdate = true
    lut.lid.rotation.z = -2.0 * clamp((tip - 0.9) / 0.9)
    // the walker pushes from behind (+z) and then holds the handle
    const wpos = V(lpos.x, 0, lpos.z + 0.95)
    if (t >= 12.2) { wpos.set(TRI_BOX_RIM.x - 0.45, 0, TRI_BOX_RIM.z + 1.15) }
    walker.group.position.copy(wpos); face(walker.group, 0, -1)
    standPose(walker); if (t >= 8.2 && t < 11.4) walkPose(walker, t * 6, 1)
    if (t >= 8.2) { walker.torso.rotation.z = -0.1; walker.arms.forEach((a) => { a.up.rotation.z = 1.0; a.low.rotation.z = 0.3 }) }
    const tf = 13.3
    for (const b of bits) {
      const s = t - (tf + b.d)
      if (s < 0 || s > 0.5) { b.m.visible = false; continue }
      const u = s / 0.5
      b.m.visible = true
      b.m.position.set(lerp(TRI_BOX_RIM.x - 0.4, TRI_BOX_RIM.x + b.dx * 0.5 + 0.1, u), lerp(1.8, 1.0, u * u), lerp(TRI_BOX_RIM.z + 0.3, 0.1, u)); b.m.rotation.set(u * 4, u * 3, 0)
    }

    const cam = camera(t)
    const barge0 = barge.position
    cam.anchors = {
      bike: V(-1.9, QUAY_Y + 1.2, 6.2),
      barge: V(0.2, 1.0, 3.2),                // the deck beside the hand-over: the barge's stern is out of frame
      handover: V(EDGE.x, 2.0, 4.4),
      lutocar: V(SP.x + lpos.x, 1.0, lpos.z).add(t >= 12.2 ? V(0, 0.4, 0) : V(0, 0, 0)),
      tricycle: V(SP.x + 1.4, 1.3, -0.2),
    }
    return cam
  }
  return { update }
}
