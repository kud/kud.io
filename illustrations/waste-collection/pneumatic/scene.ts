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
export const stills = [2.0, 3.2, 6.2, 10.8]
export { steps, captions, callouts, meta } from "./meta.ts"

const PX = 1.0                 // the inlet's x
const PIPE_Y = -2.3, PIPE_R = 0.2
const TX = 33.0                // the riser into the cyclone
const CONT_X = 37.2
const XT0 = 42.8, XT1 = 66, XT_ARR = 60
const VALVE_Y = -1.95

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
  const bagAt = (t) => {
    if (t < 0.25) return V(PX, 3.0, 0.15)
    if (t < 1.15) { const s = t - 0.25; return V(PX, 3.0 - 0.5 * 9.81 * s * s * 0.75, 0.15) }
    if (t < 2.5) return V(PX, VALVE_Y + 0.28, 0.15)
    if (t < 3.1) { const u = seg(t, 2.5, 3.1); return V(PX + 0.3 * u, lerp(VALVE_Y + 0.28, PIPE_Y + 0.16, u * u), 0.15) }
    if (t < 3.4) return V(PX + 0.3 + (t - 3.1) * 2, PIPE_Y + 0.16, 0.15)
    if (t < 8.5) { const u = ramp(t, 3.4, 8.5); return V(lerp(PX + 0.9, TX, u), PIPE_Y + 0.16, 0.15) }
    if (t < 9.3) { const u = seg(t, 8.5, 9.3); return V(TX, lerp(PIPE_Y + 0.16, 3.3, u), 0.15) }
    if (t < 10.0) { const u = ramp(t, 9.3, 10.0), a = u * Math.PI * 3; return V(TX + 0.9 + 0.7 * Math.cos(a) * (1 - u * 0.7), lerp(3.2, 1.5, u), 0.6 * Math.sin(a) * (1 - u * 0.7)) }
    if (t < 10.4) { const u = ramp(t, 10.0, 10.4); return V(lerp(TX + 0.9, TX + 0.9, u), lerp(1.5, 0.35, u * u), 0.0) }
    return V(TX + 0.9 + 1.9 * seg(t, 10.4, 11.2), 0.35, 0.0)
  }
  const camera = cameraOf([
    [0, camAt(V(1.25, -0.4, 0), 20, 10, 6)], [2.8, camAt(V(1.25, -0.4, 0), 20, 10, 6)],
    [4.2, camAt(V(7, -1.6, 0), 14, 8, 5)], [8.0, camAt(V(TX - 3, -1.6, 0), 14, 8, 5)],
    [9.0, camAt(V(TX + 4, 2.0, 0), 38, 12, 10)], [12, camAt(V(39.5, 2.2, 0), 40, 12, 10)],
  ])
  // during the run the camera rides with the bag at a steady pace
  const track = (t) => { const c = camera(t); if (t >= 4.0 && t < 8.5) { const b = bagAt(t); const u = ramp(t, 4.0, 8.5); c.target = V(lerp(7, TX - 3, u), -1.6, 0); c.pos = c.target.clone().add(V(Math.sin(0.14) * 13.8, 1.2, Math.cos(0.14) * 13.8)); void b } return c }

  function update(t) {
    const b = bagAt(t)
    bag.position.copy(b).sub(V(0, 0.135, 0))
    bag.rotation.set(0, 0, t > 3.4 && t < 8.5 ? 0 : 0)
    bag.visible = t < 10.5 || t >= 10.5
    if (t >= 11.2) bag.visible = false // inside the container
    valve.rotation.z = -1.35 * seg(t, 2.5, 3.0) * (t < 4.0 ? 1 : 1 - seg(t, 4.0, 4.6))
    // compactor plunger: pushes the load across to the container
    const push = seg(t, 10.4, 11.2) - seg(t, 11.2, 11.8)
    ramCompactor.position.set(TX + 1.5 + 1.8 * push, 0.35, 0)
    // the truck backs up to the container, takes it and drives away
    let xt = t < 9.0 ? XT_ARR : t < 10.4 ? lerp(XT_ARR, XT0, seg(t, 9.0, 10.4)) : t < 10.9 ? XT0 : lerp(XT0, XT1, seg(t, 10.9, 12))
    truck.position.set(xt, 0, 0.1)
    const load = seg(t, 10.4, 10.9)
    const cx = t < 10.4 ? CONT_X : lerp(CONT_X, xt - 1.6, load), cy = t < 10.4 ? 0.0 : t < 10.9 ? lerp(0, 1.4, load) : 1.4
    cont.position.set(cx + 0, cy + 0.8, 0.2); contLid.position.set(cx, cy + 1.65, 0.2)
    const cam = track(t)
    const pipeX = clamp(b.x, PX + 1.2, TX - 0.5)
    cam.anchors = {
      inlet: V(PX, 1.15, 0.05),
      valve: V(PX + 0.2, VALVE_Y, 0.1),
      pipe: V(clamp(lerp(7, TX - 3, ramp(t, 4.0, 8.5)) + 1.2, PX + 2, TX - 2), PIPE_Y - 0.1, 0.1),
      band: V(clamp(lerp(7, TX - 3, ramp(t, 4.0, 8.5)) - 1.6, PX + 2, TX - 4), -1.15, 0.1),
      cyclone: V(TX + 1.6, 3.2, 0.05),
      truck: V(xt - 1.2, 2.0, 1.1),
    }
    void pipeX
    return cam
  }
  return { update }
}
