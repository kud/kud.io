// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/trade-street: an inner-London street at dawn, the problem case (commercial collection). One
// firm, one lorry, idling the whole time. The commercial containers are kept indoors and are out at the kerb only
// if the business remembered: one is out (the collector wheels it to the lifter, tips it, puts it back); the next
// is not, so he knocks and waits while the lorry idles; he wheels it out by hand, round stacked café tables, a
// bollard and a step, to the lifter; then wheels it back in, climbs into the cab and sits checking where to go next,
// engine still running, and the lorry leaves. The dawn is implied by closed shutters and an empty street, never by
// the light. The stop's duration is not published: its band on the carriageway is hatched, "observed, not published".
// The setting is "an inner-London street": never anyone's home or street.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, face, handsAt, bin4, shade, at, CAB } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 16
export const stills = [3.0, 5.6, 7.7, 13.6]
export { steps, captions, callouts, meta } from "./meta.ts"

const SPOT1 = V(7.6, 0.15, 1.85), DOOR = V(9.8, 0.15, 4.5)
const L = 5.95 + 0.22          // the lifter's pivot x (END + 0.22)
const E = V(L + 0.5, 0, 0)     // where a 1100 L bin sits when its lip is on the comb
const H0 = 0.22                // the comb sits higher for the larger container

