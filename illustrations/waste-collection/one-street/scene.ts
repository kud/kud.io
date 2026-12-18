// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/one-street: the same street under every system, as small multiples seen from above at one
// scale: London household, Paris, a side loader, underground containers, the pipe, and the trade case. Each panel
// draws what the system costs a street: the truck's dwell blocks (a band on the carriageway per stop, drawn out
// behind the standing truck, its length the time the truck stands there), the crew's walking trails to the bins
// on the pavement, and the lane a stopped truck closes. A published time (side loader about 60 s a point, SAO-15;
// New York about 1 min, NYC-13; the crane about 5 min, AMS-03) is drawn solid; every other stop is hatched, "not
// published". Nothing is estimated. The trade case is two streets with the same three customers: three carriers
// stop on the first, one after the other; one truck serves all three on the second.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, camAt } from "../../../lib/dossiers/illustrations/motion.ts"
import { shade, at } from "../../../lib/dossiers/illustrations/vehicles.ts"
import { body } from "../../../lib/dossiers/illustrations/bodies.ts"

export const duration = 14.6
export const stills = [1.3, 3.4, 7.1, 14.3]
export { steps, captions, callouts, meta } from "./meta.ts"

const SCALE_M_PER_MIN = 3 // a published minute is 3 m of band
const STREET_LEN = 50
// The plan runs at a compressed time scale: the crane's five minutes last three seconds, about a hundredfold. A
// proxy truck that crosses 15 m between two stops in a second is therefore not a truck at 15 m/s, and the pace a
// real vehicle is held to does not apply; this is the most a proxy moves here, with a margin.
const PLAN_SPEED = 30
const NOSE = 4.15, TAIL = 5.1, GAP = 0.2 // a proxy truck about its origin, and the gap between its tail and its band

