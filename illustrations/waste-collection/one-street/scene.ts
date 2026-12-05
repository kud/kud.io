// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// waste-collection/one-street: the same street under every system, as small multiples seen from above at one
// scale: London household, Paris, a side loader, underground containers, the pipe, and the trade case. Each panel
// draws what the system costs a street: the truck's dwell blocks (a band on the carriageway per stop, its length
// the time the truck stands there), the crew's walking trails on the pavement, and the lane a stopped truck
// closes. A published time (side loader about 60 s a point, SAO-15; New York about 1 min, NYC-13; the crane about
// 5 min, AMS-03) is drawn solid; every other stop is hatched, "not published". Nothing is estimated.
import { THREE, M, cutMaterials, rbox, boxAt, cyl } from "../../../lib/dossiers/illustrations/studio.ts"
import { V, clamp, lerp, mj, seg, ramp, camAt } from "../../../lib/dossiers/illustrations/motion.ts"
import { shade, at } from "../../../lib/dossiers/illustrations/vehicles.ts"

export const duration = 12
export const stills = [2.6, 5.4, 8.4, 11.6]
export { steps, captions, callouts, meta } from "./meta.ts"

const SCALE_M_PER_MIN = 2 // a published minute is 2 m of band
const STREET_LEN = 50, PW = 12

