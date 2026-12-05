// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/pneumatic: the pipe. One bag (the only accent) drops into an inlet hatch (300 x 300 mm,
// STO-06), rests on the closed waste valve, goes along a buried 400 mm pipe (the Stockholm rule), is separated
// from the air in a cyclone, packed by a compactor into a container, which a swap truck takes away. The scene is
// cut on the pipe's axis. The depth band is generic and schematic (1 to 2.5 m, a manufacturer's range).
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { cityChassis } from "../../../lib/dossiers/illustrations/city-chassis.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { sack, shade, at } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 12
export const stills = [2.0, 2.9, 6.2, 11.8]
export { steps, captions, callouts, meta } from "./meta.ts"

const PX = 1.0                 // the inlet's x
const PIPE_Y = -2.3, PIPE_R = 0.2
const TX = 33.0                // the riser into the cyclone
const CONT_X = 37.2
const XT0 = 42.3, XT1 = 42.9, XT_ARR = 54
const VALVE_Y = -1.95
const START_Y = 2.45           // where the bag is let go, above the hatch
const FLOOR_Y = PIPE_Y - PIPE_R + 0.135 // the bag's centre when it lies in the pipe
const T = { drop: [0.25, 1.31], open: [2.5, 2.75], fall: [2.52, 2.82], run: [3.1, 8.5], rise: [8.5, 9.3], spin: [9.3, 10.0], sink: [10.0, 10.4] }
const SPEED = (TX - PX) / (T.run[1] - T.run[0] - 0.3) // steady, after 0.6 s of getting away

