// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/side-loader-arm: the arm from the cab. The truck draws alongside a closed street container
// and stops; only then does the arm leave its stow. The arm stands between the cab and the hopper and carries a
// fork: a beam with two prongs that slide along the container's ends and close on its two lifting pins (where
// they sit is not published, so the prongs are a schematic). The arm lifts the container over the side and the
// fork tips it about the pins, mouth down over the top hopper; the lid falls open and the waste falls in. It
// comes back, sets the container down on the same spot and lets go. The operator stays in the cab throughout.
import { THREE, M, cutMaterials, rodBetween } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, seg, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { roadPlinth, sideLoader, streetContainer, shade, CAB } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 12.45
export const stills = [1.05, 3.6, 7.6, 12.25]
export { steps, captions, callouts, meta } from "./meta.ts"

const T = {
  arrive: [0, 0.8], approach: [1.8, 3.05], close: [3.05, 3.35], lift: [4.35, 6.35], tip: [6.05, 7.35], pour: 7.85,
  untip: [8.7, 10.0], back: [9.7, 11.7], open: [11.7, 12.0],
}
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const SPOT = V(-0.15, 0.15, 3.05) // the container's spot on the pavement
const PIN = 1.37                  // the pin axis above the container's base
const FORK = 0.8                  // the pin axis out from the fork's beam, along its prongs
const XA = -1.42                  // the arm's plane: between the cab and the hopper, clear of the container's end
const TIP = 2.0                   // how far the fork tips the container, radians
const START = 1.0                 // how far back the truck is when the clip opens

