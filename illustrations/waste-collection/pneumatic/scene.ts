// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/pneumatic: the pipe. One bag (the only accent) drops into an inlet hatch (300 x 300 mm,
// STO-06), rests on the closed waste valve, goes along a buried 400 mm pipe (the Stockholm rule), is separated
// from the air in a cyclone, packed by a compactor into a container, which a swap truck takes away. The scene is
// cut on the pipe's axis: the chute, the pipe and the riser are a channel in the cut face, and the bag travels
// in it. The depth band is generic and schematic (1 to 2.5 m, a manufacturer's range).
import { THREE, M, cutMaterials, rbox, boxAt, cyl, rodBetween } from "../../../lib/dossiers/illustrations/studio.ts"
import { cityChassis } from "../../../lib/dossiers/illustrations/city-chassis.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt, cameraOf } from "../../../lib/dossiers/illustrations/motion.ts"
import { sack, shade, at, liveRam } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body, hollow } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 13.6
export const stills = [1.27, 2.22, 4.65, 13.35]
export { steps, captions, callouts, meta } from "./meta.ts"

const PX = 1.0                 // the inlet's x
const C0 = PX - 0.17, C1 = PX + 0.17 // the chute's two walls
const PIPE_Y = -2.3, PIPE_R = 0.2
const BORE = 0.26              // how deep the channel is cut into the face
const TX = 33.0                // the riser into the cyclone
const DOCK = 1.4               // the loading dock: the compactor and the container stand at the truck's bed height
const CYC_X = TX + 0.9         // the cyclone's axis
const CH0 = TX + 0.27, CH1 = 36.0 // the compactor's chamber; the container docks at its end
const DOCK_END = 39.25
const XT_ARR = 54, XT = 43.0  // the truck: where it comes from, and backed up to the dock
const VALVE_Y = -1.9
const BAG_R = 0.117            // the bag's half width; its origin is its base
const BAG_Z = -0.11            // on the pipe's axis, inside the channel
const FLOOR_Y = PIPE_Y - PIPE_R // the pipe's floor, which the bag slides on
const T = {
  fall: [0, 1.0], open: [1.52, 1.8], drop: [1.6, 1.95], shut: [2.8, 3.2], run: [2.47, 4.3], crawl: [4.2, 5.0], on: [4.9, 6.4],
  rise: [6.4, 7.4], spin: [7.4, 8.6], sink: [8.6, 9.05], back_up: [6.0, 7.8],
  push: [9.1, 10.1], back: [10.1, 10.85], door: [10.4, 10.85], pan: [10.85, 11.8], cable: [11.0, 11.8], winch: [11.8, 13.1],
}
const D_CRAWL = 0.36
const MID_X = 16.75            // where the bag is slowed to be looked at, half-way along the pipe
// a steady pace, eased over its ends
const pace = (u, e = 0.25) => (u < e ? u * u / (2 * e) : u > 1 - e ? 1 - e - (1 - u) * (1 - u) / (2 * e) : u - e / 2) / (1 - e)
// A fall from y0 to y1 over [t0, t1]: it gathers speed, and is cushioned over the last `soft` seconds.
const fall = (t, t0, t1, y0, y1, soft) => {
  const s = clamp(t - t0, 0, t1 - t0), run = t1 - t0 - soft, peak = 2 * (y0 - y1) / (t1 - t0)
  return s < run ? y0 - 0.5 * (peak / run) * s * s : y1 + 0.5 * (peak / soft) * (t1 - t0 - s) * (t1 - t0 - s)
}

