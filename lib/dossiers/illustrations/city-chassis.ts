// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// Shared city truck chassis (spec §6 "Shared: the city truck chassis"): the v5
// "reads as real" low-entry crew cab, 6x2 running gear with a steered tag axle,
// wheels, mudguards, side guards, tanks, steps and the truck face. Every city
// vehicle (crane truck, rear loader, side loader) builds on this, never a copy.
import { THREE, M, rbox, boxAt, cyl } from "./studio.ts"

export const CITY_AX = [-3.25, 1.75, 3.1]

// truck: group to fill (cab towards -x, +z kerb side). CAB {x0,x1}, BODY {x0,x1,y0}.
export function cityChassis(truck, { CAB, BODY, AX = CITY_AX, tankX = -0.45, battX = 0.75, airX = -0.1, subframe = true } = {}) {
  const shade = (m) => { m.castShadow = m.receiveShadow = true; return m }
  const dark2 = M.dark.clone(); dark2.side = THREE.DoubleSide
  // dark running gear: two chassis rails, a subframe under the body, the cab underside
  for (const z of [-0.45, 0.45]) truck.add(boxAt(CAB.x0 + 0.4, BODY.x1 + 0.05, 0.66, 0.98, z - 0.09, z + 0.09, M.dark))
  if (subframe) truck.add(boxAt(BODY.x0 + 0.05, BODY.x1 - 0.05, 0.96, BODY.y0 + 0.01, -1.12, 1.12, M.dark))
  truck.add(boxAt(CAB.x0 + 0.3, CAB.x1 - 0.1, 0.5, 0.9, -1.0, 1.0, M.dark))
  // wheels: rounded tyre, recessed silver rim, hub boss and a ring of nuts
  const tyreGeo = (w) => new THREE.LatheGeometry([[0.29, -w], [0.45, -w], [0.51, -w + 0.04], [0.53, -w + 0.1], [0.53, w - 0.1], [0.51, w - 0.04], [0.45, w], [0.29, w]].map(([r, y]) => new THREE.Vector2(r, y)), 48)
  const wheel = (x, z, twin) => {
    const w = new THREE.Group(); w.position.set(x, 0.53, z); const s = Math.sign(z)
    const parts = twin ? [[-0.155, 0.145], [0.155, 0.145]] : [[0, 0.18]]
    for (const [dz, hw] of parts) { const t = shade(new THREE.Mesh(tyreGeo(hw), dark2)); t.rotation.x = Math.PI / 2; t.position.z = dz; w.add(t) }
    const ow = twin ? 0.3 : 0.18 // outer face offset
    const rim = cyl(0.295, 0.295, 2 * ow - 0.05, M.light, 40); rim.rotation.x = Math.PI / 2; w.add(rim)
    const dish = cyl(0.2, 0.2, 0.02, M.steel, 32); dish.rotation.x = Math.PI / 2; dish.position.z = s * (ow - 0.02); w.add(dish)
    const boss = cyl(0.1, 0.12, 0.1, M.steel, 24); boss.rotation.x = Math.PI / 2; boss.position.z = s * (ow + (twin ? -0.0 : 0.04)); w.add(boss)
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, n = cyl(0.024, 0.024, 0.04, M.dark, 10); n.rotation.x = Math.PI / 2; n.position.set(0.155 * Math.cos(a), 0.155 * Math.sin(a), s * (ow - 0.005)); w.add(n) }
    truck.add(w)
  }
  // front steer under the cab, twin-tyred drive axle, then the steered tag axle just behind it
  for (const z of [-1, 1]) { wheel(AX[0], z * 1.02, false); wheel(AX[1], z * 0.93, true); wheel(AX[2], z * 1.02, false) }
  for (const z of [-1, 1]) {
    // black mudguards over the tandem, a half shell per wheel
    for (const x of [AX[1], AX[2]]) { const g = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.66, 40, 1, true, Math.PI / 2, Math.PI), dark2)); g.rotation.x = Math.PI / 2; g.position.set(x, 0.53, z * 0.95); truck.add(g) }
    // side guard between cab and drive axle: two rails on brackets
    for (const y of [0.5, 0.78]) truck.add(boxAt(CAB.x1 + 0.15, AX[1] - 0.7, y - 0.035, y + 0.035, z * 1.2 - 0.03, z * 1.2 + 0.03, M.mid))
  }
  // road side: fuel tank and battery box; kerb side: air tanks
  const tank = rbox(1.3, 0.55, 0.5, M.dark, 0.12, 4); tank.position.set(tankX, 0.78, -0.92); truck.add(tank)
  const tcap = cyl(0.07, 0.07, 0.06, M.steel, 16); tcap.position.set(tankX - 0.3, 1.08, -0.92); truck.add(tcap)
  const batt = rbox(0.6, 0.45, 0.45, M.dark, 0.05); batt.position.set(battX, 0.76, -0.95); truck.add(batt)
  for (const y of [0.64, 0.92]) { const at = cyl(0.13, 0.13, 1.1, M.dark, 24); at.rotation.z = Math.PI / 2; at.position.set(airX, y, 0.95); truck.add(at) }

  // low-entry crew cab: lower shell with a true front wheel arch, upper box, a truck face
  const cabW = 2.48, cabH = 3.0, BELT = 1.3
  {
    const wx = AX[0], R = 0.66, dy = 0.53 - 0.47, hx = Math.sqrt(R * R - dy * dy), a0 = Math.asin(dy / R)
    const sh = new THREE.Shape()
    sh.moveTo(CAB.x0 + 0.05, 0.47); sh.lineTo(wx - hx, 0.47)
    sh.absarc(wx, 0.53, R, Math.PI + a0, -a0, true)
    sh.lineTo(CAB.x1 - 0.05, 0.47); sh.lineTo(CAB.x1 - 0.05, BELT + 0.1); sh.lineTo(CAB.x0 + 0.05, BELT + 0.1); sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: cabW - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 32 })
    g.translate(0, 0, -(cabW - 0.1) / 2)
    truck.add(shade(new THREE.Mesh(g, M.white)))
    // dark arch liner, so the wheel sits in a shadowed well
    const liner = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, cabW - 0.3, 40, 1, true, Math.PI / 2, Math.PI), dark2)); liner.rotation.x = Math.PI / 2; liner.position.set(wx, 0.53, 0); truck.add(liner)
  }
  const cab = rbox(CAB.x1 - CAB.x0, cabH - BELT + 0.05, cabW, M.white, 0.2, 4)
  cab.position.set((CAB.x0 + CAB.x1) / 2, (cabH + BELT - 0.05) / 2, 0); truck.add(cab)
  const roofCap = rbox(1.5, 0.12, 2.1, M.light, 0.05); roofCap.position.set(CAB.x0 + 0.95, cabH + 0.05, 0); truck.add(roofCap)
  // roof beacons, one each side at the rear corners
  for (const z of [-0.85, 0.85]) {
    const b0 = cyl(0.11, 0.11, 0.05, M.dark, 20); b0.position.set(CAB.x1 - 0.35, cabH + 0.13, z); truck.add(b0)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.light); dome.scale.y = 1.4; dome.position.set(CAB.x1 - 0.35, cabH + 0.15, z); shade(dome); truck.add(dome)
  }
  // face: windscreen in a dark frame under a sun visor, wipers, grille, lamps, bumper
  const fx = CAB.x0
  const frame = rbox(0.04, 1.2, cabW - 0.22, M.dark, 0.08); frame.position.set(fx - 0.01, 2.2, 0); truck.add(frame)
  const ws = rbox(0.05, 1.06, cabW - 0.36, M.glass, 0.05); ws.position.set(fx - 0.025, 2.2, 0); truck.add(ws)
  const visor = rbox(0.22, 0.09, cabW - 0.2, M.dark, 0.03); visor.position.set(fx - 0.08, 2.86, 0); truck.add(visor)
  for (const z of [-0.55, 0.45]) { const wp = rbox(0.03, 0.03, 0.85, M.dark, 0.01); wp.position.set(fx - 0.06, 1.74, z); wp.rotation.x = 0.28; truck.add(wp) }
  const grille = rbox(0.05, 0.42, 1.5, M.dark, 0.04); grille.position.set(fx - 0.02, 1.33, 0); truck.add(grille)
  for (const y of [1.2, 1.33, 1.46]) { const sl = rbox(0.04, 0.045, 1.38, M.mid, 0.015); sl.position.set(fx - 0.05, y, 0); truck.add(sl) }
  const bumper = rbox(0.2, 0.36, cabW + 0.02, M.dark, 0.06); bumper.position.set(fx - 0.06, 0.66, 0); truck.add(bumper)
  for (const z of [-0.9, 0.9]) {
    const hl = rbox(0.04, 0.16, 0.34, M.white, 0.03); hl.position.set(fx - 0.17, 0.72, z); truck.add(hl)
    const ind = rbox(0.04, 0.09, 0.3, M.light, 0.03); ind.position.set(fx - 0.03, 1.33, z * 1.1); truck.add(ind)
  }
  for (const s of [-1, 1]) {
    const zf = s * (cabW / 2 + 0.005)
    // driver / co-driver window, and the folding crew door glazed almost to the step, in dark frames
    const f1 = rbox(0.8, 0.93, 0.04, M.dark, 0.05); f1.position.set(CAB.x0 + 0.55, 2.15, zf); truck.add(f1)
    const w1 = rbox(0.72, 0.85, 0.05, M.glass, 0.04); w1.position.set(CAB.x0 + 0.55, 2.15, zf + s * 0.005); truck.add(w1)
    const f2 = rbox(0.7, 1.58, 0.04, M.dark, 0.05); f2.position.set(CAB.x0 + 1.5, 1.92, zf); truck.add(f2)
    const w2 = rbox(0.62, 1.5, 0.05, M.glass, 0.04); w2.position.set(CAB.x0 + 1.5, 1.92, zf + s * 0.005); truck.add(w2)
    // hanging mirrors on a forward arm: main and wide-angle
    truck.add(boxAt(CAB.x0 - 0.32, CAB.x0 + 0.05, 2.66, 2.71, zf - 0.025, zf + 0.025, M.dark))
    const mir = rbox(0.07, 0.5, 0.24, M.dark, 0.04); mir.position.set(CAB.x0 - 0.34, 2.38, zf + s * 0.08); truck.add(mir)
    const mir2 = rbox(0.07, 0.22, 0.22, M.dark, 0.04); mir2.position.set(CAB.x0 - 0.34, 1.98, zf + s * 0.08); truck.add(mir2)
    // steps up to the crew door
    for (const [y, d] of [[0.42, 0.26], [0.8, 0.12]]) { const st = rbox(0.4, 0.05, d, M.dark, 0.02); st.position.set(CAB.x1 - 0.27, y, s * (cabW / 2 - d / 2 + 0.06)); truck.add(st) }
  }

  return { cabW, cabH, AX }
}
