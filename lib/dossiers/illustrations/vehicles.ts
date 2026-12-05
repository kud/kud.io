// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// The shared parts every figure draws with (spec §6): the plinths, the people, the bins and the
// sack, the rear loader with its bin lifter, the side loader with its arm. Ported from the
// prototype's static vehicles, with the moving parts made into groups a scene can pose. Axes: x
// along the vehicle (cab towards -x), y up, +z the kerb side. Every part takes the studio's
// materials, so the figures stay one family; nothing here sets a light or a colour of its own.
import { THREE, M, cutMaterials, rbox, boxAt, cyl, rodBetween } from "./studio.ts"
import { cityChassis } from "./city-chassis.ts"
import { V } from "./motion.ts"

export const shade = (m) => { m.castShadow = m.receiveShadow = true; return m }
export const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
export const CAB = { x0: -4.15, x1: -2.15 }

// A prism from a side profile [x, y] extruded across z0..z1 (rounded edges).
export function profile(pts, z0, z1, mat, bevel = 0.06) {
  const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (const p of pts.slice(1)) sh.lineTo(...p); sh.closePath()
  const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 })
  g.translate(0, 0, z0 + bevel)
  return shade(new THREE.Mesh(g, mat))
}
// A hydraulic ram between two moving points: barrel and rod, redrawn each frame.
export function liveRam(g, r = 0.07) {
  const bar = shade(cyl(r, r, 1, M.steel, 20)), rod = shade(cyl(r * 0.55, r * 0.55, 1, M.rod, 16))
  g.add(bar, rod)
  return (a, b) => { const d = b.clone().sub(a); rodBetween(bar, a, a.clone().addScaledVector(d, 0.55)); rodBetween(rod, a.clone().addScaledVector(d, 0.45), b) }
}
export const ram = (g, a, b, r = 0.07) => liveRam(g, r)(a, b)

// The road, the kerb and the pavement as a diorama block in section.
export function roadPlinth(scene, x0, x1, { kerbZ = 1.7, roadZ0 = -3.2, paveDepth = 2.4, yb = -0.6 } = {}) {
  const C = cutMaterials()
  const faces = (top) => [C.earthCut, C.earthCut, top, M.earth, C.earthCut, M.earth]
  scene.add(boxAt(x0, x1, yb, 0, roadZ0, kerbZ, faces(M.road)))
  scene.add(boxAt(x0, x1, yb, 0.15, kerbZ, kerbZ + paveDepth, faces(M.pave)))
  scene.add(boxAt(x0, x1, -0.02, 0.155, kerbZ - 0.02, kerbZ + 0.16, [C.earthCut, C.earthCut, M.white, M.white, M.white, M.white]))
  for (let x = x0 + 0.4; x < x1 - 1; x += 2.2) scene.add(boxAt(x, x + 1.2, 0, 0.006, roadZ0 + 0.45, roadZ0 + 0.55, M.white))
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ opacity: 0.1 }))
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = yb - 0.002; shadow.receiveShadow = true; scene.add(shadow)
  return C
}