export function build(studio) {
  const { scene } = studio
  const C = cutMaterials()

  // ---- the ground, cut on the pipe's axis: earth in section, the pavement on top
  // a hatch on the cut face keeps one pitch whatever the block's size: tiles of 3 m
  const tiled = (w, h) => { const m = C.earthCut.clone(); m.map = C.earthCut.map.clone(); m.map.repeat.set(w / 3, h / 3); m.map.needsUpdate = true; return m }
  scene.add(boxAt(-4, 80, -3.6, 0, -7, 0, [C.earthCut, C.earthCut, M.pave, M.earth, tiled(84, 3.6), M.earth]))
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -3.602; shadow.receiveShadow = true; scene.add(shadow)

  // ---- the inlet post, the storage chute and the waste valve
  scene.add(boxAt(PX - 0.2, PX + 0.2, 0, 1.15, -0.4, 0, M.steel))
  scene.add(boxAt(PX - 0.17, PX + 0.17, 0.95, 1.1, -0.04, 0.0, M.void)) // the open hatch, in section
  const hatch = rbox(0.4, 0.05, 0.34, M.light, 0.02); hatch.position.set(PX + 0.16, 1.2, -0.2); hatch.rotation.z = -0.9; scene.add(hatch)
  scene.add(boxAt(PX - 0.17, PX + 0.17, VALVE_Y, 0.95, -0.04, 0.001, M.void))   // the chute
  scene.add(boxAt(PX - 0.21, PX - 0.17, VALVE_Y - 0.05, 0.95, -0.04, 0.003, M.steel))
  scene.add(boxAt(PX + 0.17, PX + 0.21, VALVE_Y - 0.05, 0.95, -0.04, 0.003, M.steel))
  const valve = new THREE.Group(); valve.position.set(PX - 0.17, VALVE_Y, 0.004); scene.add(valve)
  valve.add(at(boxAt(0, 0.34, -0.03, 0.03, -0.04, 0.0, M.dark), 0, 0, 0))
  // the buried pipe, cut on its axis: a dark bore between two steel walls
  scene.add(boxAt(PX - 0.17, TX + 0.2, PIPE_Y - PIPE_R, PIPE_Y + PIPE_R, -0.04, 0.001, M.void))
  scene.add(boxAt(PX - 0.17, TX + 0.2, PIPE_Y + PIPE_R, PIPE_Y + PIPE_R + 0.05, -0.04, 0.003, M.steel))
  scene.add(boxAt(PX - 0.17, TX + 0.2, PIPE_Y - PIPE_R - 0.05, PIPE_Y - PIPE_R, -0.04, 0.003, M.steel))
  // the depth band: generic and schematic, drawn on the cut face behind the pipe
  const band = new THREE.Mesh(new THREE.PlaneGeometry(TX - 4, 1.5), new THREE.MeshStandardMaterial({ map: C.schematic.map, transparent: true, opacity: 0.55, roughness: 0.9 }))
  band.position.set((TX + 4) / 2, -1.75, 0.002); scene.add(band)
  band.material.map = C.schematic.map.clone(); band.material.map.repeat.set((TX - 4) / 3, 1.5 / 3); band.material.map.wrapS = band.material.map.wrapT = THREE.RepeatWrapping; band.material.map.needsUpdate = true
  // the riser into the cyclone
  scene.add(boxAt(TX - 0.2, TX + 0.2, PIPE_Y - PIPE_R, 3.2, -0.04, 0.001, M.void))
  scene.add(boxAt(TX - 0.25, TX - 0.2, PIPE_Y - PIPE_R, 3.2, -0.04, 0.003, M.steel))
  scene.add(boxAt(TX + 0.2, TX + 0.25, PIPE_Y + PIPE_R, 3.2, -0.04, 0.003, M.steel))

  // ---- the terminal: a concrete shell cut open, cyclone, compactor, container
  const conc = [C.concreteCut, C.concreteCut, M.concrete, M.concrete, C.concreteCut, M.concrete]
  scene.add(boxAt(30.4, 30.9, 0, 5.4, -3.4, 0, conc))                // left wall
  scene.add(boxAt(30.4, 41.4, 5.4, 5.8, -3.4, 0, conc))              // roof
  scene.add(boxAt(30.9, 41.4, 0, 5.4, -3.4, -3.2, M.concrete))       // back wall
  scene.add(boxAt(30.4, 41.4, -0.12, 0.0, -3.4, 0, conc))            // floor slab
  const cycMat = M.mid.clone(); cycMat.side = THREE.DoubleSide
  const cyc = new THREE.Mesh(new THREE.LatheGeometry([[0.12, 0.5], [0.12, 1.5], [0.95, 1.9], [0.95, 3.5], [1.0, 3.55]].map(([r, y]) => new THREE.Vector2(r, y)), 40, Math.PI / 2, Math.PI), cycMat)
  cyc.position.set(TX + 0.9, 0.0, 0); shade(cyc); scene.add(cyc)
  const cycY = 0.5
  scene.add(boxAt(TX + 0.9 - 0.6, TX + 0.9 + 0.6, 0.0, cycY, -0.5, 0.5, M.steel))  // hopper under the cone
  scene.add(boxAt(TX + 1.3, TX + 3.7, 0.0, 0.55, -0.6, 0.6, M.steel))               // compactor body
  const ramCompactor = rbox(0.9, 0.4, 0.9, M.dark, 0.05); scene.add(ramCompactor)   // its plunger
  // the container, and the truck that takes it
  const cont = rbox(3.2, 1.6, 2.0, M.mid, 0.1); scene.add(cont)
  const contLid = rbox(3.24, 0.1, 2.04, M.light, 0.04); scene.add(contLid)
  const truck = new THREE.Group(); scene.add(truck)
  cityChassis(truck, { CAB: { x0: -4.15, x1: -2.15 }, BODY: { x0: -1.9, x1: 3.2, y0: 1.1 }, subframe: false })
  truck.add(boxAt(-1.9, 3.4, 1.0, 1.25, -1.1, 1.1, M.steel))
  truck.add(boxAt(-1.9, 3.4, 1.25, 1.4, -0.95, -0.8, M.dark)); truck.add(boxAt(-1.9, 3.4, 1.25, 1.4, 0.8, 0.95, M.dark))
  truck.add(at(rbox(0.3, 0.9, 1.9, M.dark, 0.05), 3.3, 1.7, 0)) // the hook frame
  truck.rotation.y = Math.PI

  // ---- the bag
  const bag = sack(); bag.scale.setScalar(0.45); scene.add(bag)

  // the bag's centre along its way
  const runX = (t) => { const s = clamp(t, ...T.run) - T.run[0]; return PX + SPEED * (s < 0.6 ? s * s / 1.2 : s - 0.3) }
  const bagAt = (t) => {
    if (t < T.drop[0]) return V(PX, START_Y, 0.15)
    if (t < T.drop[1]) { const u = ramp(t, ...T.drop); return V(PX, lerp(START_Y, VALVE_Y + 0.28, u * u), 0.15) }
    if (t < T.fall[0]) return V(PX, VALVE_Y + 0.28, 0.15)
    if (t < T.fall[1]) { const u = ramp(t, ...T.fall); return V(PX, lerp(VALVE_Y + 0.28, FLOOR_Y, u * u), 0.15) }
    if (t < T.run[1]) return V(runX(t), FLOOR_Y, 0.15)
    if (t < T.rise[1]) return V(TX, lerp(FLOOR_Y, 3.3, ramp(t, ...T.rise)), 0.15)
    // round the cyclone and down its cone, starting where the riser comes in
    const u = ramp(t, ...T.spin), a = Math.PI + u * Math.PI * 3, r = 0.9 * (1 - u * 0.7), k = 1 - ramp(t, ...T.sink)
    const d = ramp(t, ...T.sink)
    return V(TX + 0.9 + r * Math.cos(a) * k, t < T.sink[0] ? lerp(3.3, 1.5, u) : lerp(1.5, 0.35, d * d), 0.67 * r * Math.sin(a) * k + 0.15 * (1 - u))
  }
  // three shots: the inlet, held; a ride along the pipe with the bag; the terminal, held
  const inlet = camAt(V(1.25, -0.4, 0), 20, 10, 6), terminal = camAt(V(40.3, 1.6, 0), 60, 12, 10)
  const rideX = (t) => runX(t) + 0.45
  const ride = (t) => { const target = V(rideX(t), -1.6, 0); return { pos: target.clone().add(V(Math.sin(0.14) * 13.8, 1.2, Math.cos(0.14) * 13.8)), target, fov: 20 } }
  const blend = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), target: A.target.clone().lerp(B.target, u), fov: lerp(A.fov, B.fov, u) })
  const track = (t) => (t < 4.3 ? blend(inlet, ride(t), seg(t, 3.1, 4.3)) : blend(ride(t), terminal, seg(t, 8.3, 9.2)))

  function update(t) {
    const b = bagAt(t)
    bag.position.copy(b).sub(V(0, 0.135, 0))
    bag.visible = t < T.sink[1] // then it is in the compactor
    const open = seg(t, ...T.open) - seg(t, 4.0, 4.6)
    valve.rotation.z = -1.35 * open
    // compactor plunger: pushes the load across to the container
    const push = seg(t, 10.4, 11.2) - seg(t, 11.2, 11.8)
    ramCompactor.position.set(TX + 1.5 + 1.8 * push, 0.35, 0)
    // the truck backs up to the container, takes it and pulls forward a length, whole in the frame
    const xt = t < 10.4 ? lerp(XT_ARR, XT0, seg(t, 8.6, 10.4)) : lerp(XT0, XT1, seg(t, 10.9, 11.6))
    truck.position.set(xt, 0, 0.1)
    const load = seg(t, 10.4, 10.9)
    const cx = t < 10.4 ? CONT_X : lerp(CONT_X, xt - 1.6, load), cy = t < 10.4 ? 0.0 : t < 10.9 ? lerp(0, 1.4, load) : 1.4
    cont.position.set(cx + 0, cy + 0.8, 0.2); contLid.position.set(cx, cy + 1.65, 0.2)
    const cam = track(t)
    cam.anchors = {
      inlet: V(PX, 1.15, 0.05),
      valve: V(PX - 0.17 + 0.2 * Math.cos(1.35 * open), VALVE_Y - 0.2 * Math.sin(1.35 * open), 0.1),
      pipe: V(clamp(rideX(t) + 0.9, PX + 2, TX - 2), PIPE_Y - 0.1, 0.1),
      band: V(clamp(rideX(t) - 1.1, PX + 2, TX - 4), -1.15, 0.1),
      cyclone: V(TX + 1.6, 3.2, 0.05),
      truck: V(xt + 3.1, 2.1, 1.25),
    }
    return cam
  }
  return { update }
}
