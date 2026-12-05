// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/bin-lifter-rear: the bin on the lifter, and who brings it. The loader wheels a two-wheel bin
// from the pavement to the tailgate; its lip locks on the comb (drawn schematic: comb pitch and chair are not
// published, the EN tables being paywalled); the lifter raises it and tips it over the hopper, the lid falling
// open by gravity, holds, and returns it; the loader wheels it back to its spot. The four-wheel trunnion
// variant exists and is not drawn (STD-05).
import { THREE, M, cutMaterials } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, face, handsAt, bin2, shade, at } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 9
export const stills = [1.7, 2.6, 5.4, 8.8]
export { steps, captions, callouts, meta } from "./meta.ts"

const T = { roll: [0, 2.4], rise: [3.2, 4.4], tip: [4.1, 5.3], hold: 6.1, down: [6.1, 7.0], back: [7.3, 9.0], aside: [2.6, 3.2], return: [6.7, 7.3] }
const groundY = (z) => (z > 1.7 ? 0.15 : 0)

export function build(studio) {
  const { scene } = studio
  const cut = roadPlinth(scene, -12, 16, { paveDepth: 4.5 })
  const sch = cutMaterials()
  const truck = new THREE.Group(); scene.add(truck)
  const rl = rearLoader(truck, { comb: sch.schematic })
  const lifter = rl.lifter
  const PIV = V(rl.END + 0.22, 1.05, 0)

  const bin = bin2({ body: M.accent, lid: M.accentLight }); scene.add(bin.group)
  bin.group.matrixAutoUpdate = false
  const p = person(); scene.add(p.group)

  // the way in: a curve from the pavement to the lifter, arriving square along -x
  const E = V(PIV.x + bin.depth / 2, 0, 0), S = V(10.6, 0, 3.1), C = V(8.7, 0, 0)
  const bez = (u) => { const a = 1 - u; return V(a * a * S.x + 2 * a * u * C.x + u * u * E.x, 0, a * a * S.z + 2 * a * u * C.z + u * u * E.z) }
  const tan = (u) => { const a = 1 - u; const d = V(2 * a * (C.x - S.x) + 2 * u * (E.x - C.x), 0, 2 * a * (C.z - S.z) + 2 * u * (E.z - C.z)); return d.normalize() } // towards the truck
  // u = 1 at the lifter, 0 at the spot
  const uIn = (t) => seg(t, ...T.roll)
  const uBack = (t) => 1 - seg(t, ...T.back)
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = V(0, 0, 0)

  const binOnGround = (u, out) => {
    const pos = bez(u), tg = tan(u); pos.y = groundY(pos.z)
    const yaw = Math.atan2(tg.z, -tg.x)
    Q.setFromEuler(new THREE.Euler(0, yaw, 0))
    out.compose(pos, Q, V(1, 1, 1))
    return { pos, tg }
  }
  const camera = cameraOf([
    [0, camAt(V(7.4, 1.4, 1.6), 27, 52, 22)], [1.9, camAt(V(7.4, 1.4, 1.6), 27, 52, 22)],
    [2.5, camAt(V(6.5, 1.2, 0.3), 12.5, 50, 16)], [3.0, camAt(V(6.5, 1.2, 0.3), 12.5, 50, 16)],
    [3.9, camAt(V(6.3, 2.6, 0), 17, 8, 14)], [6.6, camAt(V(6.3, 2.6, 0), 17, 8, 14)],
    [7.8, camAt(V(7.8, 1.4, 1.8), 27, 52, 22)], [9, camAt(V(7.8, 1.4, 1.8), 27, 52, 22)],
  ])

  // spilled waste: schematic pieces that fall from the bin's mouth into the hopper while it is tipped
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const bits = Array.from({ length: 14 }, (_, i) => { const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.05, 0), [M.white, M.light, M.mid][i % 3])); scene.add(m); return { m, d: rnd() * 0.5, dz: (rnd() - 0.5) * 0.5 } })

  function update(t) {
    // the lifter
    const h = 1.55 * (seg(t, ...T.rise) - seg(t, ...T.down))
    const a = 2.4 * (seg(t, ...T.tip) - seg(t, T.down[0] + 0.1, T.down[1]))
    lifter.setPose(h, a)
    lifter.rise.updateMatrixWorld(true)

    // the bin: on the ground along the curve, or hung on the comb
    let inFlight = null
    if (t < T.rise[0] - 0.01) inFlight = binOnGround(uIn(t), M4)
    else if (t > T.down[1] + 0.3) inFlight = binOnGround(uBack(t), M4)
    else {
      // hung on the comb: the lip at the pivot
      M4.copy(lifter.tilt.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(bin.depth / 2, -(PIV.y), 0))
    }
    bin.group.matrix.copy(M4); bin.group.matrixWorldNeedsUpdate = true
    bin.lid.rotation.z = -2.0 * clamp((a - 0.9) / 0.8)

    // the loader: behind the handle on the way in and out, aside while the lifter works
    const handleLocal = V(0.34, 0.95, 0)
    const handleW = handleLocal.clone().applyMatrix4(M4)
    let pos, yaw
    const behind = (u, sgn) => { const g = bez(u), tg = tan(u).multiplyScalar(sgn); return { pos: V(g.x - tg.x * 0.95, 0, g.z - tg.z * 0.95), dir: tg } }
    const aside = V(PIV.x + 1.5, 0, 1.55)
    let walking = 0
    // yaw and stride are eased in and out, so no frame turns the loader or changes his gait at once
    const turn = (from, to, u) => from.clone().lerp(to, u).normalize()
    if (t < T.aside[0]) { const b = behind(uIn(t), 1); pos = b.pos; yaw = b.dir; walking = uIn(t) < 1 ? 1 : 0 }
    else if (t < T.aside[1]) {
      const b = behind(1, 1), u = seg(t, ...T.aside), k = seg(t, T.aside[0], T.aside[0] + 0.3)
      pos = b.pos.clone().lerp(aside, u); yaw = turn(b.dir, aside.clone().sub(b.pos).normalize(), k); walking = 0.7 * k * (1 - seg(t, T.aside[1] - 0.25, T.aside[1]))
    } else if (t < T.return[0]) { pos = aside; yaw = V(-1, 0, -0.5).normalize() }
    else if (t < T.return[1]) {
      const b = behind(1, -1), u = seg(t, ...T.return), k = seg(t, T.return[0], T.return[0] + 0.3), j = seg(t, T.return[1] - 0.3, T.return[1])
      pos = aside.clone().lerp(b.pos, u)
      yaw = turn(turn(V(-1, 0, -0.5).normalize(), b.pos.clone().sub(aside).normalize(), k), b.dir, j)
      walking = 0.7 * k
    } else { const b = behind(uBack(t), -1); pos = b.pos; yaw = b.dir; walking = 0.7 + 0.3 * seg(t, T.return[1], T.return[1] + 0.3) }
    walking *= 1 - seg(t, T.back[1] - 0.4, T.back[1])
    pos.y = groundY(pos.z)
    standPose(p)
    if (walking) walkPose(p, t * 6.2, walking)
    // the grip is let go, and taken again, over a third of a second: no pose changes between two frames
    const hw = t < T.aside[0] ? 1 : t < T.return[0] ? 1 - seg(t, T.aside[0], T.aside[0] + 0.35) : seg(t, T.return[1] - 0.35, T.return[1])
    if (hw > 0) { p.torso.rotation.z = lerp(p.torso.rotation.z, -0.12, hw); p.arms.forEach((r) => { r.up.rotation.z = lerp(r.up.rotation.z, 1.0, hw); r.low.rotation.z = lerp(r.low.rotation.z, 0.35, hw) }) }
    face(p.group, yaw.x, yaw.z)
    p.group.position.copy(pos)
    if (hw > 0) { p.group.updateMatrixWorld(true); const d = handleW.clone().sub(handsAt(p)).multiplyScalar(hw); p.group.position.x += d.x; p.group.position.z += d.z }

    // waste: falls from the mouth of the tipped bin into the hopper
    const tf = 4.9
    for (const b of bits) {
      const s = t - (tf + b.d)
      if (s < 0 || s > 0.5) { b.m.visible = false; continue }
      b.m.visible = true
      const u = s / 0.5
      const from = V(PIV.x - 0.05, PIV.y + 1.45 + 0.1, b.dz), to = V(rl.END - 0.2, 1.5, b.dz * 0.5)
      b.m.position.set(lerp(from.x, to.x, u), lerp(from.y, to.y, u * u), lerp(from.z, to.z, u)); b.m.rotation.set(u * 5, u * 3, 0)
    }

    const cam = camera(t)
    const lip = V(-0.26, 1.0, 0).applyMatrix4(M4)
    cam.anchors = {
      bin: V(0, 0.95, 0).applyMatrix4(M4),
      comb: V(PIV.x + 0.02, 1.12 + h, 0.55),
      lip,
      lifter: V(PIV.x + 0.1, 0.8 + h, 0.85),
    }
    return cam
  }
  return { update }
}
