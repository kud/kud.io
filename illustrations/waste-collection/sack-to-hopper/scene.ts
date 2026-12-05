// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/sack-to-hopper: the household round, briefly. The truck reverses to a tied sack on the
// pavement; the loader lifts it by the knot, carries it into the road behind the truck and throws it over the
// sill into the hopper; a section through the tailgate shows the packer plate come down behind it and sweep it
// into the body (drawn schematic: its stroke is not published); he steps onto the crew step, takes the grab
// handle, and the truck pulls away from an empty pavement. No sill height is drawn or labelled: Westminster
// publishes none (LON-27).
import { THREE, M, cutMaterials, boxAt } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, rearLoader, person, handsAt, sack } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body, hollow } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 10
export const stills = [0.87, 3.22, 5.65, 9.75]
export { steps, captions, callouts, meta } from "./meta.ts"

const T = {
  reverse: [0, 0.6],
  bend: [1.15, 1.55], lift: [1.55, 1.85], carry: [1.85, 2.95],
  wind: [3.47, 3.77], swing: [3.82, 4.1], release: 4.1, follow: [4.1, 4.43], lower: [4.43, 5.35],
  fadeOut: [4.7, 5.0], down: [4.9, 5.3], sweep: [5.9, 6.5], back: [6.55, 6.95], fadeIn: [6.8, 7.1],
  walk: [4.45, 5.35], foot: [5.9, 6.25], board: [6.2, 7.0], reach: [5.9, 6.7], away: 7.3,
}
// [lean, arm angle from the vertical, how far the hands are brought together]: the loader's key poses
const POSE = { stand: [0, 0, 0], bent: [0.7, 0.27, 1], carry: [0.1, 0.8, 1], wind: [0.45, 0.3, 1], release: [0.1, 0.95, 1], follow: [0, 1.5, 0.6] }
const G = 9.81
const HIP = 0.82, SHOULDER = 0.53, UPPER = 0.37, FORE = 0.36, REACH = UPPER + FORE
const KNOT = 0.36 // from the sack's middle to where the hands hold its knot
const DOWN = V(0, -1, 0), UP = V(0, 1, 0), AXIS_Z = V(0, 0, 1)
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u) }