export function build(studio) {
  const { scene } = studio
  roadPlinth(scene, -14, 10, { paveDepth: 4.5 })
  const sch = cutMaterials()
  const truck = new THREE.Group(); scene.add(truck)
  const sl = sideLoader(truck, { operator: true })
  const arm = sl.arm
  const { LU, LF, AZ, PY } = arm
  const OFF = SPOT.x - XA // the fork's middle, out from the arm's plane: over the container's middle

  // the arm is moved from the hopper's side to the gap behind the cab: its links then work beside the container,
  // never through it. Its mast and foot go with it, and its ram is redrawn here to follow.
  const foot = truck.children.filter((o) => o.isMesh && o.position.x === arm.AX && o.position.z > 1)
  for (const o of foot) o.position.x = XA
  arm.root.position.x = XA
  const rod = truck.children.find((o) => o.isMesh && o.material === M.rod), bar = truck.children[truck.children.indexOf(rod) - 1]
  // the grab becomes a fork: the beam reaches across the container from the arm, and the two prongs (the
  // schematic: the lifting points are not published) lie along the container's ends, out to the pins
  const beam = arm.grab.children[0]
  beam.position.x = OFF
  const PRONG = FORK + 0.12
  for (const h of arm.hooks) { h.material = sch.schematic; h.rotation.x = Math.PI / 2; h.scale.y = PRONG / 0.34; h.position.set(OFF, 0, PRONG / 2 - 0.02) }
  // the operator is drawn as a low relief on the crew door's glass: seen in the window, not standing out of it
  sl.seated.scale.z = 0.25
  sl.seated.position.z = 1.325

  // what the continuity check is told: the lorry, the arm that works from its side, the operator in the cab
  body(truck, "lorry", "vehicle")
  for (const o of [arm.root, ...foot, rod, bar]) body(o, "arm", "part")
  body(sl.seated, "operator", "person")

  const box = streetContainer({ body: M.accent, lid: M.accentLight }); scene.add(box.group)
  box.group.matrixAutoUpdate = false
  body(box.group, "container", "container")

  // Plane two-link reach, as the shared arm solves it, in the arm's new plane: the fork's beam at (z, y), turned
  // `tilt` radians about its own length.
  const reach = (z, y, tilt) => {
    const dx = z - (AZ + 0.1), dy = y - PY, d = clamp(Math.hypot(dx, dy), 0.4, LU + LF - 1e-3)
    const a = Math.atan2(dx, dy)
    const e = Math.PI - Math.acos(clamp((LU * LU + LF * LF - d * d) / (2 * LU * LF), -1, 1))
    const sh = Math.acos(clamp((LU * LU + d * d - LF * LF) / (2 * LU * d), -1, 1))
    arm.upper.rotation.x = a - sh; arm.fore.rotation.x = e
    arm.grab.rotation.x = -(a - sh + e) + tilt
    const x = truck.position.x + XA, from = V(x - 0.05, 1.05, AZ + 0.25), to = V(x, PY + 0.95 * Math.cos(a - sh), AZ + 0.1 + 0.95 * Math.sin(a - sh)), dd = to.clone().sub(from)
    // the ram is the lorry's child, so it is drawn in the lorry's own frame
    from.x -= truck.position.x; to.x -= truck.position.x
    rodBetween(bar, from, from.clone().addScaledVector(dd, 0.55)); rodBetween(rod, from.clone().addScaledVector(dd, 0.45), to)
  }
  // the beam's way in the (z, y) plane: stowed over the hopper, out over the kerb and down in one sweep in front
  // of the container to the height of the pins; then, holding it, up and over to the hopper, and round as it tips
  const STOW = [0.2, 4.0], OUT = [2.6, 4.3], GRIP = [SPOT.z - FORK, SPOT.y + PIN]
  const A = [SPOT.z, SPOT.y + PIN], C = [SPOT.z, 4.3], B = [0.75, 4.5] // the pin axis: on the spot, and over the hopper
  const bez = (p, c, q, u) => { const w = 1 - u; return [w * w * p[0] + 2 * w * u * c[0] + u * u * q[0], w * w * p[1] + 2 * w * u * c[1] + u * u * q[1]] }
  const tipAt = (t) => TIP * (seg(t, ...T.tip) - seg(t, ...T.untip))
  const beamAt = (t) => {
    const out = bez(STOW, OUT, GRIP, seg(t, ...T.approach))
    const pin = bez(A, C, B, seg(t, ...T.lift) - seg(t, ...T.back)), th = tipAt(t)
    return [out[0] + (pin[0] - A[0]) + FORK * (1 - Math.cos(th)), out[1] + (pin[1] - A[1]) - FORK * Math.sin(th)]
  }
  const prongsAt = (t) => 1.13 - 0.12 * (seg(t, ...T.close) - seg(t, ...T.open))
  const holding = (t) => t >= T.close[1] && t <= T.open[0]

  // waste that slides out of the tipped container's mouth and falls into the hopper
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const waste = body(new THREE.Group(), "waste", "bag"); scene.add(waste)
  const bits = Array.from({ length: 16 }, (_, i) => { const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + rnd() * 0.06, 0), [M.white, M.light, M.mid][i % 3])); waste.add(m); return { m, d: rnd() * 0.35, dx: (rnd() - 0.5) * 1.0, dz: (rnd() - 0.5) * 0.2 } })
  const FALL = 0.5 // how long each piece takes from the container to the hopper
  const spill = [T.pour + Math.min(...bits.map((b) => b.d)), T.pour + Math.max(...bits.map((b) => b.d)) + FALL]

  const CAB_VIEW = camAt(V(-1.2, 1.8, 1.5), 19, -15, 12, 26), GRIP_VIEW = camAt(V(-0.6, 1.7, 2.4), 13, -40, 16, 28), LIFT_VIEW = camAt(V(-0.3, 3.0, 1.6), 16, -30, 18, 26)
  const camera = cameraOf([
    [0, CAB_VIEW], [1.25, CAB_VIEW], [1.8, GRIP_VIEW], [3.8, GRIP_VIEW], [4.35, LIFT_VIEW], [duration, LIFT_VIEW],
  ])
  const M4 = new THREE.Matrix4()

  function update(t) {
    // the truck comes forward (its cab leads, towards -x) and is at rest before anything else moves
    truck.position.x = START * (1 - seg(t, ...T.arrive))
    const tip = tipAt(t)
    const [z, y] = beamAt(t)
    reach(z, y, -tip)
    const half = prongsAt(t)
    arm.hooks[0].position.x = OFF - half; arm.hooks[1].position.x = OFF + half
    truck.updateMatrixWorld(true)
    // the container: on its spot, or held by its pins at the prongs' ends and turning with the fork
    if (holding(t)) M4.copy(arm.grab.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(OFF, -PIN, FORK))
    else M4.makeTranslation(SPOT.x, SPOT.y, SPOT.z)
    box.group.matrix.copy(M4); box.group.matrixWorldNeedsUpdate = true
    // past the horizontal the lid falls open and hangs
    box.lid.rotation.x = (TIP - Math.PI / 2) * smooth((tip - 1.45) / (TIP - 1.45))

    // the waste: out of the mouth along the container's own axis, then down into the hopper
    for (const b of bits) {
      const s = t - (T.pour + b.d)
      if (s < 0 || s > FALL) { b.m.visible = false; continue }
      b.m.visible = true
      const u = Math.pow(s / FALL, 1.5), w = 1 - u
      const from = V(b.dx * 0.9, 1.2, -0.25).applyMatrix4(M4), mid = V(b.dx, 1.8, -0.45).applyMatrix4(M4), to = V(SPOT.x - 0.2 + b.dx * 0.8, 2.2, 0.65 + b.dz)
      b.m.position.set(w * w * from.x + 2 * w * u * mid.x + u * u * to.x, w * w * from.y + 2 * w * u * mid.y + u * u * to.y, w * w * from.z + 2 * w * u * mid.z + u * u * to.z)
      b.m.rotation.set(u * 5, u * 3, 0)
    }

    const cam = camera(t)
    cam.anchors = {
      cab: V(truck.position.x + CAB.x0 + 1.5, 2.05, 1.37),
      grab: arm.hooks[0].localToWorld(V(-0.06, 0.1, 0)),
      container: V(0, 0.8, 0).applyMatrix4(M4),
      hopper: V(truck.position.x - 0.9, 2.72, 1.2),
    }
    return cam
  }
  const check = {
    contacts: [
      // the operator sits in the cab for the whole clip, drawn against its door
      { of: ["operator", "lorry"] },
      // the arm is mounted on the lorry's frame
      { of: ["lorry", "arm"] },
      // the prongs on the two lifting pins: from when they start to close until they have let go
      { of: ["container", "arm"], from: T.close[0], to: T.open[1] },
      // the waste starts inside the container and leaves it through its mouth
      { of: ["waste", "container"], from: spill[0], to: spill[1], inside: true },
      // and ends inside the lorry's hopper
      { of: ["waste", "lorry"], from: spill[0], to: spill[1], inside: true },
    ],
    cuts: [],
    // the waste shows inside the container, hidden by it, and is gone once below the hopper's rim
    events: [{ id: "waste", at: spill[0] }, { id: "waste", at: spill[1] }],
    free: [["waste", spill[0], spill[1]]],
    subjects: [["container"], ["arm", "container"], ["container"], ["container"]],
    people: [["operator"], [], [], []],
    anchors: { cab: "operator", grab: "arm", container: "container", hopper: "lorry" },
  }
  return { update, check }
}