export function build(studio) {
  const { scene } = studio
  const C = roadPlinth(scene, -10, 22, { paveDepth: 3.2 })
  const sch = cutMaterials()

  // ---- the street: shop fronts behind the pavement, shutters down, one door
  scene.add(boxAt(6.4, 16.5, 0, 3.4, 4.9, 7.4, M.mid))
  scene.add(boxAt(6.4, 16.5, 3.4, 3.55, 4.8, 7.5, M.light))
  for (const [x0, x1] of [[6.7, 9.0], [10.4, 12.7], [13.0, 16.2]]) {
    scene.add(boxAt(x0, x1, 0.25, 2.8, 4.86, 4.9, M.dark))
    for (let y = 0.4; y < 2.8; y += 0.22) scene.add(boxAt(x0, x1, y, y + 0.03, 4.84, 4.87, M.steel))
  }
  scene.add(boxAt(9.0, 10.4, 0.0, 2.3, 4.86, 5.6, M.void))             // the doorway, its interior
  const door = boxAt(0, 1.2, 0.0, 2.2, 4.84, 4.9, M.white); door.position.x = 0; scene.add(door)
  door.geometry.translate(9.0 + 0.6, 0, 0); door.position.set(0, 1.1, 4.87); door.geometry.translate(0, -1.1, 0)
  scene.add(boxAt(8.9, 10.5, 0.0, 0.15, 4.1, 4.9, M.light))            // the step at the door
  // before anything opens: the café tables are stacked and chained by the shutters, there is no A-board out; a bollard
  // and a step stand between the doors and the kerb, with one stack in the way of the wheeled container
  for (const [x, z, n] of [[9.5, 3.35, 4], [12.2, 4.5, 5]]) {
    for (let i = 0; i < n; i++) scene.add(at(cyl(0.45, 0.45, 0.05, M.light, 28), x, 0.9 + i * 0.07, z)) // tops, stacked
    scene.add(at(cyl(0.05, 0.05, 0.82, M.dark, 10), x, 0.45, z))                                          // the pedestals, stacked
    scene.add(at(cyl(0.22, 0.22, 0.03, M.dark, 20), x, 0.03, z))
    scene.add(at(cyl(0.2, 0.2, 0.05, M.steel, 20), x, 0.62, z))                                            // the chain round them
  }
  scene.add(at(cyl(0.09, 0.09, 0.95, M.dark, 14), 8.55, 0.62, 2.3))

  // ---- the lorry: one firm, idling the whole time
  const truck = new THREE.Group(); scene.add(truck)
  const rl = rearLoader(truck, { comb: M.dark })
  const lifter = rl.lifter
  const EXH = V(CAB.x1 + 0.3, 3.0, -1.05)
  truck.add(at(cyl(0.07, 0.07, 1.9, M.dark, 12), CAB.x1 + 0.3, 2.0, -1.05))
  const seated = new THREE.Group()
  seated.add(at(rbox(0.3, 0.5, 0.3, M.accent, 0.1, 3), 0, 0, 0)); seated.add(at(shade(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), M.accent)), 0, 0.42, 0)); seated.add(at(rbox(0.28, 0.16, 0.24, M.accent, 0.06), -0.16, -0.18, 0))
  seated.position.set(CAB.x0 + 1.5, 2.0, -1.27); truck.add(seated)
  // the hatched dwell band: where the lorry stands, for a time nobody has published
  const dwell = shade(boxAt(-4.7, 6.9, 0.004, 0.012, -2.1, 2.1, sch.schematic)); scene.add(dwell)
  // exhaust puffs, a pure function of time
  const puffs = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), M.light.clone()); m.material.transparent = true; scene.add(m); return { m, i } })

  // ---- the collector and the containers (accent: the container he is moving)
  const p = person({ mat: M.accent })
  scene.add(p.group)
  const bins = [bin4({ body: M.accent, lid: M.accentLight }), bin4({ body: M.accent, lid: M.accentLight })]
  for (const b of bins) { b.group.matrixAutoUpdate = false; scene.add(b.group) }
  // routes: out of the door round the furniture and down the kerb to the lifter
  const route2 = new THREE.CatmullRomCurve3([V(9.8, 0, 4.6), V(9.8, 0, 3.95), V(10.5, 0, 3.2), V(10.3, 0, 2.3), V(9.4, 0, 1.9), V(8.4, 0, 1.55), V(7.6, 0, 0.6), V(7.2, 0, 0), E.clone()], false, "centripetal")
  const route1 = new THREE.CatmullRomCurve3([SPOT1.clone().setY(0), V(7.3, 0, 1.0), V(7.0, 0, 0.3), E.clone()], false, "centripetal")
  const gY = (z) => (z > 1.7 ? 0.15 : 0)
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion()

  const camera = cameraOf([
    [0, camAt(V(8.4, 1.5, 1.8), 30, 135, 20, 22)], [3.8, camAt(V(8.4, 1.5, 1.8), 30, 135, 20, 22)],
    [4.4, camAt(V(9.6, 1.4, 3.3), 15, 138, 15, 22)], [6.6, camAt(V(9.6, 1.4, 3.3), 15, 138, 15, 22)],
    [7.4, camAt(V(8.6, 1.5, 2.3), 24, 135, 22, 22)], [8.2, camAt(V(7.0, 1.7, 0.4), 15, 142, 15, 22)],
    [9.8, camAt(V(7.0, 1.7, 0.4), 15, 142, 15, 22)], [11.2, camAt(V(8.4, 1.5, 1.8), 30, 135, 20, 22)], [11.9, camAt(V(8.4, 1.5, 1.8), 30, 135, 20, 22)],
    [12.0, camAt(V(-3.0, 1.9, -1.2), 14, 118, 10, 22)], [14.4, camAt(V(-3.0, 1.9, -1.2), 14, 118, 10, 22)],
    [14.9, camAt(V(-3.2, 1.9, -1.0), 22, 125, 12, 22)], [16, camAt(V(-7.0, 1.9, -1.0), 22, 125, 12, 22)],
  ])
  // a step the camera cuts rather than eases: the walk to the cab happens out of shot
  const cameraCut = (t) => (t < 11.95 ? camera(t) : t < 12.0 ? camera(11.9) : camera(t))

  const cycle = (t, t0) => {
    const u = (a, b) => seg(t, t0 + a, t0 + b)
    return { h: H0 + 1.5 * (u(0, 0.5) - u(1.0, 1.4)), a: 2.4 * (u(0.3, 0.9) - u(1.0, 1.35)), on: t >= t0 - 0.05 && t < t0 + 1.4 }
  }
  const C1 = 2.2, C2 = 8.6

  function update(t) {
    truck.position.x = t < 1.0 ? lerp(9, 0, seg(t, 0, 1.0)) : t < 14.6 ? 0 : lerp(0, -22, seg(t, 14.6, 16))
    const c1 = cycle(t, C1), c2 = cycle(t, C2)
    const ci = c1.on ? c1 : c2.on ? c2 : { h: H0, a: 0, on: false }
    lifter.setPose(ci.h, ci.a); lifter.rise.updateMatrixWorld(true)

    // each container: on the route, or hung on the comb
    const place = (bin, route, u, hung) => {
      if (hung) { Mx.copy(lifter.tilt.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(bin.depth / 2, -(1.05 + H0), 0)); bin.lid.rotation.z = -2.0 * clamp((ci.a - 0.9) / 0.8) }
      else {
        const pos = route.getPointAt(clamp(u)), tg = route.getTangentAt(clamp(u)); pos.y = gY(pos.z)
        Q.setFromEuler(new THREE.Euler(0, Math.atan2(tg.z, -tg.x), 0)); Mx.compose(pos, Q, V(1, 1, 1)); bin.lid.rotation.z = 0
      }
      bin.group.matrix.copy(Mx); bin.group.matrixWorldNeedsUpdate = true
    }
    // container 1: out at the kerb, to the lifter and back
    const u1 = t < 1.2 ? 0 : t < 2.2 ? seg(t, 1.2, 2.2) : t < 3.4 ? 1 : 1 - seg(t, 3.4, 4.2)
    place(bins[0], route1, u1, c1.on && t >= C1 + 0.1 && t < C1 + 1.3)
    const M1 = Mx.clone()
    // container 2: inside until the door opens, out round the furniture, tipped, and back in
    const u2 = t < 6.4 ? 0 : t < 8.6 ? seg(t, 6.4, 8.6) : t < 9.8 ? 1 : 1 - seg(t, 9.8, 11.8)
    place(bins[1], route2, u2, c2.on && t >= C2 + 0.1 && t < C2 + 1.3)
    const M2 = Mx.clone()
    bins[1].group.visible = t >= 5.9 && t < 12.0
    bins[0].group.visible = true

    // the door opens when somebody answers
    door.position.x = 1.0 * seg(t, 5.9, 6.4) - 1.0 * seg(t, 11.0, 11.8)

    // the collector
    standPose(p)
    const pose = { pos: null, dir: null, walk: 0, holding: false, handle: null }
    const behind = (route, u, sgn, back, M_) => { const g = route.getPointAt(clamp(u)), tg = route.getTangentAt(clamp(u)).multiplyScalar(sgn); return { pos: V(g.x - tg.x * back, 0, g.z - tg.z * back), dir: tg, M: M_ } }
    let who = null
    if (t < 1.0) { who = { pos: V(7.2, 0, 1.2), dir: V(-0.5, 0, 0.5), walk: 0 } }
    else if (t < 1.2) { who = { pos: V(7.2, 0, 1.2).lerp(SPOT1.clone().add(V(0.9, -0.15, -0.3)), seg(t, 1.0, 1.2)), dir: V(-1, 0, 0.2), walk: 1 } }
    else if (t < 3.4 + 0.0) { who = { ...behind(route1, u1, 1, 1.25), walk: t < 2.2 ? 1 : 0, holding: true } }
    else if (t < 4.2) { who = { ...behind(route1, u1, -1, 1.25), walk: 1, holding: true } }
    else if (t < 5.3) { const a = SPOT1.clone().add(V(0.9, -0.15, -0.3)), b = V(9.8, 0, 4.0); who = { pos: a.clone().lerp(b, seg(t, 4.2, 5.3)), dir: b.clone().sub(a), walk: 1 } }
    else if (t < 6.4) { who = { pos: V(9.8, 0, 4.0), dir: V(0, 0, 1), walk: 0, knock: t < 5.9 } }
    else if (t < 9.8) { who = { ...behind(route2, u2, 1, 1.25), walk: t < 8.6 ? 1 : 0, holding: true } }
    else if (t < 11.8) { who = { ...behind(route2, u2, -1, 1.25), walk: 1, holding: true } }
    else if (t < 12.0) { who = { pos: V(0.5, 0, -1.6), dir: V(-1, 0, 0), walk: 1 } }
    else if (t < 12.9) { who = { pos: V(0.5, 0, -1.6).lerp(V(-2.3, 0, -1.6), seg(t, 12.0, 12.9)), dir: V(-1, 0, 0), walk: 1 } }
    else if (t < 13.5) { const u = seg(t, 12.9, 13.5); who = { pos: V(-2.4, 0.9 * u, -1.55), dir: V(0, 0, 1), walk: 0 } }
    else who = { pos: V(-2.4, 0, -1.6), dir: V(0, 0, 1), walk: 0, hidden: true }
    const walkY = who.pos.clone(); walkY.y = who.pos.y || gY(who.pos.z)
    if (who.pos.x < 5 && who.pos.x > -3 && who.pos.z < -1) walkY.y = who.pos.y
    p.group.position.copy(walkY); face(p.group, who.dir.x, who.dir.z)
    if (who.walk) walkPose(p, t * 6.2, who.walk)
    if (who.knock) { const k = Math.sin((t - 4.9) * 14) * 0.5; p.arms[1].up.rotation.z = 1.5 + k; p.arms[1].low.rotation.z = 0.3 }
    if (who.holding) { p.torso.rotation.z = -0.12; p.arms.forEach((r) => { r.up.rotation.z = 1.0; r.low.rotation.z = 0.35 }) }
    p.group.visible = !who.hidden && t < 13.5
    seated.visible = t >= 13.5
    p.group.updateMatrixWorld(true)
    if (who.holding) {
      const Mb = (t < 4.2 || (t >= 9.8 && false)) ? M1 : (t >= 6.4 ? M2 : M1)
      const handle = V(0.52, 1.0, 0).applyMatrix4(t < 4.2 ? M1 : M2); const d = handle.sub(handsAt(p)); p.group.position.x += d.x; p.group.position.z += d.z; void Mb
    }

    // exhaust: puffs rise and fade, for as long as the lorry is there
    const ex = V(truck.position.x + EXH.x, EXH.y, EXH.z)
    for (const f of puffs) {
      const age = (t - f.i * 0.55) % 3.85, ok = t >= 0.9 && t < 15.0 && age >= 0
      const life = clamp(age / 2.2)
      f.m.visible = ok && age < 2.2
      f.m.position.set(ex.x + 0.5 * life, ex.y + 0.9 * life + 0.15, ex.z - 0.1 * life); f.m.scale.setScalar(0.5 + 2.4 * life); f.m.material.opacity = 0.55 * (1 - life)
    }

    const cam = cameraCut(t)
    cam.anchors = {
      engine: ex.clone().add(V(0, 0.3, 0)),
      lorry: V(6.3, 2.2, 0.6),                // the lorry's tailgate: in frame in steps 1 and 3, where the cab is not
      dwell: V(6.2, 0.02, 1.4),               // the hatched stop band, at its near end
      door: V(9.7, 1.6, 4.5),
      obstacle: V(8.55, 0.95, 2.3),           // the bollard, which the container passes
      cab: V(-2.4, 2.1, -1.4),
    }
    return cam
  }
  return { update }
}
