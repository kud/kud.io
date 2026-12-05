// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/sack-to-hopper: the household round, briefly. The truck reverses to a tied sack on the
// pavement; the loader lifts it and throws it over the sill into the hopper mouth; the packer plate sweeps the
// hopper (drawn schematic: its stroke is not published) in a section through the tailgate; the truck pulls
// away and the pavement is empty. No sill height is drawn or labelled: Westminster publishes none (LON-27).
import { THREE, M, cutMaterials } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, face, handsAt, sack } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 7.5
export const stills = [1.5, 2.6, 4.5, 7.4]
export { steps, captions, callouts, meta } from "./meta.ts"

const T = { reverse: [0, 1.6], bend: [1.7, 2.2], lift: [2.2, 2.62], release: 2.62, flight: 0.55, sweep: [3.7, 4.4], back: [4.4, 5.0], fadeOut: [3.4, 3.7], fadeIn: [5.0, 5.3], away: [5.4, 7.0], walk: 5.0 }

export function build(studio) {
  const { scene } = studio
  const C = roadPlinth(scene, -17, 14, { paveDepth: 4 })
  const cut = cutMaterials()

  const truck = new THREE.Group(); scene.add(truck)
  const rl = rearLoader(truck, { schematic: cut.schematic, cut: cut.concreteCut })
  const END = rl.END

  const S0 = V(7.1, 0.15, 2.55)
  const bag = sack(); scene.add(bag)
  const p = person(); scene.add(p.group)
  const BASE = V(7.75, 0.15, 3.05)
  face(p.group, 5.9 - BASE.x, 0 - BASE.z)
  const YAW = p.group.rotation.y

  // The loader's pose at time t (lean, arms, and a walk once the stop is done).
  const arm = (a, b, c, d) => { p.arms[0].up.rotation.z = a; p.arms[1].up.rotation.z = a; p.arms[0].low.rotation.z = b; p.arms[1].low.rotation.z = b; void c; void d }
  const pose = (t) => {
    standPose(p); p.group.rotation.y = YAW
    if (t < T.bend[0]) return
    if (t < T.bend[1]) { const u = seg(t, ...T.bend); p.torso.rotation.z = -1.15 * u; arm(0.15 * u, 0.1, 0, 0); return }
    if (t < T.lift[1]) { const u = seg(t, ...T.lift); p.torso.rotation.z = -lerp(1.15, 0.05, u); arm(lerp(0.15, 1.9, u), lerp(0.1, 0.5, u)); return }
    if (t < T.release + 0.7) { const u = seg(t, T.release, T.release + 0.7); p.torso.rotation.z = -lerp(0.05, 0, u); arm(lerp(1.9, 0.1, u), lerp(0.5, 0.1, u)); return }
    if (t >= T.walk) { walkPose(p, (t - T.walk) * 7.5, 1) }
  }
  // Lean and reach are solved once at build time so the hands meet the sack where it lies.
  pose(T.bend[1]); p.group.position.copy(BASE); p.group.updateMatrixWorld(true)
  const pick = handsAt(p).sub(V(0, 0.3, 0)); const fix = S0.clone().sub(pick); fix.y = 0
  const base = BASE.clone().add(fix)
  pose(T.release); p.group.position.copy(base); p.group.updateMatrixWorld(true)
  const releaseAt = handsAt(p).sub(V(0, 0.3, 0))

  // The throw: a gravity arc from the hands to the mouth, with tumble.
  const target = V(END - 0.05, 1.45, 0.05)
  const g = 9.81, flight = T.flight
  const v0 = target.clone().sub(releaseAt).addScaledVector(V(0, -1, 0), 0.5 * g * flight * flight).multiplyScalar(1 / flight)

  const camera = cameraOf([
    [0, camAt(V(6.2, 1.5, 2.0), 27, 52, 22)], [1.6, camAt(V(6.2, 1.5, 2.0), 27, 52, 22)],
    [2.3, camAt(V(6.5, 1.7, 1.0), 14.5, 50, 17)], [5.1, camAt(V(6.5, 1.7, 1.0), 14.5, 50, 17)],
    [6.2, camAt(V(7.5, 1.0, 2.6), 27, 52, 22)], [7.5, camAt(V(7.5, 1.0, 2.6), 27, 52, 22)],
  ])

  function update(t) {
    truck.position.x = t < T.away[0] ? lerp(-5, 0, seg(t, ...T.reverse)) : lerp(0, -18, seg(t, ...T.away))
    // the person walks after the stop, away along the pavement
    const walked = t >= T.walk ? (t - T.walk) * 2.1 : 0
    p.group.position.copy(base).add(V(walked, 0, walked * 0.35))
    pose(t)
    p.group.updateMatrixWorld(true)

    // the sack: on the pavement, in the hands, in flight, then inside the hopper
    bag.visible = true
    if (t < T.bend[1]) bag.position.copy(S0)
    else if (t < T.release) bag.position.copy(handsAt(p)).sub(V(0, 0.3, 0))
    else {
      const s = t - T.release
      if (s <= flight) bag.position.copy(releaseAt).addScaledVector(v0, s).addScaledVector(V(0, -0.5 * g, 0), s * s)
      else { const f = s - flight; bag.position.copy(target).add(V(-0.5 * f, -0.7 * f - 3 * f * f, 0)); if (f > 0.22) bag.visible = false }
      bag.rotation.set(s * 6, 0, s * 4)
    }
    if (t < T.release) bag.rotation.set(0, 0, 0)

    // the packer plate, in the section: forward into the hopper, back again
    const fwd = seg(t, ...T.sweep) - seg(t, ...T.back)
    rl.plate.position.set(END - 0.2 - 1.0 * fwd, 1.55 + 0.3 * fwd, 0)
    rl.fade(t < T.fadeOut[0] ? 1 : t < T.fadeOut[1] ? 1 - ramp(t, ...T.fadeOut) : t < T.fadeIn[0] ? 0 : ramp(t, ...T.fadeIn))

    const tx = truck.position.x
    const cam = camera(t)
    cam.anchors = {
      sack: S0.clone().add(V(0, 0.45, 0)),
      mouth: V(tx + END + 0.05, 1.5, 0),
      plate: V(tx + rl.plate.position.x, 1.75 + 0.3 * fwd, 0.9),
      hopper: V(tx + END - 0.3, 1.95, 0.2),
    }
    return cam
  }
  return { update }
}