// ---------------------------------------------------------------- people: a pictogram, never a face
// Faces +x. legs/arms are pivots rotating about z: a positive angle swings a limb forwards. The
// torso (with head and arms) pivots at the hip: p.torso.rotation.z = -lean leans it forwards.
const HIP = 0.82
export function person({ mat = M.light, height = 1.75 } = {}) {
  const g = new THREE.Group()
  const s = height / 1.75
  const limb = (r, len, m = mat) => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m); l.position.y = -(len / 2 + r); l.castShadow = true; l.receiveShadow = true; return l }
  // The legs are 0.82 long (a 0.68 capsule and its two caps), so the hip stands 0.82 above the soles.
  const torso = new THREE.Group(); torso.position.y = HIP; g.add(torso)
  torso.add(at(rbox(0.26, 0.6, 0.42, mat, 0.12, 4), 0, 0.28, 0))
  torso.add(at(shade(new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 16), mat)), 0, 0.75, 0))
  const legs = [-1, 1].map((k) => { const p = new THREE.Group(); p.position.set(0, HIP, k * 0.1); p.add(limb(0.07, 0.68)); g.add(p); return p })
  const arms = [-1, 1].map((k) => {
    const up = new THREE.Group(); up.position.set(0, 0.53, k * 0.27); up.add(limb(0.055, 0.26))
    const low = new THREE.Group(); low.position.y = -0.37; low.add(limb(0.05, 0.24))
    const hand = new THREE.Object3D(); hand.position.y = -0.36; low.add(hand)
    up.add(low); torso.add(up)
    return { up, low, hand }
  })
  g.scale.setScalar(s)
  return { group: g, legs, arms, torso }
}
// A walking gait at `phase` (radians), amplitude 0..1; arms swing against the legs.
export function walkPose(p, phase, amp = 1) {
  const a = Math.sin(phase) * 0.55 * amp
  p.legs[0].rotation.z = a; p.legs[1].rotation.z = -a
  // the hip drops as the legs open, so the soles stay on the ground through the stride
  const hip = HIP * Math.cos(a)
  p.torso.position.y = hip; p.legs[0].position.y = hip; p.legs[1].position.y = hip
  p.arms[0].up.rotation.z = -a * 0.8; p.arms[1].up.rotation.z = a * 0.8
  p.arms[0].low.rotation.z = p.arms[1].low.rotation.z = 0.2 * amp
}
export function standPose(p) { walkPose(p, 0, 0); p.torso.rotation.z = 0; p.arms.forEach((a) => { a.up.rotation.z = 0; a.low.rotation.z = 0.05 }) }
// The midpoint of the two hands, in world space (the caller has updated the matrices).
export const handsAt = (p) => { const a = new THREE.Vector3(), b = new THREE.Vector3(); p.arms[0].hand.getWorldPosition(a); p.arms[1].hand.getWorldPosition(b); return a.add(b).multiplyScalar(0.5) }
// Faces the world direction (dx, dz).
export const face = (g, dx, dz) => { g.rotation.y = Math.atan2(-dz, dx) }

// ---------------------------------------------------------------- bins and sacks
// A 240 L two-wheel bin. Origin at the base centre; front (the lip the comb takes) towards -x, wheels and
// handle at the back (+x); the lid is hinged at the back.
export function bin2({ body = M.mid, lid = M.light } = {}) {
  const g = new THREE.Group()
  g.add(at(rbox(0.5, 0.92, 0.58, body, 0.07, 3), 0, 0.56, 0))
  const lidG = new THREE.Group(); lidG.position.set(0.27, 1.03, 0)
  lidG.add(at(rbox(0.58, 0.07, 0.62, lid, 0.03), -0.28, 0.02, 0))
  lidG.add(at(rbox(0.08, 0.06, 0.4, M.dark, 0.02), -0.56, 0.0, 0))
  g.add(lidG)
  g.add(at(rbox(0.07, 0.07, 0.62, lid, 0.03), -0.26, 1.0, 0)) // the lip the comb takes
  for (const s of [-1, 1]) { const w = cyl(0.11, 0.11, 0.05, M.dark, 20); w.rotation.x = Math.PI / 2; g.add(at(w, 0.2, 0.11, s * 0.33)) }
  g.add(at(rbox(0.05, 0.05, 0.4, M.dark, 0.02), 0.34, 0.95, 0)) // handle
  return { group: g, lid: lidG, lipH: 1.0, depth: 0.58 }
}
// A 1100 L four-wheel commercial container, kept indoors and wheeled out. Same orientation.
export function bin4({ body = M.mid, lid = M.light } = {}) {
  const g = new THREE.Group()
  g.add(at(rbox(1.0, 1.05, 1.22, body, 0.08, 3), 0, 0.72, 0))
  const lidG = new THREE.Group(); lidG.position.set(0.5, 1.26, 0)
  lidG.add(at(rbox(1.04, 0.09, 1.26, lid, 0.05), -0.52, 0.03, 0))
  g.add(lidG)
  g.add(at(rbox(0.08, 0.08, 1.26, lid, 0.03), -0.5, 1.25, 0))
  for (const sx of [-0.38, 0.38]) for (const sz of [-0.5, 0.5]) { const w = cyl(0.09, 0.09, 0.06, M.dark, 16); w.rotation.x = Math.PI / 2; g.add(at(w, sx, 0.09, sz)) }
  g.add(at(rbox(0.06, 0.06, 0.9, M.dark, 0.02), 0.52, 1.05, 0))
  return { group: g, lid: lidG, lipH: 1.27, depth: 1.0 }
}
export function sack({ mat = M.accent } = {}) {
  const g = new THREE.Group()
  const b = shade(new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), mat)); b.scale.set(1, 1.15, 0.9); g.add(at(b, 0, 0.26, 0))
  const knot = shade(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 12), mat)); g.add(at(knot, 0, 0.62, 0))
  return g
}

