// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/sack-to-hopper: the household round, briefly. The truck reverses to a tied sack on the
// pavement; the loader lifts it and throws it over the sill into the hopper mouth; the packer plate sweeps the
// hopper (drawn schematic: its stroke is not published) in a section through the tailgate; the truck pulls
// away and the pavement is empty. No sill height is drawn or labelled: Westminster publishes none (LON-27).
import { THREE, M, cutMaterials } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, walkPose, standPose, face, handsAt, sack } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 8
export const stills = [1.5, 2.3, 4.58, 7.9]
export { steps, captions, callouts, meta } from "./meta.ts"

const T = {
  reverse: [0, 1.4], bend: [1.65, 1.95], lift: [1.95, 2.2], wind: [2.4, 2.5], swing: [2.5, 2.6], release: 2.6, follow: [2.6, 2.74], lower: [2.74, 3.3],
  fadeOut: [3.4, 3.7], down: [3.6, 3.95], sweep: [3.95, 4.45], back: [4.7, 5.05], fadeIn: [4.9, 5.2],
  walk: [4.7, 5.7], board: [5.7, 6.05], grip: [5.95, 6.15], away: [6.15, 7.7],
}
// [lean, arm angle from the vertical, forearm bend]: the loader's key poses
const POSE = { stand: [0, 0, 0.05], bent: [1.35, 0.15, 0], hold: [0.2, 0.7, 0], wind: [0.5, 0.2, 0], release: [0.1, 0.8, 0], follow: [0, 1.5, 0.1] }
const G = 9.81