export function build(studio) {
  const { scene } = studio
  roadPlinth(scene, -17, 14, { paveDepth: 4 })
  const cut = cutMaterials()

  const truck = body(new THREE.Group(), "lorry", "vehicle"); scene.add(truck)
  const rl = rearLoader(truck, { schematic: cut.schematic, cut: cut.concreteCut })
  const END = rl.END
  body(rl.plate, "plate", "part")
  // The hopper is drawn in the two halves the tailgate is: the far half of its dark cavity stays, the near half
  // fades with the near half of the tailgate, and on the cut face the cavity is a dark panel, so that what lies
  // in the hopper shows in the section.
  const voidNear = M.void.clone(); voidNear.transparent = true
  truck.traverse((o) => {
    if (!o.isMesh) return
    // the hopper's dark cavity behind the mouth: a box that stands for the space the sack is thrown into
    if (o.material === M.void) { o.scale.z = 0.5; o.position.z = -0.5; hollow(o) }
    // the tailgate's two extruded halves and the cut face between them: their boxes fill the mouth, a notch
    // in the profile that the sack goes through, and the hopper behind it
    o.geometry.computeBoundingBox()
    if ((o.geometry.type === "ExtrudeGeometry" || o.geometry.type === "ShapeGeometry") && Math.abs(o.geometry.boundingBox.max.x - END) < 0.01) hollow(o)
  })
  // the near half of the same cavity: a box round the space the sack lands in
  const nearVoid = hollow(boxAt(END - 0.5, END - 0.2, 1.2, rl.MOUTH.y1 - 0.04, 0, 1.0, voidNear)); nearVoid.castShadow = false; truck.add(nearVoid)
  truck.add(boxAt(END - 1.35, END - 0.2, 1.2, rl.MOUTH.y1 - 0.04, 0.005, 0.012, M.void)) // the hopper, on the cut face
  truck.add(boxAt(END - 1.35, END - 0.2, 1.14, 1.2, 0.012, 0.95, M.steel)) // and its floor, which the sack lies on

  // the sack turns about its middle: the group's origin is the sack's centre
  const S0 = V(7.9, 0.45, 2.1)
  const bag = body(new THREE.Group(), "sack", "bag"); scene.add(bag)
  const bagBody = sack(); bagBody.position.y = -0.3; bag.add(bagBody)
  const p = person(); body(p.group, "loader", "person"); scene.add(p.group)

  // ---- the loader's body: one pose a frame, from a few numbers
  const orient = (dir, lean = 0) => {
    p.group.quaternion.setFromAxisAngle(UP, Math.atan2(-dir.z, dir.x))
    if (lean) p.group.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Z, -lean)) // away from the truck
  }
  // lean, arms and hands as in POSE; stride: the legs' angle; raise: how far each sole is above the group's origin
  const setPose = ([lean, a, g], stride = 0, raise = [0, 0], swing = 0) => {
    const hip = HIP * Math.cos(stride)
    p.torso.position.y = hip; p.torso.rotation.set(0, 0, -lean)
    p.legs.forEach((leg, i) => { leg.rotation.set(0, 0, i ? -stride : stride); leg.position.y = hip + raise[i] })
    const side = 0.24 * g, rho = Math.sqrt(REACH * REACH - side * side)
    p.arms.forEach((arm, i) => {
      const k = i ? 1 : -1, A = lean + a + k * swing
      arm.up.quaternion.setFromUnitVectors(DOWN, V(rho * Math.sin(A), -rho * Math.cos(A), -k * side).multiplyScalar(1 / REACH))
      arm.low.quaternion.identity()
    })
  }
  // One arm bent to put its hand on a point, the elbow kept to the side `out` (both in the torso's own frame).
  const reachTo = (arm, shoulder, target, out) => {
    const v = target.clone().sub(shoulder), d = Math.min(v.length(), REACH - 1e-3), n = v.clone().normalize()
    const e = out.clone().addScaledVector(n, -out.dot(n))
    if (e.lengthSq() < 1e-6) e.set(1, 0, 0)
    e.normalize()
    const bend = Math.acos(clamp((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d), -1, 1))
    const u1 = n.clone().multiplyScalar(Math.cos(bend)).addScaledVector(e, Math.sin(bend))
    arm.up.quaternion.setFromUnitVectors(DOWN, u1)
    const elbow = shoulder.clone().addScaledVector(u1, UPPER), u2 = shoulder.clone().addScaledVector(n, d).sub(elbow).normalize()
    arm.low.quaternion.setFromUnitVectors(DOWN, u2.applyQuaternion(arm.up.quaternion.clone().invert()))
  }
  const mix = (A, B, u) => A.map((x, i) => lerp(x, B[i], u))
  // The handling of the sack: bend to the knot, lift, carry, wind up, swing, follow through, arms down.
  const handling = (t) => {
    if (t < T.bend[1]) return mix(POSE.stand, POSE.bent, seg(t, ...T.bend))
    if (t < T.wind[0]) return mix(POSE.bent, POSE.carry, seg(t, ...T.lift))
    if (t < T.swing[0]) return mix(POSE.carry, POSE.wind, seg(t, ...T.wind))
    if (t < T.release) { const u = ramp(t, ...T.swing); return mix(POSE.wind, POSE.release, u * u) }
    if (t < T.follow[1]) { const u = ramp(t, ...T.follow); return mix(POSE.release, POSE.follow, 1 - (1 - u) * (1 - u)) }
    return mix(POSE.follow, POSE.stand, seg(t, ...T.lower))
  }

  // ---- where he goes: from the pavement beside the sack, down the kerb, to the throw; then to the crew step
  const REST = V(END - 0.7, 1.47, 0.5)          // where the sack comes to lie, in the hopper
  const THROW = V(8.1, 0, 0.9)                  // where he throws from, in the road behind the truck
  const AIM = REST.clone().sub(THROW).setY(0).normalize()
  const PICK = V(0, 0, -1)
  let base = V(S0.x, 0.15, S0.z + 0.6)
  const bezier = (A, B, C) => ({
    at: (u) => { const a = 1 - u; return V(a * a * A.x + 2 * a * u * B.x + u * u * C.x, 0, a * a * A.z + 2 * a * u * B.z + u * u * C.z) },
    dir: (u) => { const a = 1 - u; return V(a * (B.x - A.x) + u * (C.x - B.x), 0, a * (B.z - A.z) + u * (C.z - B.z)).normalize() },
  })
  // a steady pace, eased over the first and the last strides
  const pace = (u, e = 0.18) => (u < e ? u * u / (2 * e) : u > 1 - e ? 1 - e - (1 - u) * (1 - u) / (2 * e) : u - e / 2) / (1 - e)
  // the ground under a foot: the pavement, or the road once the foot is clear of the kerb stone
  const ground = (z) => 0.15 * smooth((z - 1.44) / 0.18)
  // the kerb-side crew step: he comes up behind it, puts a foot on it, steps up and takes the grab handle above
  const STEP = V(rl.STEP.x, rl.STEP.y, rl.STEP.z), STRIDE_UP = 0.45
  const BEHIND = V(STEP.x + 0.06 + HIP * Math.sin(STRIDE_UP), 0, STEP.z), ABOARD = V(STEP.x + 0.02, STEP.y, STEP.z)
  const HANDLE = V(END + 0.11, 2.15, 1.18)      // where his hand takes the kerb-side grab handle
  let carryWay = null, stepWay = null
  const ways = () => {
    carryWay = bezier(base, base.clone().lerp(THROW, 0.5), THROW)
    stepWay = bezier(THROW, V(7.4, 0, STEP.z), BEHIND)
  }
  ways()
  const truckAt = (t) => {
    if (t < T.away) return lerp(-2, 0, seg(t, ...T.reverse))
    const s = t - T.away, ease = 0.8, u = clamp(s / ease)
    return -3.9 * (s < ease ? ease * (u * u * u - u * u * u * u / 2) : ease / 2 + (s - ease))
  }
  const GONE = T.away + 2.2 // the truck, and he on it, are out of the frame

  // Puts the loader where he is at t, in his pose.
  const loaderAt = (t) => {
    const tx = truckAt(t)
    if (t < T.carry[0]) { // at the sack
      p.group.position.copy(base); orient(PICK); setPose(handling(t))
    } else if (t < T.carry[1]) { // carrying it to the throw: strides shortened at the kerb, each foot down in turn
      const u = pace(ramp(t, ...T.carry)), at = carryWay.at(u), dir = carryWay.dir(u)
      const facing = PICK.clone().lerp(dir, seg(t, T.carry[0], T.carry[0] + 0.4)).lerp(AIM, seg(t, T.carry[1] - 0.45, T.carry[1])).normalize()
      const amp = seg(t, T.carry[0], T.carry[0] + 0.3) * (1 - seg(t, T.carry[1] - 0.3, T.carry[1])) * (1 - 0.8 * smooth(1 - Math.abs(at.z - 1.55) / 0.45))
      const stride = Math.sin(u * 9) * 0.42 * amp, reachZ = facing.z * HIP * Math.sin(stride)
      const y = ground(at.z)
      p.group.position.set(at.x, y, at.z); orient(facing)
      setPose(handling(t), stride, [ground(at.z + reachZ) - y, ground(at.z - reachZ) - y])
    } else if (t < T.walk[0]) { // the throw
      p.group.position.copy(THROW); orient(AIM); setPose(handling(t))
    } else if (t < T.foot[0]) { // to the crew step, behind it and facing the lorry
      const u = pace(ramp(t, ...T.walk)), at = stepWay.at(u)
      const facing = AIM.clone().lerp(stepWay.dir(u), seg(t, T.walk[0], T.walk[0] + 0.4)).normalize()
      const amp = seg(t, T.walk[0], T.walk[0] + 0.3) * (1 - seg(t, T.walk[1] - 0.3, T.walk[1]))
      const stride = Math.sin(u * 8) * 0.5 * amp
      p.group.position.copy(at); orient(facing); setPose(handling(t), stride, [0, 0], 0.8 * stride * seg(t, ...T.lower))
    } else { // a foot onto the step, then up onto it, and a hand to the grab handle
      const rise = seg(t, T.board[0], T.board[0] + 0.7 * (T.board[1] - T.board[0])), across = seg(t, ...T.board)
      const x = lerp(BEHIND.x, ABOARD.x, across), y = STEP.y * rise
      // the leading foot stays where it is put on the step while the body comes up over it
      const planted = lerp(BEHIND.x - HIP * Math.sin(STRIDE_UP), ABOARD.x, across)
      const stride = t < T.board[0] ? STRIDE_UP * seg(t, lerp(T.foot[0], T.foot[1], 0.35), T.foot[1]) : Math.asin(clamp((x - planted) / HIP, -1, 1))
      p.group.position.set(tx + x, y, STEP.z); orient(V(-1, 0, 0))
      setPose(POSE.stand, stride, [STEP.y * seg(t, T.foot[0], lerp(T.foot[0], T.foot[1], 0.55)) - y, 0])
      p.group.updateMatrixWorld(true)
      // the arm comes up in front of him towards the handle, and bends as he closes on it
      const shoulder = V(0, SHOULDER, 0.27), grip = p.torso.worldToLocal(HANDLE.clone().add(V(tx, 0, 0))).sub(shoulder)
      const u = seg(t, ...T.reach), aim = DOWN.clone().multiplyScalar(1 - u).addScaledVector(grip.clone().normalize(), u).add(V(0.6 * Math.sin(Math.PI * u), 0, 0)).normalize()
      reachTo(p.arms[1], shoulder, shoulder.clone().addScaledVector(aim, lerp(REACH, grip.length(), u)), V(-1, -0.3, 0)) // the elbow kept back and low
    }
    p.group.updateMatrixWorld(true)
  }
  // Where the sack is while he holds it: under the hands by its knot, swung out along the arms in the throw.
  const held = (t) => {
    loaderAt(t)
    const hands = handsAt(p), out = p.torso.localToWorld(V(0, SHOULDER, 0)).sub(hands).normalize().negate()
    const u = ramp(t, ...T.swing), d = DOWN.clone().lerp(out, u * u).normalize()
    return { at: hands.addScaledVector(d, KNOT), turn: new THREE.Quaternion().setFromUnitVectors(UP, d.clone().negate()) }
  }
  // He stands where his hands, bent to it, meet the knot of the sack as it lies.
  { const off = S0.clone().sub(held(T.bend[1]).at); base = base.clone().add(V(off.x, 0, off.z)); ways() }
  const lie = S0.y - held(T.bend[1]).at.y // what is left between the hands and the knot, taken up as he lifts
  const letGo = held(T.release)

  // The throw: one gravity arc from the hands to its top in the hopper mouth, over the sill; then the sack
  // drops onto the hopper floor and slides to rest.
  const APEX = THROW.clone().addScaledVector(AIM, (END - 0.05 - THROW.x) / AIM.x).setY(1.72)
  const tA = Math.sqrt(2 * (APEX.y - letGo.at.y) / G)
  const L0 = APEX.clone().sub(letGo.at).setY(0).length(), vh = L0 / tA, L1 = REST.clone().sub(APEX).setY(0).length(), tD = 2 * L1 / vh
  const LANDED = T.release + tA + tD
  const lying = new THREE.Quaternion().setFromUnitVectors(UP, V(0.98, 0.2, 0).normalize()) // on its side, the knot to the mouth
  const flight = (s) => {
    const along = s < tA ? vh * s : L0 + vh * ((s - tA) - (s - tA) * (s - tA) / (2 * tD))
    const y = s < tA ? letGo.at.y + G * tA * s - 0.5 * G * s * s : Math.max(REST.y, APEX.y - 0.5 * G * (s - tA) * (s - tA))
    return { at: V(letGo.at.x + AIM.x * along, y, letGo.at.z + AIM.z * along), turn: letGo.turn.clone().slerp(lying, mj(s / (tA + tD))) }
  }
  const PACKED = T.sweep[1] // behind the plate, in the body

  // one held shot, from behind and the kerb
  const close = camAt(V(7.65, 1.35, 1.3), 14.5, 40, 17)
  const camera = () => ({ pos: close.pos.clone(), target: close.target.clone(), fov: close.fov })

  function update(t) {
    const tx = truckAt(t)
    truck.position.x = tx
    truck.visible = p.group.visible = t < GONE

    // the packer plate, in the section: down behind the load, a sweep into the body, back up to rest
    const down = seg(t, ...T.down), sweep = seg(t, ...T.sweep), back = seg(t, ...T.back)
    const px = lerp(lerp(lerp(END - 0.45, END - 0.2, down), END - 1.1, sweep), END - 0.45, back)
    const py = lerp(lerp(2.6, 1.6, down), 2.6, back)
    rl.plate.position.set(px, py, 0)
    const whole = t < T.fadeOut[0] ? 1 : t < T.fadeOut[1] ? 1 - ramp(t, ...T.fadeOut) : t < T.fadeIn[0] ? 0 : ramp(t, ...T.fadeIn)
    rl.fade(whole); voidNear.opacity = whole; nearVoid.visible = whole > 0.01

    // the sack: on the pavement, in the hands, one arc into the hopper, pushed into the body by the plate
    bag.visible = t < PACKED
    if (t < T.bend[1]) { bag.position.copy(S0); bag.quaternion.identity() }
    else if (t < T.release) { const h = held(t); bag.position.copy(h.at).add(V(0, lie * (1 - seg(t, ...T.lift)), 0)); bag.quaternion.copy(h.turn) }
    else if (t < LANDED) { const f = flight(t - T.release); bag.position.copy(f.at); bag.quaternion.copy(f.turn) }
    else { bag.position.set(Math.min(REST.x, px - 0.42), REST.y, lerp(REST.z, 0.25, sweep)); bag.quaternion.copy(lying) }
    loaderAt(t)

    const cam = camera()
    cam.anchors = {
      sack: S0.clone().add(V(0, 0.15, 0)),
      mouth: V(tx + END + 0.05, 1.5, 0),
      plate: V(tx + px, py + 0.2, 0.9),
      hopper: V(tx + END - 1.25, 1.75, 0.012),
    }
    return cam
  }
  // What the continuity check may take as meant.
  const check = {
    contacts: [
      { of: ["loader", "sack"], from: T.bend[1] - 0.25, to: T.release }, // his hands on its knot
      { of: ["sack", "lorry"], from: LANDED, inside: true },             // lying in the hopper
      { of: ["lorry", "plate"], inside: true },                           // the plate works inside the tailgate
      { of: ["sack", "plate"], from: T.down[0], to: PACKED },            // the plate pushes it
      { of: ["loader", "lorry"], from: T.foot[1] - 0.12 },                // a foot on the step, then both, and a hand on the grab handle
    ],
    cuts: [],
    events: [
      { id: "sack", at: PACKED },                                        // swept into the body, behind the plate
      { id: "lorry", at: GONE }, { id: "plate", at: GONE }, { id: "loader", at: GONE }, // driven out of the frame
    ],
    free: [["sack", T.release, LANDED]],                                 // thrown
    subjects: [["sack"], ["sack"], ["plate"], []],
    people: [[], ["loader"], [], []],
    anchors: { sack: "sack", mouth: "lorry", plate: "plate", hopper: "lorry" },
  }
  return { update, check }
}