// ---------------------------------------------------------------- the rear loader, with a live bin lifter
// Seen from behind and the kerb, the hopper mouth is a true notch in the tailgate profile, low at the
// rear over a steel sill and 1.09 m tall (y 1.18 to 2.27), so an 1100 L container's mouth fits in it. The lifter hangs below the lip: a comb in the middle for 2-wheel bins, trunnion
// arms each side for 4-wheel bins. `lifter.setPose(h, tilt)` raises it h metres and tips it by tilt
// radians; the near-side cheek fades (the near half of the tailgate, `fade`) to show the packer plate working inside.
export function rearLoader(t, { schematic, cut, comb } = {}) {
  const TG = 4.15, END = 5.95, ROOF = 3.35, y0 = 1.1, bz = 1.25
  const BODY = { x0: -2.0, x1: TG, y0 }
  cityChassis(t, { CAB, BODY })
  t.add(shade(at(rbox(TG - BODY.x0, ROOF - y0, 2 * bz, M.white, 0.14, 4), (TG + BODY.x0) / 2, (ROOF + y0) / 2, 0)))
  t.add(shade(at(rbox(TG - BODY.x0 - 0.3, 0.08, 2 * bz - 0.4, M.light, 0.04), (TG + BODY.x0) / 2, ROOF + 0.03, 0)))
  for (const s of [-1, 1]) {
    for (let x = BODY.x0 + 0.5; x < TG - 0.3; x += 0.9) t.add(at(rbox(0.07, ROOF - y0 - 0.3, 0.05, M.light, 0.02), x, (y0 + ROOF) / 2, s * (bz + 0.01)))
    t.add(boxAt(BODY.x0 + 0.1, TG - 0.05, y0 + 0.08, y0 + 0.2, s * bz - 0.04, s * bz + 0.04, M.mid))
    t.add(at(rbox(0.12, ROOF - y0 - 0.1, 0.08, M.light, 0.03), BODY.x0 + 0.08, (y0 + ROOF) / 2, s * (bz + 0.01)))
  }
  const TGP = [[TG, 0.92], [TG, ROOF], [5.05, ROOF], [5.6, 3.05], [END, 2.42], [END, 2.27], [END - 0.32, 2.27], [END - 0.32, 1.18], [END, 1.18], [END, 1.12], [5.7, 0.92]]
  // The tailgate is two halves. The near one fades to show a section through the tailgate: a hatched cut face
  // at z = 0 with the packer plate working in the hopper.
  const nearMat = M.light.clone(); nearMat.transparent = true
  const nearGroup = new THREE.Group(); t.add(nearGroup)
  t.add(profile(TGP, -bz - 0.02, 0, M.light, 0.0001))
  nearGroup.add(profile(TGP, 0, bz + 0.02, nearMat, 0.0001))
  const sectionShape = new THREE.Shape(); sectionShape.moveTo(...TGP[0]); for (const p of TGP.slice(1)) sectionShape.lineTo(...p); sectionShape.closePath()
  const section = new THREE.Mesh(new THREE.ShapeGeometry(sectionShape), cut ?? M.concrete); section.position.z = 0.004; section.receiveShadow = true; t.add(section)
  for (const s of [-1, 1]) t.add(at(rbox(0.08, ROOF - 0.95, 0.06, M.dark, 0.02), TG + 0.02, (ROOF + 0.95) / 2, s * (bz + 0.03)))
  const hinge = cyl(0.07, 0.07, 2.5, M.steel, 16); hinge.rotation.x = Math.PI / 2; t.add(at(hinge, TG + 0.05, ROOF + 0.02, 0))
  for (const s of [-1, 1]) ram(t, V(TG - 0.55, 1.35, s * (bz + 0.1)), V(TG + 0.55, 2.55, s * (bz + 0.1)), 0.075)
  // the hopper: a dark cavity behind the mouth, a steel sill, side cheeks (the near one fades)
  t.add(boxAt(END - 0.5, END - 0.2, 1.2, 2.23, -1.0, 1.0, M.void))
  t.add(shade(boxAt(END - 0.36, END + 0.06, 1.12, 2.33, -bz - 0.06, -1.0, M.light)))
  nearGroup.add(shade(boxAt(END - 0.36, END + 0.06, 1.12, 2.33, 1.0, bz + 0.06, nearMat)))
  t.add(at(rbox(0.22, 0.1, 2.15, M.steel, 0.03), END + 0.02, 1.15, 0)) // sill
  // the packer plate, inside the tailgate: stroke not published, so it is the schematic hatch
  const plate = shade(boxAt(-0.05, 0.05, -0.42, 0.42, -0.92, 0.92, schematic ?? M.steel)); plate.position.set(END - 0.2, 1.55, 0); t.add(plate)
  // lifter: rise group, then tilt group pivoting where the comb takes the bin's lip
  const L = END + 0.12
  const PIV = V(L + 0.1, 1.05, 0)
  const rise = new THREE.Group(); t.add(rise)
  const tilt = new THREE.Group(); tilt.position.copy(PIV); rise.add(tilt)
  const into = (m, x, y, z) => { m.position.set(x - PIV.x, y - PIV.y, z - PIV.z); tilt.add(m); return m }
  into(rbox(0.12, 0.5, 2.1, M.steel, 0.04), L, 0.86, 0)
  into(rbox(0.1, 0.1, 1.2, comb ?? M.dark, 0.02), L + 0.08, 1.02, 0) // comb bar
  for (let k = -5; k <= 5; k++) into(rbox(0.1, 0.12, 0.05, comb ?? M.dark, 0.01), L + 0.1, 1.1, k * 0.11)
  into(rbox(0.16, 0.16, 1.2, M.mid, 0.03), L + 0.06, 0.66, 0) // lower chair
  for (const s of [-1, 1]) { // trunnion arms, for the four-wheel bins
    into(rbox(0.1, 0.55, 0.12, M.steel, 0.03), L + 0.1, 0.92, s * 0.85)
    const tr = cyl(0.06, 0.06, 0.22, M.dark, 16); tr.rotation.x = Math.PI / 2; into(tr, L + 0.18, 1.05, s * 0.85)
  }
  const rams = [-1, 1].map((s) => ({ s, update: liveRam(t, 0.055) }))
  const lifter = {
    rise, tilt, PIV,
    setPose(h, angle) {
      rise.position.y = h; tilt.rotation.z = angle
      for (const { s, update } of rams) update(V(END - 0.15, 1.12, s * 0.62), V(L + 0.02, 0.7 + h, s * 0.62))
    },
  }
  lifter.setPose(0, 0)
  // rear: tall lamp clusters, marker lamps, crew steps, grab handles
  for (const s of [-1, 1]) {
    t.add(at(rbox(0.08, 0.62, 0.24, M.dark, 0.03), END + 0.01, 1.55, s * 1.12))
    for (const y of [1.36, 1.55, 1.74]) t.add(at(rbox(0.04, 0.13, 0.18, y === 1.74 ? M.white : M.light, 0.02), END + 0.05, y, s * 1.12))
    t.add(at(rbox(0.06, 0.1, 0.16, M.dark, 0.02), 5.45, ROOF - 0.15, s * 1.05))
    // the crew step: behind the tail at each corner, outboard of the lifter, hung on two brackets, so somebody
    // can stand on it facing the lorry with a hand on the grab handle above
    t.add(at(rbox(0.44, 0.05, 0.44, M.dark, 0.02), END + 0.28, 0.42, s * 1.27))
    for (const dz of [-0.17, 0.02]) t.add(shade(boxAt(END + 0.02, END + 0.08, 0.42, 1.14, s * (1.27 + dz) - 0.03, s * (1.27 + dz) + 0.03, M.dark)))
    t.add(at(cyl(0.025, 0.025, 0.9, M.dark, 10), END + 0.03, 2.4, s * 1.18))
  }
  // 1 = the tailgate whole, 0 = cut away to the section.
  const fade = (u) => { nearMat.opacity = u; nearGroup.visible = u > 0.01 }
  return { END, ROOF, lifter, plate, fade, mouth: V(END - 0.1, 1.72, 0), L, MOUTH: { y0: 1.18, y1: 2.27 }, STEP: { x: END + 0.28, y: 0.445, z: 1.27 } }
}