export function build(studio) {
  const { scene } = studio
  const C = cutMaterials()

  // ---- the ground, cut on the pipe's axis: earth in section, the pavement on top. The cut face is a slab with
  // the chute, the pipe and the riser left out of it, so they are a real channel, dark at its back.
  // a hatch on the cut face keeps one pitch whatever the piece's size and place: tiles of 3 m
  const tiled = (x0, x1, y0, y1) => { const m = C.earthCut.clone(); m.map = C.earthCut.map.clone(); m.map.repeat.set((x1 - x0) / 3, (y1 - y0) / 3); m.map.offset.set(x0 / 3, y0 / 3); m.map.needsUpdate = true; return m }
  const X0 = -4, X1 = 80, Y0 = -3.6
  scene.add(boxAt(X0, X1, Y0, 0, -7, -BORE, [C.earthCut, C.earthCut, M.pave, M.earth, M.void, M.earth]))
  const slab = (x0, x1, y0, y1, faces) => scene.add(boxAt(x0, x1, y0, y1, -BORE, 0, [faces[0], faces[1], faces[2], faces[3], tiled(x0, x1, y0, y1), M.earth]))
  slab(X0, C0, Y0, 0, [M.void, C.earthCut, M.pave, M.earth])                                     // left of the chute
  slab(C0, X1, Y0, FLOOR_Y, [C.earthCut, M.void, M.void, M.earth])                                // under the pipe
  slab(C1, TX - 0.2, PIPE_Y + PIPE_R, 0, [M.void, M.void, M.pave, M.void])                        // over the pipe
  slab(TX + 0.2, X1, FLOOR_Y, 0, [C.earthCut, M.void, M.pave, M.earth])                           // right of the riser
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = Y0 - 0.002; shadow.receiveShadow = true; scene.add(shadow)

  // ---- the inlet post, cut like the ground: a back, two cheeks, the hatch lid open above them
  const post = body(new THREE.Group(), "inlet", "prop"); scene.add(post)
  post.add(boxAt(PX - 0.2, PX + 0.2, 0, 1.15, -0.4, -BORE, [M.steel, M.steel, M.steel, M.steel, M.void, M.steel]))
  post.add(boxAt(PX - 0.2, C0, 0, 1.15, -BORE, 0, M.steel)); post.add(boxAt(C1, PX + 0.2, 0, 1.15, -BORE, 0, M.steel))
  const hatch = rbox(0.4, 0.05, 0.34, M.light, 0.02); hatch.position.set(PX + 0.3, 1.27, -0.2); hatch.rotation.z = 0.9; post.add(hatch)
  // the waste valve: a flap across the chute, hinged on its left wall
  const valve = body(new THREE.Group(), "valve", "part"); valve.position.set(C0, VALVE_Y, 0); scene.add(valve)
  valve.add(boxAt(0, 0.33, -0.025, 0.025, -BORE + 0.02, -0.005, M.light))
  // the steel of the chute, the pipe and the riser, where the cut goes through it
  const pipe = body(new THREE.Group(), "pipe", "part"); scene.add(pipe)
  const wall = (x0, x1, y0, y1) => pipe.add(boxAt(x0, x1, y0, y1, -0.04, 0.003, M.steel))
  wall(C0 - 0.05, C0, FLOOR_Y - 0.05, 0); wall(C1, C1 + 0.05, PIPE_Y + PIPE_R, 0)                  // the chute
  wall(C1, TX - 0.2, PIPE_Y + PIPE_R, PIPE_Y + PIPE_R + 0.05); wall(C0 - 0.05, TX + 0.25, FLOOR_Y - 0.05, FLOOR_Y) // the pipe
  wall(TX - 0.25, TX - 0.2, PIPE_Y + PIPE_R, 0); wall(TX + 0.2, TX + 0.25, FLOOR_Y, 0)            // the riser, in the ground
  // the depth band: generic and schematic, drawn on the cut face over the pipe, not across its bore
  const BAND0 = 4, BAND1 = TX - 0.3, BAND_Y0 = PIPE_Y + PIPE_R + 0.05, BAND_Y1 = -1.0
  const band = new THREE.Mesh(new THREE.PlaneGeometry(BAND1 - BAND0, BAND_Y1 - BAND_Y0), new THREE.MeshStandardMaterial({ map: C.schematic.map, transparent: true, opacity: 0.55, roughness: 0.9 }))
  band.position.set((BAND0 + BAND1) / 2, (BAND_Y0 + BAND_Y1) / 2, 0.002); scene.add(band)
  band.material.map = C.schematic.map.clone(); band.material.map.repeat.set((BAND1 - BAND0) / 3, (BAND_Y1 - BAND_Y0) / 3); band.material.map.wrapS = band.material.map.wrapT = THREE.RepeatWrapping; band.material.map.needsUpdate = true

  // ---- the terminal: a concrete shell cut open, the riser, the cyclone, the compactor on its dock, the container
  const conc = [C.concreteCut, C.concreteCut, M.concrete, M.concrete, C.concreteCut, M.concrete]
  scene.add(boxAt(30.4, 30.9, 0, 5.4, -3.4, 0, conc))                // left wall
  scene.add(boxAt(30.4, 41.4, 5.4, 5.8, -3.4, 0, conc))              // roof
  scene.add(boxAt(30.9, 41.4, 0, 5.4, -3.4, -3.2, M.concrete))       // back wall
  scene.add(boxAt(30.4, 41.4, -0.12, 0.0, -3.4, -BORE, M.concrete))  // floor slab, behind the riser
  scene.add(boxAt(30.4, TX - 0.25, -0.12, 0.0, -BORE, 0, conc))      // and beside it, to the cut
  scene.add(boxAt(TX + 0.25, 41.4, -0.12, 0.0, -BORE, 0, conc))
  // the riser above the floor: a duct cut on its axis, like the pipe
  const RISE_TOP = DOCK + 3.0
  pipe.add(boxAt(TX - 0.25, TX + 0.25, 0, RISE_TOP, -BORE - 0.04, -BORE, [M.steel, M.steel, M.steel, M.steel, M.void, M.steel]))
  pipe.add(boxAt(TX - 0.25, TX - 0.2, 0, RISE_TOP, -BORE, 0, M.steel)); pipe.add(boxAt(TX + 0.2, TX + 0.25, 0, RISE_TOP, -BORE, 0, M.steel))
  scene.add(boxAt(CH0, DOCK_END, 0, DOCK, -2.6, 0, [M.concrete, M.concrete, M.concrete, M.concrete, C.concreteCut, M.concrete])) // the dock, cut with the rest
  const cycMat = M.mid.clone(); cycMat.side = THREE.DoubleSide
  const cyc = new THREE.Mesh(new THREE.LatheGeometry([[0.12, 0.5], [0.12, 1.5], [0.95, 1.9], [0.95, 3.5], [1.0, 3.55]].map(([r, y]) => new THREE.Vector2(r, y)), 40, Math.PI / 2, Math.PI), cycMat)
  cyc.position.set(CYC_X, DOCK, 0); shade(cyc); scene.add(cyc)
  // the cyclone is a half shell cut on its axis: its box is the chamber the bag spins in
  body(hollow(cyc), "cyclone", "part")
  // the compactor, cut open at the front: a trough under the cyclone, its plunger and the ram that drives it
  const TROUGH = DOCK + 0.1
  scene.add(boxAt(CH0, CH1, DOCK, TROUGH, -0.6, 0, M.steel))
  scene.add(boxAt(CH0, CH1, TROUGH, DOCK + 0.6, -0.6, -0.5, M.steel))
  scene.add(boxAt(CH0, CH0 + 0.06, TROUGH, DOCK + 0.6, -0.5, 0, M.steel))
  const PLUNGER_Z = -0.27
  const plunger = body(rbox(0.4, 0.5, 0.45, M.dark, 0.05), "plunger", "part"); scene.add(plunger)
  const ramGroup = new THREE.Group(); scene.add(ramGroup)
  const ram = liveRam(ramGroup, 0.06)
  // the container, cut on the same plane as the rest: a floor, a back, two ends (the one at the compactor open
  // below, with a door hinged over the opening), a lid; and the load already packed into it
  const cont = body(new THREE.Group(), "container", "container"); scene.add(cont)
  cont.add(boxAt(0, 3.2, 0, 0.1, -1, 1, M.mid)); cont.add(boxAt(0, 3.2, 0.1, 1.6, -1, -0.9, M.mid))
  cont.add(boxAt(3.1, 3.2, 0.1, 1.6, -0.9, 1, M.mid)); cont.add(boxAt(0, 0.1, 0.72, 1.6, -0.9, 1, M.mid))
  cont.add(at(rbox(3.24, 0.1, 2.04, M.light, 0.04), 1.6, 1.65, 0))
  // The load is one block drawn twice in one place: part of the container until the door is shut on it, and from
  // then the thing that moves, when the truck takes it.
  const stock = rbox(2.5, 1.1, 1.8, M.accentLight, 0.12); stock.position.set(1.55, 0.66, 0.05); cont.add(stock)
  const load = body(rbox(2.5, 1.1, 1.8, M.accentLight, 0.12), "load", "bag"); load.position.copy(stock.position); cont.add(load)
  const door = body(new THREE.Group(), "door", "part"); door.position.set(0, 0.72, 0); cont.add(door)
  door.add(boxAt(-0.06, 0, -0.62, 0, -0.9, 0.98, M.light))
  const LOAD_X = 0.3 - BAG_R - 0.015 // where the bag ends, against the load, from the container's end
  const truck = body(new THREE.Group(), "truck", "vehicle"); scene.add(truck)
  cityChassis(truck, { CAB: { x0: -4.15, x1: -2.15 }, BODY: { x0: -1.9, x1: 3.2, y0: 1.1 }, subframe: false })
  truck.add(boxAt(-1.9, 3.4, 1.0, 1.25, -1.1, 1.1, M.steel))
  truck.add(boxAt(-1.9, 3.4, 1.25, 1.4, -0.95, -0.8, M.dark)); truck.add(boxAt(-1.9, 3.4, 1.25, 1.4, 0.8, 0.95, M.dark))
  truck.add(at(rbox(0.3, 0.9, 1.9, M.dark, 0.05), 0, 1.85, 0)) // the headboard the container is drawn up to
  const cable = cyl(0.02, 0.02, 1, M.dark, 8); truck.add(cable)   // the winch cable
  const CONT_Z = -1.0, TRUCK_Z = -1.1 // the container's open side is on the cut; the truck stands just behind it
  truck.rotation.y = Math.PI
  const HEAD = 0.15 // the headboard's face, from the truck's origin towards the dock

  // ---- the bag
  const bag = body(sack(), "bag", "bag"); bag.scale.setScalar(0.45); scene.add(bag)

  // the bag's base along its way
  const D_RUN = MID_X - PX, D_ON = TX - MID_X - D_CRAWL
  const runX = (t) => PX + D_RUN * seg(t, ...T.run) + D_CRAWL * ramp(t, ...T.crawl) + D_ON * seg(t, ...T.on)
  const REST_X = CYC_X // where it lands in the trough
  const plungerAt = (t) => CH0 + 0.28 + (CH1 + LOAD_X - BAG_R - 0.01 - 0.2 - (CH0 + 0.28)) * (seg(t, ...T.push) - seg(t, ...T.back))
  const contAt = (t) => lerp(CH1, XT - HEAD - 3.2, pace(ramp(t, ...T.winch)))
  const bagAt = (t) => {
    if (t < T.drop[0]) return V(PX, fall(t, ...T.fall, 2.6, VALVE_Y + 0.025, 0.18), BAG_Z)
    if (t < T.run[0]) return V(PX, fall(t, ...T.drop, VALVE_Y + 0.025, FLOOR_Y, 0.1), BAG_Z)
    if (t < T.rise[0]) return V(runX(t), FLOOR_Y, BAG_Z)
    if (t < T.spin[0]) return V(TX, lerp(FLOOR_Y, DOCK + 3.3 - BAG_R, seg(t, ...T.rise)), BAG_Z)
    if (t < T.sink[0]) { // once round the cyclone and down its cone, starting where the riser comes in
      const u = pace(ramp(t, ...T.spin)), a = Math.PI + u * Math.PI * 2, r = 0.9 * (1 - u * u * u)
      return V(CYC_X + r * Math.cos(a), DOCK + 3.3 - 1.8 * u - BAG_R, r * Math.sin(a) + BAG_Z)
    }
    if (t < T.push[0]) return V(REST_X, fall(t, ...T.sink, DOCK + 1.5 - BAG_R, TROUGH, 0.14), BAG_Z)
    // pushed along the trough by the plunger into the container, then away with it
    const pushed = Math.max(REST_X, plungerAt(t) + 0.2 + BAG_R + 0.01)
    return V(Math.max(pushed, t < T.back[0] ? 0 : contAt(t) + LOAD_X), TROUGH, BAG_Z)
  }
  // four held shots, all square on to the cut: the inlet; a length of pipe half-way, where the bag is slowed; the
  // cyclone and the compactor (reached by following the bag to the foot of the riser and up it); the whole
  // terminal, with the truck
  const inlet = camAt(V(1.25, -0.4, 0), 20, 10, 6), foot = camAt(V(34.4, -0.9, 0), 15.5, 10, 6), close = camAt(V(34.88, 3.0, 0), 15.5, 10, 6), wide = camAt(V(40.1, 2.4, 0), 62, 10, 6)
  const midAt = V(MID_X + 0.3, -1.6, 0), mid = { pos: midAt.clone().add(V(Math.sin(0.14) * 13.8, 1.2, Math.cos(0.14) * 13.8)), target: midAt, fov: 20 }
  const camera = cameraOf([[0, inlet], [2.55, inlet], [4.35, mid], [4.95, mid], [6.4, foot], [7.3, close], [T.pan[0], close], [T.pan[1], wide], [duration, wide]])

  function update(t) {
    bag.position.copy(bagAt(t))
    const open = seg(t, ...T.open) - seg(t, ...T.shut)
    valve.rotation.z = -1.35 * open
    // the plunger pushes the bag along the trough into the container, and draws back
    const px = plungerAt(t)
    plunger.position.set(px, TROUGH + 0.255, PLUNGER_Z)
    ram(V(CH0 + 0.06, TROUGH + 0.25, PLUNGER_Z), V(px - 0.2, TROUGH + 0.25, PLUNGER_Z))
    // the truck backs up to the dock and stops; its cable is run out to the container and winds it onto the bed
    const xt = lerp(XT_ARR, XT, seg(t, ...T.back_up))
    truck.position.set(xt, 0, TRUCK_Z)
    const cx = contAt(t)
    cont.position.set(cx, DOCK, CONT_Z)
    // the door stands up against the end while the plunger works, and swings down shut before the truck pulls
    door.rotation.z = -Math.PI * (1 - seg(t, ...T.door))
    stock.visible = t < T.door[1]; load.visible = !stock.visible
    const reach = (xt - HEAD - (cx + 3.2)) * seg(t, ...T.cable)
    cable.visible = reach > 0.02
    if (cable.visible) rodBetween(cable, V(HEAD, DOCK + 0.5, TRUCK_Z - CONT_Z), V(HEAD + reach, DOCK + 0.5, TRUCK_Z - CONT_Z))
    const cam = camera(t)
    cam.anchors = {
      inlet: V(PX, 1.15, 0),
      valve: V(C0 + 0.17 * Math.cos(1.35 * open), VALVE_Y - 0.17 * Math.sin(1.35 * open), 0),
      pipe: V(MID_X + 1.4, PIPE_Y + PIPE_R + 0.025, 0.004),
      band: V(MID_X - 0.6, -1.2, 0.004),
      cyclone: V(CYC_X + 0.67, DOCK + 3.0, -0.67),
      truck: V(xt + 3.1, 2.1, TRUCK_Z + 1.25),
    }
    return cam
  }
  // What the continuity check may take as meant.
  const check = {
    contacts: [
      { of: ["bag", "valve"], from: T.fall[1] - 0.2, to: T.drop[1] },            // it lands on the flap, and slides off it as it opens
      { of: ["bag", "pipe"], from: T.drop[0], to: T.spin[0], inside: true },     // in the pipe and the riser
      { of: ["bag", "plunger"], from: T.push[0], to: T.back[1] },                // the plunger pushes it
      { of: ["bag", "container"], from: T.push[0], inside: true },               // packed into the container
      { of: ["bag", "load"], from: T.push[0] },                                  // against the load
      { of: ["door", "container"] },                                             // hinged on it
      { of: ["load", "container"], inside: true },                               // the load is in the container
      { of: ["load", "truck"], from: T.winch[0] },                               // and is carried with it
      { of: ["container", "truck"], from: T.winch[0] },                          // drawn onto the bed and carried
    ],
    cuts: [],
    events: [{ id: "load", at: T.door[1], seen: true }],                          // the same block, counted as the moving load once the door is shut on it
    free: [["bag", T.fall[0], T.fall[1]], ["bag", T.drop[0], T.drop[1]], ["bag", T.rise[0], T.sink[1]]], // falling; blown up the riser and round the cyclone
    subjects: [["bag"], ["bag"], ["bag"], ["load"]],
    people: [[], [], [], []],
    anchors: { inlet: "inlet", valve: "valve", pipe: "pipe", band: null, cyclone: "cyclone", truck: "truck" }, // the band is drawn on the cut face
  }
  return { update, check }
}
