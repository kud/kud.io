// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/side-loader-arm: the arm from the cab. The truck draws alongside a closed street container;
// the grab closes on its two lifting pins (where they sit is not published, so the grab is a schematic); the arm
// lifts the container over the side and tips it into the top hopper behind the cab; it comes back and sets the
// container down on the same spot. The operator stays in the cab throughout.
import { THREE, M, cutMaterials } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, sideLoader, streetContainer, shade } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 10
export const stills = [1.5, 2.55, 6.4, 9.9]
export { steps, captions, callouts, meta } from "./meta.ts"

const SPOT = V(-0.15, 0.15, 3.05) // the container's spot on the pavement
const PIN = 1.37                  // the pin axis above the container's base
const HANG = 0.32                 // the pin axis below the beam

export function build(studio) {
  const { scene } = studio
  roadPlinth(scene, -14, 10, { paveDepth: 4.5 })
  const sch = cutMaterials()
  const truck = new THREE.Group(); scene.add(truck)
  const sl = sideLoader(truck, { operator: true })
  const arm = sl.arm

  const box = streetContainer({ body: M.accent, lid: M.accentLight }); scene.add(box.group)
  box.group.matrixAutoUpdate = false
  // the grab hooks are the schematic: the lifting points are not published
  for (const h of arm.hooks) h.material = sch.schematic

  // the beam's path in the (z, y) plane
  const POS = {
    stow: [1.7, 5.3], above: [3.05, 3.0], on: [3.05, 1.85], high: [2.4, 5.0], over: [0.75, 5.4],
  }
  const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
  const beamAt = (t) => {
    if (t < 0.9) return POS.stow
    if (t < 1.8) return mix(POS.stow, POS.above, seg(t, 0.9, 1.8))
    if (t < 2.0) return mix(POS.above, POS.on, seg(t, 1.8, 2.0)) // settle on the pins
    if (t < 2.8) return POS.on
    if (t < 4.5) return mix(POS.on, POS.high, seg(t, 2.8, 4.5))
    if (t < 5.6) return mix(POS.high, POS.over, seg(t, 4.5, 5.6))
    if (t < 7.1) return POS.over
    if (t < 7.9) return mix(POS.over, POS.high, seg(t, 7.1, 7.9))
    if (t < 8.9) return mix(POS.high, POS.on, seg(t, 7.9, 8.9))
    if (t < 9.2) return POS.on
    return mix(POS.on, POS.stow, seg(t, 9.2, 9.75)) // stowed, then held to the end
  }
  const tipAt = (t) => 2.0 * (seg(t, 5.5, 6.6) - seg(t, 7.1, 7.7))
  const hooksAt = (t) => (t < 2.0 ? 1.13 : t < 2.6 ? lerp(1.13, 0.99, seg(t, 2.0, 2.6)) : t < 8.9 ? 0.99 : lerp(0.99, 1.13, seg(t, 8.9, 9.2)))
  const holding = (t) => t >= 2.6 && t < 8.9

  // waste that falls from the tipped container into the hopper
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const bits = Array.from({ length: 16 }, (_, i) => { const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + rnd() * 0.06, 0), [M.white, M.light, M.mid][i % 3])); scene.add(m); return { m, d: rnd() * 0.45, dx: (rnd() - 0.5) * 1.2, dz: (rnd() - 0.5) * 0.5 } })

  const camera = cameraOf([
    [0, camAt(V(-1.0, 2.1, 1.9), 27, 46, 14, 26)], [1.5, camAt(V(-1.0, 2.1, 1.9), 27, 46, 14, 26)],
    [2.1, camAt(V(-0.15, 2.0, 2.6), 13, 42, 12, 28)], [2.9, camAt(V(-0.15, 2.0, 2.6), 13, 42, 12, 28)],
    [4.3, camAt(V(-0.15, 3.9, 1.9), 22, 40, 20, 26)], [5.4, camAt(V(-0.15, 4.4, 1.5), 19, 46, 26, 26)],
    [7.2, camAt(V(-0.15, 4.4, 1.5), 19, 46, 26, 26)], [8.2, camAt(V(-0.15, 2.8, 2.0), 22, 44, 16, 26)],
    [9.5, camAt(V(-1.0, 2.1, 1.9), 27, 46, 14, 26)],
  ])
  const M4 = new THREE.Matrix4()
  const place = (t, tip) => {
    if (!holding(t)) { M4.makeTranslation(SPOT.x, SPOT.y, SPOT.z); return }
    arm.grab.updateMatrixWorld(true)
    M4.copy(arm.grab.matrixWorld)
      .multiply(new THREE.Matrix4().makeTranslation(0, -HANG, 0))
      .multiply(new THREE.Matrix4().makeRotationX(-tip))
      .multiply(new THREE.Matrix4().makeTranslation(0, -PIN, 0))
  }

  function update(t) {
    truck.position.x = lerp(-7, 0, seg(t, 0, 1.75))
    const [z, y] = beamAt(t)
    arm.reach(z, y, 0)
    arm.hooks[0].position.x = -hooksAt(t); arm.hooks[1].position.x = hooksAt(t)
    truck.updateMatrixWorld(true)
    const tip = tipAt(t)
    place(t, tip)
    box.group.matrix.copy(M4); box.group.matrixWorldNeedsUpdate = true
    box.lid.rotation.x = 1.9 * clamp((tip - 1.0) / 0.7)

    // waste: from the mouth of the tipped container into the hopper
    const tf = 6.0
    const hop = V(truck.position.x - 0.2, 2.75, 0)
    const from = V(-0.15, 4.2, 0.9)
    for (const b of bits) {
      const s = t - (tf + b.d)
      if (s < 0 || s > 0.55) { b.m.visible = false; continue }
      const u = s / 0.55
      b.m.visible = true
      b.m.position.set(lerp(from.x, hop.x + b.dx * 0.5, u), lerp(from.y, hop.y, u * u), lerp(from.z, hop.z + b.dz, u)); b.m.rotation.set(u * 5, u * 3, 0)
    }

    const cam = camera(t)
    const grabW = arm.grabAt()
    cam.anchors = {
      cab: V(truck.position.x + (-4.15 + 1.5), 2.1, 1.3),
      grab: grabW.clone().add(V(0.6, -0.15, 0)),
      container: V(0, 0.8, 0).applyMatrix4(M4),
      hopper: V(truck.position.x - 0.3, 3.0, 0.3),
    }
    return cam
  }
  return { update }
}