// ---------------------------------------------------------------- the 3.2 m³ street container (São Paulo class)
export function streetContainer({ body = M.mid, lid = M.light } = {}) {
  const g = new THREE.Group()
  const W = 1.85, D = 1.2, H = 1.45
  g.add(shade(at(rbox(W, H, D, body, 0.1, 4), 0, 0.12 + H / 2, 0)))
  const lidG = new THREE.Group(); lidG.position.set(0, 0.12 + H, D / 2)
  lidG.add(shade(at(rbox(W + 0.04, 0.16, D + 0.04, lid, 0.07, 3), 0, 0.06, -D / 2)))
  g.add(lidG)
  g.add(boxAt(-W / 2 - 0.02, W / 2 + 0.02, 0.12 + H - 0.03, 0.12 + H + 0.01, -D / 2 - 0.02, D / 2 + 0.02, M.dark))
  for (const s of [-1, 1]) {
    const pin = cyl(0.06, 0.06, 0.16, M.dark, 16); pin.rotation.z = Math.PI / 2; g.add(at(pin, s * (W / 2 + 0.07), 0.12 + H - 0.2, 0))
    for (const zz of [-1, 1]) { const w = cyl(0.08, 0.08, 0.06, M.dark, 16); w.rotation.x = Math.PI / 2; g.add(at(w, s * 0.7, 0.08, zz * 0.45)) }
  }
  return { group: g, lid: lidG, W, D, H, pinY: 0.12 + H - 0.2 }
}