export function build(studio) {
  const { scene } = studio
  const C = cutMaterials()
  const sch = C.schematic
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.62; shadow.receiveShadow = true; scene.add(shadow)
  // the plinth: one block of ground, cut at its edges, that every street ends on and no truck leaves
  const PX0 = -1.6, PX1 = 64, PZ0 = -6.4, PZ1 = 78
  scene.add(boxAt(PX0, PX1, -0.6, 0, PZ0, PZ1, [C.earthCut, C.earthCut, M.earth, M.earth, C.earthCut, M.earth]))

  // ---- a street: pavement, carriageway, pavement, 50 m long along z (z = 50 is the entrance, at the bottom of the frame)
  const street = (x0, len = STREET_LEN) => {
    scene.add(boxAt(x0, x0 + 2.4, 0, 0.18, 0, len, M.pave))
    scene.add(boxAt(x0 + 2.4, x0 + 9.6, 0, 0.02, 0, len, M.road))
    scene.add(boxAt(x0 + 9.6, x0 + 12, 0, 0.18, 0, len, M.pave))
    for (let z = 2; z < len - 2; z += 4) scene.add(boxAt(x0 + 5.95, x0 + 6.05, 0.02, 0.025, z, z + 2, M.white))
  }
  // a small proxy truck, cab at -x, drawn to scale (10 m); turned to run along -z on the five streets
  const miniTruck = ({ body: len = 5.2, h = 2.9, crane = false, side = false } = {}) => {
    const g = new THREE.Group()
    g.add(boxAt(-4.0, 5.1, 0.35, 0.9, -1.1, 1.1, M.dark))
    g.add(shade(at(rbox(2.0, 2.6, 2.4, M.white, 0.2, 3), -3.1, 1.9, 0)))
    g.add(shade(at(rbox(0.05, 1.1, 2.0, M.glass, 0.03), -4.05, 2.3, 0)))
    g.add(shade(at(rbox(len, h, 2.5, M.white, 0.14, 3), 1.0 + (7.3 - len) / 2 - 0.3, 0.9 + h / 2, 0)))
    if (crane) g.add(shade(at(rbox(4.6, 0.3, 0.4, M.light, 0.06), 1.4, 4.2, 0)))
    if (side) g.add(shade(at(rbox(0.5, 2.8, 0.3, M.light, 0.06), -1.2, 2.6, -1.5)))   // the arm, on the kerb side
    for (const x of [-3.25, 1.75, 3.1]) for (const z of [-1.1, 1.1]) { const w = cyl(0.52, 0.52, 0.3, M.dark, 18); w.rotation.x = Math.PI / 2; g.add(shade(at(w, x, 0.52, z))) }
    return g
  }

  // ---- what moves
  // A box whose own origin is the world origin of its numbers, so that it can be placed and stretched from one end.
  const strip = (...a) => { const m = boxAt(...a); m.geometry.translate(m.position.x, m.position.y, m.position.z); m.position.set(0, 0, 0); return shade(m) }
  // A truck's way: [[place, time], ...]; it stands at each place until the next leg begins and eases along a leg.
  const along = (legs, t) => {
    let p = legs[0][0]
    for (const [from, to, t0, t1] of legs) { if (t >= t1) p = to; else if (t > t0) p = lerp(from, to, mj((t - t0) / (t1 - t0))) }
    return p
  }
  const trucks = []
  const addTruck = (id, mesh, place, legs) => { scene.add(body(mesh, id, "vehicle", { speed: PLAN_SPEED })); trucks.push({ id, mesh, place, legs }) }
  // A dwell band: painted on the carriageway from the standing truck's tail backwards, as long as the stop lasts;
  // accent where the time is published, hatched where it is not. It is paint, a centimetre thick, there from the start at no length.
  const bands = []
  const addBand = (id, x, z, len, published, t0, t1, alongX = false) => {
    const m = alongX ? strip(-1, 0, 0.02, 0.035, -1.7, 1.7, published ? M.accent : sch) : strip(-1.7, 1.7, 0.02, 0.035, 0, 1, published ? M.accent : sch)
    m.position.set(x, 0, z); scene.add(body(m, id, "prop")); bands.push({ id, m, t0, t1, len, alongX, published })
  }
  // A walking trail: drawn out from the truck's side to the bins as the crew goes.
  const trails = []
  const addTrail = (x0, x1, z, t0, t1) => { const m = strip(0, 1, 0.02, 0.04, -0.09, 0.09, M.steel); m.position.set(x0, 0, z); scene.add(m); trails.push({ m, len: x1 - x0, t0, t1 }) }

  // The five streets. A truck starts at the entrance, in its lane, and ends at the far end; the stops of the four
  // systems fall in the same beats, so there are moments when every truck stands.
  const START = 43, END = 4.6, LANE = 7.4, KERB = LANE + 1.3
  const BEATS = [[0.9, 1.6], [2.75, 3.45], [4.6, 5.3], [6.45, 7.15], [8.3, 9.0]]   // when a truck that stops often stands
  const streetTruck = (id, x0, mesh, stops, start = START) => {
    const legs = []
    let from = start, t = 0.1
    for (const [z, a, b] of stops) { legs.push([from, z, t, a]); from = z; t = b }
    if (from > END + 4) legs.push([from, END, t, t + 0.9])
    mesh.rotation.y = -Math.PI / 2
    addTruck(id, mesh, (p) => mesh.position.set(x0 + LANE, 0, p), legs)
  }
  const often = (zs) => zs.map((z, i) => [z, ...BEATS[i]])
  // P0: London household. The crew fetches the bins; every stop is hatched (nothing published).
  {
    const x0 = 0; street(x0)
    const stops = often([38, 30.5, 23, 15.5, 8])
    streetTruck("truck-london", x0, miniTruck({ body: 5.2 }), stops)
    for (const [i, [z, a, b]] of stops.entries()) { addBand(`band-london-${i + 1}`, x0 + LANE, z + TAIL + GAP, 5.5, false, a, b); addTrail(x0 + KERB, x0 + 10.6, z + 3.2, a, a + 0.4); scene.add(at(rbox(0.7, 0.9, 0.7, M.mid, 0.08), x0 + 11.0, 0.65, z + 3.2)) }
  }
  // P1: Paris. Bins at the kerb, the crew rides the rear step; hatched.
  {
    const x0 = 12.6; street(x0)
    const stops = often([38, 28.5, 19, 9.5])
    streetTruck("truck-paris", x0, miniTruck({ body: 5.2 }), stops)
    for (const [i, [z, a, b]] of stops.entries()) { addBand(`band-paris-${i + 1}`, x0 + LANE, z + TAIL + GAP, 5.5, false, a, b); addTrail(x0 + KERB, x0 + 9.9, z + 4.4, a, a + 0.3); for (const k of [0, 1]) scene.add(at(rbox(0.6, 0.9, 0.6, M.mid, 0.08), x0 + 10.25, 0.65, z + 3.8 + k * 1.2)) }
  }
  // P2: the side loader. About a minute a point (SAO-15): a solid band of 3 m, a fifth of the crane's five minutes
  // in length and in time; the operator stays in the cab.
  {
    const x0 = 25.2; street(x0)
    const stops = often([38, 28.5, 19, 9.5])
    streetTruck("truck-side", x0, miniTruck({ body: 6.2, h: 3.4, side: true }), stops)
    for (const [i, [z, a]] of stops.entries()) { addBand(`band-side-${i + 1}`, x0 + LANE, z + TAIL + GAP, SCALE_M_PER_MIN * 1.0, true, a, a + 0.6); scene.add(at(rbox(1.2, 1.2, 1.2, M.mid, 0.1), x0 + 10.6, 0.8, z + 1.2)) }
  }
  // P3: underground containers (Amsterdam): the crane stands about 5 minutes (AMS-03): a solid band of 15 m, one stop a block.
  {
    const x0 = 37.8; street(x0)
    const stops = [[29, 0.9, 3.9], [8, 5.6, 8.6]]
    streetTruck("truck-underground", x0, miniTruck({ body: 5.2, crane: true }), stops, 34)
    for (const [i, [z, a, b]] of stops.entries()) { addBand(`band-underground-${i + 1}`, x0 + LANE, z + TAIL + GAP, SCALE_M_PER_MIN * 5.0, true, a, b); scene.add(at(cyl(0.7, 0.7, 0.2, M.steel, 20), x0 + 10.6, 0.28, z)) }
  }
  // P4: the pipe. No truck in the street: inlets on the pavement, the pipe under the carriageway as a dashed line.
  {
    const x0 = 50.4; street(x0)
    for (const z of [40, 30, 20, 10]) scene.add(at(rbox(0.5, 1.1, 0.5, M.steel, 0.06), x0 + 1.4, 0.75, z))
    for (let z = 1; z < 49; z += 2.4) scene.add(boxAt(x0 + 5.8, x0 + 6.2, 0.03, 0.08, z, z + 1.2, M.dark))
  }

  // Trade: two streets across the bottom, from one edge of the plinth to the other, with the same three customers.
  // On the first, three carriers each drive up to their own customer, one after the other; on the second, one
  // truck of a zone or a public round serves all three in one pass.
  const CUSTOMERS = [26, 40, 54], T_HOP = 1.4, T_DWELL = 0.6, T0 = 9.1
  const tradeStreet = (z0) => {
    scene.add(boxAt(PX0, PX1, 0, 0.18, z0, z0 + 2.4, M.pave)); scene.add(boxAt(PX0, PX1, 0, 0.02, z0 + 2.4, z0 + 8.4, M.road)); scene.add(boxAt(PX0, PX1, 0, 0.18, z0 + 8.4, z0 + 10.8, M.pave))
    for (let x = 0; x < PX1 - 2; x += 4) scene.add(boxAt(x, x + 2, 0.02, 0.025, z0 + 5.35, z0 + 5.45, M.white))
    for (const x of CUSTOMERS) scene.add(at(rbox(0.8, 1.0, 0.8, M.mid, 0.08), x - 1, 0.7, z0 + 1.3))
    return z0 + 4.1   // the lane the trucks keep, heading +x
  }
  const ZA = tradeStreet(53.6), ZB = tradeStreet(65.6)
  const tradeTruck = (id, z, legs) => { const mesh = miniTruck({ body: 5.2 }); mesh.rotation.y = Math.PI; addTruck(id, mesh, (p) => mesh.position.set(p, 0, z), legs) }
  CUSTOMERS.toReversed().forEach((x, i) => {
    const go = T0 + i * (T_HOP + 0.05)
    tradeTruck(`carrier-${i + 1}`, ZA, [[x - 14, x, go, go + T_HOP]])
    addBand(`band-carrier-${i + 1}`, x - TAIL - GAP, ZA, 4, false, go + T_HOP, go + T_HOP + T_DWELL, true)
  })
  {
    const legs = []
    CUSTOMERS.forEach((x, i) => {
      const a = T0 + i * (T_HOP + T_DWELL)
      addBand(`band-zoned-${i + 1}`, x - TAIL - GAP, ZB, 4, false, a, a + T_DWELL, true)
      if (i) legs.push([CUSTOMERS[i - 1], x, a - T_HOP, a])
    })
    legs.unshift([CUSTOMERS[0], CUSTOMERS[0], 0, 0])
    tradeTruck("truck-zoned", ZB, legs)
  }
  const truck = Object.fromEntries(trucks.map((k) => [k.id, k.mesh])), band = Object.fromEntries(bands.map((b) => [b.id, b.m]))

  const cam = camAt(V(31.2, 0, 36.6), 170, 0, 74, 34)
  function update(t) {
    for (const k of trucks) k.place(along(k.legs, t))
    for (const b of bands) { const grown = Math.max(0.001, b.len * clamp((t - b.t0) / (b.t1 - b.t0))); if (b.alongX) b.m.scale.x = grown; else b.m.scale.z = grown }
    for (const r of trails) { const u = mj((t - r.t0) / (r.t1 - r.t0)); r.m.visible = u > 0; r.m.scale.x = Math.max(0.001, r.len * u) }
    const c = { pos: cam.pos.clone(), target: cam.target.clone(), fov: cam.fov }
    const on = (id, dy = 3.8) => truck[id].position.clone().add(V(0, dy, 0))
    c.anchors = {
      london: on("truck-london"), paris: on("truck-paris"), underground: on("truck-underground"), side: on("truck-side"),
      pipe: V(56.6, 0.08, 25.6),                                              // the pipe under the carriageway
      blocked: band["band-underground-2"].position.clone().add(V(0, 0.04, 2)),   // the stretch of lane the crane keeps closed
      carriers: on("carrier-2"), zoned: on("truck-zoned"),
    }
    return c
  }
  // What the continuity check may take as given (lib/dossiers/illustrations/bodies.ts). The camera never moves and
  // nobody is drawn; the bands are the moving part of the first three steps, the trade trucks of the last.
  const growing = (still, only = () => true) => bands.filter((b) => b.t0 < still - 0.3 && b.t1 > still - 0.6 && only(b)).map((b) => b.id)
  const check = {
    subjects: [
      ["truck-london", "truck-paris", "truck-side", "truck-underground"],   // the trucks arrive at one end
      growing(stills[1]),                                                   // the stops being drawn on the streets
      growing(stills[2], (b) => b.published),                               // the stops whose time is published
      ["carrier-1", "carrier-2", "carrier-3", "truck-zoned"],               // the two trade streets
    ],
    people: [[], [], [], []],
    anchors: {
      london: "truck-london", paris: "truck-paris", underground: "truck-underground", side: "truck-side",
      pipe: null,                               // a line drawn on the carriageway, part of the street itself
      blocked: "band-underground-2", carriers: "carrier-2", zoned: "truck-zoned",
    },
  }
  return { update, check }
}