export function build(studio) {
  const { scene } = studio
  const C = cutMaterials()
  const sch = C.schematic
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.62; shadow.receiveShadow = true; scene.add(shadow)
  scene.add(boxAt(-3, 69, -0.6, 0, -4, 74, [C.earthCut, C.earthCut, M.earth, M.earth, C.earthCut, M.earth]))

  // ---- a street: pavement, carriageway, pavement, 50 m long along z (z = 50 is the entrance, at the bottom of the frame)
  const street = (x0, len = STREET_LEN) => {
    scene.add(boxAt(x0, x0 + 2.4, 0, 0.18, 0, len, M.pave))
    scene.add(boxAt(x0 + 2.4, x0 + 9.6, 0, 0.02, 0, len, M.road))
    scene.add(boxAt(x0 + 9.6, x0 + 12, 0, 0.18, 0, len, M.pave))
    for (let z = 2; z < len - 2; z += 4) scene.add(boxAt(x0 + 5.95, x0 + 6.05, 0.02, 0.025, z, z + 2, M.white))
  }
  // a small proxy truck, cab at -x, drawn to scale (10 m); rotated to run along -z
  const miniTruck = ({ body = 5.2, h = 2.9, crane = false, side = false } = {}) => {
    const g = new THREE.Group()
    g.add(boxAt(-4.0, 5.1, 0.35, 0.9, -1.1, 1.1, M.dark))
    g.add(shade(at(rbox(2.0, 2.6, 2.4, M.white, 0.2, 3), -3.1, 1.9, 0)))
    g.add(shade(at(rbox(0.05, 1.1, 2.0, M.glass, 0.03), -4.05, 2.3, 0)))
    g.add(shade(at(rbox(body, h, 2.5, M.white, 0.14, 3), 1.0 + (7.3 - body) / 2 - 0.3 , 0.9 + h / 2, 0)))
    if (crane) g.add(shade(at(rbox(4.6, 0.3, 0.4, M.light, 0.06), 1.4, 4.2, 0)))
    if (side) g.add(shade(at(rbox(0.5, 2.8, 0.3, M.light, 0.06), -1.2, 2.6, 1.5)))
    for (const x of [-3.25, 1.75, 3.1]) for (const z of [-1.1, 1.1]) { const w = cyl(0.52, 0.52, 0.3, M.dark, 18); w.rotation.x = Math.PI / 2; g.add(shade(at(w, x, 0.52, z))) }
    return g
  }
  // dwell bands: grow along z as the truck stands; accent where published, hatched where not
  const bands = [], trails = []
  const addBand = (x, z, len, published, t0, t1, width = 3.4) => {
    const m = shade(boxAt(-width / 2, width / 2, 0.02, 0.08, -0.5, 0.5, published ? M.accent : sch)); m.position.set(x, 0, z); scene.add(m)
    bands.push({ m, t0, t1, len, z })
  }
  const addTrail = (x0, z, x1, t0, t1) => {
    const m = shade(boxAt(0, 1, 0.19, 0.24, -0.09, 0.09, M.steel)); m.position.set(x0, 0, z); m.scale.x = x1 - x0; scene.add(m); trails.push({ m, t0, t1 })
  }

  const panels = []
  const trucks = []
  // a truck that stops at (z, arrive, leave) along a street panel
  const driveTruck = (x, mesh, stops, enter) => { mesh.rotation.y = -Math.PI / 2; scene.add(mesh); trucks.push({ x, mesh, stops, enter }) }

  // P0: London household. The crew fetches the bins; every stop is hatched (nothing published).
  {
    const x0 = 0; street(x0)
    const stops = [[42, 1.0, 2.2], [34, 2.8, 4.0], [26, 4.6, 5.8], [18, 6.4, 7.6], [10, 8.2, 9.4]]
    driveTruck(x0 + 7.4, miniTruck({ body: 5.2 }), stops, 0.2)
    for (const [z, a, b] of stops) { addBand(x0 + 7.2, z - 1.5, 5.5, false, a, b); addTrail(x0 + 2.4, z + 3.2, x0 + 7.0, a + 0.2, b); scene.add(at(rbox(0.7, 0.9, 0.7, M.mid, 0.08), x0 + 1.4, 0.65, z + 3.2)) }
    panels.push({ id: "london", x: x0 + 6 })
  }
  // P1: Paris. Bins at the kerb, the crew rides the rear step; hatched.
  {
    const x0 = 12.6; street(x0)
    const stops = [[44, 1.0, 2.0], [34, 2.8, 3.8], [24, 4.6, 5.6], [14, 6.4, 7.4]]
    driveTruck(x0 + 7.4, miniTruck({ body: 5.2 }), stops, 0.2)
    for (const [z, a, b] of stops) { addBand(x0 + 7.2, z - 1.5, 5.5, false, a, b); addTrail(x0 + 2.4, z + 4.6, x0 + 7.0, a + 0.2, b); for (const k of [0, 1]) scene.add(at(rbox(0.6, 0.9, 0.6, M.mid, 0.08), x0 + 1.4, 0.65, z + 2.4 + k * 1.2)) }
    panels.push({ id: "paris", x: x0 + 6 })
  }
  // P2: the side loader. About a minute a point (SAO-15): a solid band of 2 m; the operator stays in the cab.
  {
    const x0 = 25.2; street(x0)
    const stops = [[44, 1.0, 2.0], [34, 2.8, 3.8], [24, 4.6, 5.6], [14, 6.4, 7.4]]
    driveTruck(x0 + 7.4, miniTruck({ body: 6.2, h: 3.4, side: true }), stops, 0.2)
    for (const [z, a, b] of stops) { addBand(x0 + 7.2, z - 1.0, SCALE_M_PER_MIN * 1.0, true, a, b); scene.add(at(rbox(1.2, 1.2, 1.2, M.mid, 0.1), x0 + 1.4, 0.8, z)) }
    panels.push({ id: "side", x: x0 + 6 })
  }
  // P3: underground containers (Amsterdam): the crane stands about 5 minutes (AMS-03): a solid band of 10 m, one stop a block.
  {
    const x0 = 37.8; street(x0)
    const stops = [[38, 1.0, 4.4], [14, 5.6, 9.0]]
    driveTruck(x0 + 7.4, miniTruck({ body: 5.2, crane: true }), stops, 0.2)
    for (const [z, a, b] of stops) { addBand(x0 + 7.2, z, SCALE_M_PER_MIN * 5.0, true, a, b, 3.4); scene.add(at(cyl(0.7, 0.7, 0.2, M.steel, 20), x0 + 1.4, 0.28, z)) }
    panels.push({ id: "underground", x: x0 + 6 })
  }
  // P4: the pipe. No truck in the street: inlets on the pavement, the pipe under the carriageway as a dashed line.
  {
    const x0 = 50.4; street(x0)
    for (const z of [40, 30, 20, 10]) scene.add(at(rbox(0.5, 1.1, 0.5, M.steel, 0.06), x0 + 1.4, 0.75, z))
    for (let z = 1; z < 49; z += 2.4) scene.add(boxAt(x0 + 5.8, x0 + 6.2, 0.03, 0.08, z, z + 1.2, M.dark))
    panels.push({ id: "pipe", x: x0 + 6 })
  }
  // trade: a horizontal street across the bottom. Left: several carriers in turn. Right: one truck, one pass.
  const TZ = 62
  scene.add(boxAt(0, 62.4, 0, 0.18, TZ - 2.4 - 6, TZ - 6 + 0.0, M.pave)); scene.add(boxAt(0, 62.4, 0, 0.02, TZ - 6, TZ, M.road)); scene.add(boxAt(0, 62.4, 0, 0.18, TZ, TZ + 2.4, M.pave))
  for (let x = 2; x < 60; x += 4) scene.add(boxAt(x, x + 2, 0.02, 0.025, TZ - 3.05, TZ - 2.95, M.white))
  scene.add(boxAt(33.4, 33.9, 0, 0.5, TZ - 8.4, TZ + 2.4, M.steel)) // a divider between the two cases
  const carriers = []
  for (let i = 0; i < 3; i++) {
    const m = miniTruck({ body: 5.2 }); scene.add(m); carriers.push({ m, x: 5 + i * 10.6, t: [1.0 + i * 2.2, 2.4 + i * 2.2] })
    const band = shade(boxAt(-2.5, 2.5, 0.02, 0.08, -1.6, 1.6, sch)); band.position.set(5 + i * 10.6 + 5.6, 0, TZ - 4.3); scene.add(band); bands.push({ m: band, t0: 1.4 + i * 2.2, t1: 2.6 + i * 2.2, len: 5, z: 0, axisX: true })
    addTrail(0, 0, 0, 0, 0)
  }
  const zoned = miniTruck({ body: 5.2 }); scene.add(zoned)
  const zb = shade(boxAt(-2.5, 2.5, 0.02, 0.08, -1.6, 1.6, sch)); zb.position.set(47 + 2.6, 0, TZ - 4.3); scene.add(zb); bands.push({ m: zb, t0: 4.0, t1: 6.6, len: 5, z: 0, axisX: true })
  for (const x of [8, 15, 23, 34, 40, 46, 54]) scene.add(at(rbox(0.8, 1.0, 0.8, M.mid, 0.08), x, 0.7, TZ + 1.2))

  const cam = camAt(V(31.2, 0, 34), 150, 0, 74, 30)
  function update(t) {
    // street trucks: drive from the entrance to each stop, stand, go on
    for (const k of trucks) {
      let z = 56, i = 0
      const path = [[56, k.enter]]
      for (const [sz, a, b] of k.stops) { path.push([sz, a]); path.push([sz, b]) }
      path.push([-8, path[path.length - 1][1] + 3])
      // piecewise: between consecutive path points interpolate in time
      z = path[0][0]
      for (let j = 0; j < path.length - 1; j++) { const [z0, t0] = path[j], [z1, t1] = path[j + 1]; if (t >= t0 && t < t1) z = lerp(z0, z1, t1 === t0 ? 1 : mj((t - t0) / (t1 - t0))); else if (t >= t1) z = z1 }
      k.mesh.position.set(k.x, 0, z)
    }
    for (const b of bands) {
      const u = clamp((t - b.t0) / (b.t1 - b.t0)), grow = Math.max(0.001, u)
      if (b.axisX) { b.m.scale.set(grow, 1, 1) } else { b.m.scale.set(1, 1, Math.max(0.001, grow * b.len)) }
      b.m.visible = t >= b.t0
    }
    for (const r of trails) r.m.visible = t >= r.t0 && r.t1 > r.t0
    // carriers on the trade street arrive in turn, stand, and leave
    carriers.forEach((c, i) => {
      const a = c.t[0], b = c.t[1] + 0.6
      const x = t < a ? lerp(-12, c.x, mj((t - (a - 1.0)) / 1.0)) : t < b ? c.x : lerp(c.x, c.x - 16, mj((t - b) / 1.2))
      c.m.position.set(t < a - 1.0 ? -12 : x, 0, TZ - 4.3); c.m.rotation.y = 0
    })
    const za = 3.4, zb2 = 7.4
    zoned.position.set(t < za ? lerp(70, 47, mj(clamp((t - 2.4) / 1.0))) : t < zb2 ? 47 : lerp(47, 36.0, mj((t - zb2) / 1.5)) , 0, TZ - 4.3)
    if (t < 2.4) zoned.position.x = 70
    const c = { pos: cam.pos.clone(), target: cam.target.clone(), fov: cam.fov }
    c.anchors = {
      london: V(3, 0.2, 30), pipe: V(56, 0.2, 18), paris: V(15, 0.2, 38), underground: V(44, 0.2, 38),
      side: V(28, 0.2, 38), blocked: V(36, 0.2, 40), carriers: V(14, 0.3, TZ - 4.3), zoned: V(48, 0.3, TZ - 4.3),
    }
    return c
  }
  return { update }
}