// ---------------------------------------------------------------- the side loader, with its arm
// The arm stands outside the kerb-side wall at the hopper's centre and works in the plane x = AX: two
// links, solved by `arm.reach(z, y, tilt)`, carrying a grab beam with a hook at each lifting pin.
export function sideLoader(t, { operator = true } = {}) {
  const x0 = -1.15, x1 = 5.45, ROOF = 3.6, y0 = 1.1, bz = 1.25, HX = 0.75, HY = 2.55
  const BODY = { x0, x1, y0 }
  cityChassis(t, { CAB, BODY, tankX: 0.2, battX: 1.3, airX: 1.0 })
  t.add(shade(at(rbox(x1 - HX, ROOF - y0, 2 * bz, M.white, 0.1, 3), (x1 + HX) / 2, (ROOF + y0) / 2, 0)))
  t.add(shade(at(rbox(HX - x0 + 0.1, HY - y0, 2 * bz, M.white, 0.1, 3), (x0 + HX + 0.1) / 2, (HY + y0) / 2, 0)))
  t.add(boxAt(x0 + 0.15, HX - 0.05, HY - 0.02, HY + 0.01, -bz + 0.15, bz - 0.15, M.void))
  t.add(profile([[x0, HY - 0.05], [x0 + 0.2, 3.35], [HX + 0.05, 3.35], [HX + 0.05, HY - 0.05]], -bz, -bz + 0.12, M.light, 0.03))
  t.add(at(rbox(HX - x0 + 0.1, 0.12, 0.14, M.steel, 0.03), (x0 + HX) / 2, HY + 0.05, bz - 0.05))
  t.add(at(rbox(0.12, 0.12, 2 * bz, M.steel, 0.03), x0 + 0.05, HY + 0.05, 0))
  for (const s of [-1, 1]) {
    for (let x = HX + 0.6; x < x1 - 0.3; x += 0.9) t.add(at(rbox(0.07, ROOF - y0 - 0.3, 0.05, M.light, 0.02), x, (y0 + ROOF) / 2, s * (bz + 0.01)))
    t.add(boxAt(HX + 0.1, x1 - 0.05, y0 + 0.08, y0 + 0.2, s * bz - 0.04, s * bz + 0.04, M.mid))
    t.add(at(rbox(0.12, ROOF - y0 - 0.1, 0.08, M.light, 0.03), HX + 0.08, (y0 + ROOF) / 2, s * (bz + 0.01)))
  }
  t.add(shade(at(rbox(0.26, ROOF - y0 + 0.05, 2.42, M.light, 0.1), x1 + 0.14, (ROOF + y0) / 2, 0)))
  const hinge = cyl(0.07, 0.07, 2.3, M.steel, 16); hinge.rotation.x = Math.PI / 2; t.add(at(hinge, x1 + 0.08, ROOF - 0.02, 0))
  for (const s of [-1, 1]) {
    t.add(at(rbox(0.06, 0.1, 0.16, M.dark, 0.02), x1 + 0.29, ROOF - 0.12, s * 1.05))
    t.add(boxAt(x1 - 0.2, x1 + 0.2, 0.55, 0.98, s * 0.6 - 0.05, s * 0.6 + 0.05, M.dark))
    for (const y of [1.7, 2.6]) t.add(at(rbox(0.06, 0.06, 0.36, M.dark, 0.02), x1 + 0.3, y, s * 0.95))
    t.add(at(rbox(0.08, 0.62, 0.24, M.dark, 0.03), x1 + 0.28, 1.55, s * 1.0))
    for (const y of [1.36, 1.55, 1.74]) t.add(at(rbox(0.04, 0.13, 0.18, y === 1.74 ? M.white : M.light, 0.02), x1 + 0.32, y, s * 1.0))
  }
  t.add(at(rbox(0.16, 0.16, 2.3, M.dark, 0.04), x1 + 0.22, 0.55, 0))
  // the arm
  const AX = -0.15, AZ = bz + 0.14, PY = 1.9, LU = 2.0, LF = 1.65
  t.add(at(rbox(0.7, 1.5, 0.24, M.steel, 0.05), AX, 1.35, AZ - 0.05))
  t.add(at(rbox(0.6, 0.12, 0.8, M.dark, 0.03), AX, 0.62, AZ - 0.2))
  const root = new THREE.Group(); root.position.set(AX, PY, AZ + 0.1); t.add(root)
  const upper = new THREE.Group(); root.add(upper)
  for (const dx of [-0.16, 0.16]) upper.add(at(rbox(0.16, LU, 0.14, M.light, 0.05), dx, LU / 2, 0))
  for (const dx of [-0.07, 0.07]) { const h = cyl(0.022, 0.022, LU - 0.3, M.dark, 8); upper.add(at(h, dx, LU / 2, 0.1)) }
  const pv = cyl(0.14, 0.14, 0.5, M.steel, 24); pv.rotation.z = Math.PI / 2; root.add(pv)
  const fore = new THREE.Group(); fore.position.y = LU; upper.add(fore)
  const elbow = cyl(0.12, 0.12, 0.5, M.steel, 24); elbow.rotation.z = Math.PI / 2; fore.add(elbow)
  for (const dx of [-0.16, 0.16]) fore.add(at(rbox(0.14, LF, 0.12, M.light, 0.04), dx, LF / 2, 0))
  const grab = new THREE.Group(); grab.position.y = LF; fore.add(grab)
  grab.add(at(rbox(2.14, 0.14, 0.24, M.steel, 0.04), 0, 0, 0))
  const hooks = [-0.99, 0.99].map((x) => { const h = rbox(0.1, 0.34, 0.16, M.dark, 0.03); grab.add(at(h, x, -0.17, 0)); return h })
  const ramA = liveRam(t, 0.07)
  const arm = {
    root, upper, fore, grab, hooks, LU, LF, AX, AZ, PY,
    // Plane two-link IK to put the grab beam at (z, y); the beam keeps `tilt` radians off hanging.
    reach(z, y, tilt = 0) {
      const dx = z - (AZ + 0.1), dy = y - PY, d = Math.min(Math.hypot(dx, dy), LU + LF - 1e-3)
      const a = Math.atan2(dx, dy) // 0 = straight up, + towards the kerb (+z)
      const cosE = (LU * LU + LF * LF - d * d) / (2 * LU * LF)
      const e = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosE))) // elbow bend
      const sh = Math.acos(Math.max(-1, Math.min(1, (LU * LU + d * d - LF * LF) / (2 * LU * d))))
      // elbow bent towards the sky: the upper link leans back from the line to the target
      upper.rotation.x = a - sh; fore.rotation.x = e
      grab.rotation.x = -(a - sh + e) + tilt
      ramA(V(AX - 0.05, 1.05, AZ + 0.25), V(AX, PY + 0.95 * Math.cos(upper.rotation.x), AZ + 0.1 + 0.95 * Math.sin(upper.rotation.x)))
    },
    // World position of the grab beam centre.
    grabAt() { const v = new THREE.Vector3(); grab.getWorldPosition(v); return v },
  }
  arm.reach(AZ + 0.1 + 0.1, PY + 3.0)
  // the operator, seated in the cab and seen against the near-side glass (nobody leaves the cab)
  let seated = null
  if (operator) {
    seated = new THREE.Group()
    seated.add(at(rbox(0.3, 0.5, 0.3, M.light, 0.1, 3), 0, 0, 0))
    seated.add(at(shade(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), M.light)), 0, 0.42, 0))
    seated.add(at(rbox(0.28, 0.16, 0.24, M.light, 0.06), 0.16, -0.18, 0)) // thighs
    seated.position.set(CAB.x0 + 1.5, 2.0, 1.27); t.add(seated)
  }
  return { arm, seated, HX, HY, ROOF, hopperTop: 3.35, bz, hopperCentre: V((x0 + HX) / 2, 0, 0) }
}