export function build(studio) {
  const { scene } = studio
  const C = roadPlinth(scene, -17, 14, { paveDepth: 4 })
  const cut = cutMaterials()

  const truck = new THREE.Group(); scene.add(truck)
  const rl = rearLoader(truck, { schematic: cut.schematic, cut: cut.concreteCut })
  const END = rl.END

  // the sack turns about its middle: the group's origin is the sack's centre
  const S0 = V(7.9, 0.45, 2.1)
  const bag = new THREE.Group(); scene.add(bag)
  const bagBody = sack(); bagBody.position.y = -0.3; bag.add(bagBody)
  const p = person(); scene.add(p.group)
  // he takes the sack facing the road, beside it as the lens sees him, and turns to the truck as he swings
  const BASE = V(S0.x, 0.15, S0.z + 0.63), PICK = V(0, 0, -1)
  const apex = V(END - 0.1, 1.56, 0.25)
  face(p.group, PICK.x, PICK.z)

  const setPose = ([lean, a, low]) => { p.torso.rotation.z = -lean; for (const r of p.arms) { r.up.rotation.z = lean + a; r.low.rotation.z = low } }
  const mixPose = (A, B, u) => setPose([lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)])
  // The loader's pose while he handles the sack: bend, lift and hold, wind up, swing, follow through.
  const handle = (t) => {
    standPose(p)
    if (t < T.bend[0]) return
    if (t < T.bend[1]) return mixPose(POSE.stand, POSE.bent, seg(t, ...T.bend))
    if (t < T.wind[0]) return mixPose(POSE.bent, POSE.hold, seg(t, ...T.lift))
    if (t < T.wind[1]) return mixPose(POSE.hold, POSE.wind, seg(t, ...T.wind))
    if (t < T.swing[1]) return mixPose(POSE.wind, POSE.release, ramp(t, ...T.swing))
    if (t < T.follow[1]) return mixPose(POSE.release, POSE.follow, ramp(t, ...T.follow))
    mixPose(POSE.follow, POSE.stand, seg(t, ...T.lower))
  }
  // Where he stands is solved once at build time, so the hands meet the sack where it lies.
  const handsFor = (t, at) => { handle(t); p.group.position.copy(at); p.group.updateMatrixWorld(true); return handsAt(p) }
  const fix = S0.clone().sub(handsFor(T.bend[1], BASE)); const slack = fix.y; fix.y = 0
  const base = BASE.clone().add(fix)
  const THROW = apex.clone().sub(base).setY(0).normalize()
  const facing = (t) => PICK.clone().lerp(THROW, seg(t, T.wind[0], T.swing[1])).normalize()
  face(p.group, THROW.x, THROW.z)
  const releaseAt = handsFor(T.release, base)

  // The throw: one gravity arc from the hands, whose top is in the hopper mouth, over the sill.
  const tA = Math.sqrt(2 * (apex.y - releaseAt.y) / G)
  const vh = apex.clone().sub(releaseAt).setY(0).multiplyScalar(1 / tA)
  const tumble = V(vh.x, 0, vh.z).normalize().cross(V(0, 1, 0)) // the knot tips back, to trail the sack
  const flightAt = (s) => releaseAt.clone().addScaledVector(vh, s).add(V(0, G * tA * s - 0.5 * G * s * s, 0))

  // After the round he walks to the kerb-side crew step, steps up and rides away holding on.
  const STEP = V(END + 0.1, 0.445, 1.21)
  const W0 = base.clone().setY(0), W1 = V(END + 1.3, 0, 1.3), W2 = V(END + 0.55, 0, STEP.z)
  const way = (u) => { const a = 1 - u; return V(a * a * W0.x + 2 * a * u * W1.x + u * u * W2.x, 0, a * a * W0.z + 2 * a * u * W1.z + u * u * W2.z) }
  const wayDir = (u) => { const a = 1 - u; return V(a * (W1.x - W0.x) + u * (W2.x - W1.x), 0, a * (W1.z - W0.z) + u * (W2.z - W1.z)).normalize() }
  // a steady pace, eased over the first and the last strides
  const pace = (u, e = 0.2) => (u < e ? u * u / (2 * e) : u > 1 - e ? 1 - e - (1 - u) * (1 - u) / (2 * e) : u - e / 2) / (1 - e)
  const kerb = (z) => 0.15 * clamp((z - 1.6) / 0.25)
  const RIDE = [0, -0.3, 2.0]

  const wide = camAt(V(6.2, 1.5, 2.0), 27, 52, 22), close = camAt(V(6.5, 1.7, 1.0), 14.5, 50, 17)
  const camera = cameraOf([[0, wide], [1.5, wide], [2.2, close], [4.9, close], [5.8, wide], [8, wide]])

  function update(t) {
    const tx = t < T.away[0] ? lerp(-5, 0, seg(t, ...T.reverse)) : lerp(0, -20, seg(t, ...T.away))
    truck.position.x = tx

    // the loader: at the sack, then along the way to the step, then on it
    handle(t)
    p.group.rotation.set(0, 0, 0)
    let dir = facing(t)
    if (t < T.walk[0]) p.group.position.copy(base)
    else if (t < T.walk[1]) {
      const u = pace(ramp(t, ...T.walk)), at = way(u)
      p.group.position.set(at.x, kerb(at.z), at.z)
      dir = THROW.clone().lerp(wayDir(u), seg(t, T.walk[0], T.walk[0] + 0.25)).normalize()
      walkPose(p, (t - T.walk[0]) * 7.5, seg(t, T.walk[0], T.walk[0] + 0.2) * (1 - seg(t, T.walk[1] - 0.2, T.walk[1])))
    } else {
      const u = seg(t, ...T.board), k = seg(t, ...T.grip)
      p.group.position.set(tx + lerp(W2.x, STEP.x, u), lerp(0, STEP.y, seg(t, T.board[0], T.board[1] - 0.08)), STEP.z)
      dir = wayDir(1).lerp(V(-1, 0, 0), u).normalize()
      // one long stride up, then he leans back off his arms
      const stride = Math.sin(Math.PI * u) * 0.5
      p.legs[0].rotation.z = stride; p.legs[1].rotation.z = -stride * 0.4
      mixPose(POSE.stand, RIDE, k)
      p.group.rotation.z = 0.16 * k
    }
    face(p.group, dir.x, dir.z)
    p.group.updateMatrixWorld(true)

    // the sack: on the pavement, in the hands, then one arc into the hopper
    bag.visible = true; bag.quaternion.identity()
    if (t < T.bend[1]) bag.position.copy(S0)
    else if (t < T.release) bag.position.copy(handsAt(p)).add(V(0, slack * (1 - seg(t, ...T.lift)), 0))
    else {
      const s = t - T.release
      bag.position.copy(flightAt(s)); bag.quaternion.setFromAxisAngle(tumble, -1.7 * s / tA)
      if (bag.position.x < END - 0.55) bag.visible = false // inside, behind the mouth
    }

    // the packer plate, in the section: down behind the load, a sweep into the body, back up to rest
    const down = seg(t, ...T.down), sweep = seg(t, ...T.sweep), back = seg(t, ...T.back)
    const px = lerp(lerp(lerp(END - 0.45, END - 0.2, down), END - 1.2, sweep), END - 0.45, back)
    const py = lerp(lerp(lerp(2.3, 1.55, down), 1.85, sweep), 2.3, back)
    rl.plate.position.set(px, py, 0)
    rl.fade(t < T.fadeOut[0] ? 1 : t < T.fadeOut[1] ? 1 - ramp(t, ...T.fadeOut) : t < T.fadeIn[0] ? 0 : ramp(t, ...T.fadeIn))

    const cam = camera(t)
    cam.anchors = {
      sack: S0.clone().add(V(0, 0.15, 0)),
      mouth: V(tx + END + 0.05, 1.5, 0),
      plate: V(tx + px, py + 0.2, 0.9),
      hopper: V(tx + END - 0.35, 1.55, 1.0),
    }
    return cam
  }
  return { update }
}
