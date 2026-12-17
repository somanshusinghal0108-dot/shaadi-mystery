import * as THREE from "three";
import { canvas, damaskTexture, jaaliTexture, marbleTexture, pick, rnd, srgb } from "@/components/Hall";

export type Box = { x0: number; x1: number; z0: number; z1: number; id?: string };
export const BOUNDS = { x0: -65, x1: 65, z0: -55, z1: 47 };

const noiseTex = (base: string, speck: [string, number][], w = 256, repeat: [number, number] = [8, 8]) => {
  const [c, x] = canvas(w); x.fillStyle = base; x.fillRect(0, 0, w, w);
  for (const [col, n] of speck) for (let i = 0; i < n; i++) { x.fillStyle = col; x.fillRect(rnd(0, w), rnd(0, w), rnd(1, 3), rnd(1, 3)); }
  const t = srgb(new THREE.CanvasTexture(c)); t.repeat.set(...repeat); return t;
};
function sandstone() {
  const [c, x] = canvas(256); x.fillStyle = "#c79f76"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${90 + rnd(0, 60)},${60 + rnd(0, 50)},${40 + rnd(0, 40)},${rnd(0.03, 0.1)})`; x.fillRect(rnd(0, 256), rnd(0, 256), rnd(1, 4), rnd(1, 4)); }
  x.strokeStyle = "rgba(90,60,40,.45)"; x.lineWidth = 2;
  for (let r = 0; r < 8; r++) { const y = r * 32; x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); for (let k = 0; k < 4; k++) { const xx = (k * 64 + (r % 2) * 32) % 256; x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + 32); x.stroke(); } }
  const t = srgb(new THREE.CanvasTexture(c)); t.repeat.set(6, 3); return t;
}
const skyTex = () => {
  const [c, x] = canvas(512, 1024); const g = x.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, "#04061a"); g.addColorStop(0.5, "#0d1233"); g.addColorStop(0.85, "#2a1840"); g.addColorStop(1, "#4a2540");
  x.fillStyle = g; x.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 380; i++) { x.fillStyle = `rgba(255,255,255,${rnd(0.3, 1)})`; const r = rnd(0.4, 1.5); x.beginPath(); x.arc(rnd(0, 512), rnd(0, 700), r, 0, 7); x.fill(); }
  return srgb(new THREE.CanvasTexture(c));
};

export function buildWorld(scene: THREE.Scene, hi: boolean) {
  const colliders: Box[] = [];
  const cast: THREE.Object3D[] = [];
  const std = (color: number | string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
  const glow = (color: number, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

  const sand = new THREE.MeshStandardMaterial({ map: sandstone(), roughness: 0.9 });
  const dm = damaskTexture("#4d0f26", "#e0b04a"); dm.repeat.set(6, 2);
  const damask = new THREE.MeshStandardMaterial({ map: dm, roughness: 0.8 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: 0.9, roughness: 0.3 });
  const ceilM = std(0x2a0d1e, { roughness: 0.95 });
  const mt = marbleTexture(); mt.repeat.set(24, 10);
  const marble = new THREE.MeshPhysicalMaterial({ map: mt, color: 0xcfc4b0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1 });

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, o: { c?: boolean; r?: boolean } = {}) => {
    const o3 = new THREE.Mesh(g, m); o3.position.set(x, y, z); o3.castShadow = o.c ?? false; o3.receiveShadow = o.r ?? true; scene.add(o3); return o3;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[], o: { solid?: boolean; c?: boolean; id?: string } = {}) => {
    const b = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, { c: o.c ?? true });
    if (o.solid) colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, id: o.id });
    return b;
  };
  /** Wall by rect. `out` = which face is the palace exterior (gets sandstone). */
  const wall = (x0: number, z0: number, x1: number, z1: number, out?: "n" | "s" | "e" | "w", h = 11) => {
    const mats = [damask, damask, sand, ceilM, damask, damask] as THREE.Material[];
    if (out === "e") mats[0] = sand; if (out === "w") mats[1] = sand; if (out === "s") mats[4] = sand; if (out === "n") mats[5] = sand;
    box(x1 - x0, h, z1 - z0, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, mats, { solid: true });
  };
  const lintel = (x0: number, z0: number, x1: number, z1: number, y0: number, out?: "n" | "s" | "e" | "w") => {
    const mats = [damask, damask, sand, ceilM, damask, damask] as THREE.Material[];
    if (out === "s") mats[4] = sand; if (out === "w") mats[1] = sand;
    box(x1 - x0, 11 - y0, z1 - z0, (x0 + x1) / 2, (11 + y0) / 2, (z0 + z1) / 2, mats);
  };

  /* ───────── sky, ground ───────── */
  scene.background = new THREE.Color(0x070a1f);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false })); scene.add(sky);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe8ff).multiplyScalar(2), fog: false, toneMapped: false })); moon.position.set(-90, 130, -230); moon.lookAt(0, 0, 0); scene.add(moon);

  const base = mesh(new THREE.PlaneGeometry(400, 400), std(0x0d1410, { roughness: 1 }), 0, -0.02, 0, { r: true }); base.rotation.x = -Math.PI / 2;
  const plane = (w: number, d: number, x: number, z: number, m: THREE.Material, y = 0) => { const p = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z); p.rotation.x = -Math.PI / 2; return p; };
  const paveT = marbleTexture(); paveT.repeat.set(16, 8);
  plane(60, 34, 0, 5, new THREE.MeshStandardMaterial({ map: paveT, color: 0x9a8f80, roughness: 0.55 }), 0.01);
  const asphalt = new THREE.MeshStandardMaterial({ map: noiseTex("#1c1d22", [["#2e2f36", 900], ["#101014", 700]], 256, [6, 14]), roughness: 0.9 });
  plane(10, 28, 0, 36, asphalt, 0.012); plane(36, 56, -48, 18, asphalt, 0.012);
  plane(36, 58, 48, 18, new THREE.MeshStandardMaterial({ map: noiseTex("#15301a", [["#1d4a26", 1500], ["#0d2012", 800]], 256, [10, 10]), roughness: 1 }), 0.012);
  for (let z = 24; z < 47; z += 4) plane(0.2, 2, 0, z, std(0xf5e9a8, { emissive: 0x333300 }), 0.02); // lane marks
  for (let z = -8; z < 46; z += 8) for (const x of [-37, -45, -53, -61]) plane(0.1, 5, x, z, std(0xeeeeee), 0.02); // parking lines

  /* ───────── palace shell ───────── */
  // main hall, ring of walls
  wall(-24, -52, 24, -51.2, "n");
  // (north wall above; west wall segments with gaps: VIP door z[-47,-45], corridor z[-40,-35], office z[-30,-27])
  const west = [[-52, -47], [-45, -40], [-35, -30], [-27, -12]];
  for (const [a, b] of west) wall(-24, a, -23.2, b);
  lintel(-24, -47, -23.2, -45, 4.6); lintel(-24, -40, -23.2, -35, 4.6); lintel(-24, -30, -23.2, -27, 4.6);
  const east = [[-52, -30], [-26, -12]];
  for (const [a, b] of east) wall(23.2, a, 24, b);
  lintel(23.2, -30, 24, -26, 4.6);
  wall(-24, -12.8, -4, -12, "s"); wall(4, -12.8, 24, -12, "s"); lintel(-4, -12.8, 4, -12, 7.2, "s");
  // west wing (VIP / corridor / office) and east wing
  wall(-36, -52, -35.2, -40, "w"); wall(-36, -36, -35.2, -12, "w"); lintel(-36, -40, -35.2, -36, 4.6, "w");
  wall(-36, -52, -24, -51.2, "n"); wall(-36, -42.4, -24, -41.6); wall(-36, -35.4, -24, -34.6); wall(-36, -24.4, -24, -23.6);
  wall(-36, -12.8, -24, -12, "s"); box(12, 11, 11, -30, 5.5, -17.8, [damask, damask, sand, ceilM, damask, damask], { solid: true });
  wall(24, -52, 36, -51.2, "n"); wall(35.2, -52, 36, -12, "e"); wall(24, -12.8, 36, -12, "s");
  wall(24, -34.4, 36, -33.6); wall(24, -22.4, 36, -21.6);
  box(12, 11, 17, 30, 5.5, -43, [damask, damask, sand, ceilM, damask, damask], { solid: true }); box(12, 11, 9, 30, 5.5, -17, [damask, damask, sand, ceilM, damask, damask], { solid: true });
  // roof slab
  box(72, 0.8, 40, 0, 11.4, -32, [sand, sand, sand, ceilM, sand, sand], { c: false });
  // floors
  plane(72, 40, 0, -32, marble, 0.03);
  const carpet = plane(4.4, 36, 0, -30, std(0x8a0f2c, { roughness: 0.9 }), 0.045);
  carpet.receiveShadow = true;
  plane(0.3, 36, 2.3, -30, goldM, 0.05); plane(0.3, 36, -2.3, -30, goldM, 0.05);
  const woodM = new THREE.MeshStandardMaterial({ map: noiseTex("#4a2c17", [["#5d3a20", 700], ["#33200f", 700]], 256, [6, 6]), roughness: 0.5 });
  plane(12, 10, -30, -47, woodM, 0.05); plane(12, 11, -30, -29.5, std(0x6b6258, { roughness: 0.6 }), 0.05);
  plane(12, 7, -30, -38.5, std(0x3b3b44, { roughness: 0.55 }), 0.05); plane(12, 12, 30, -28, std(0x2a1d3a, { roughness: 0.5 }), 0.05);

  // exterior features: domes, chhatris, parapet
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: 0.85, roughness: 0.28, emissive: 0x3a2400 });
  for (const [x, z, r] of [[0, -32, 7.5], [-30, -32, 4.5], [30, -32, 4.5]] as const) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); d.position.set(x, 11.8, z); d.scale.y = 1.15; d.castShadow = true; scene.add(d);
    mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, r * 0.9, 8), goldM, x, 11.8 + r * 1.15 + r * 0.35, z);
  }
  for (const x of [-34, -18, 18, 34]) for (const z of [-50, -14]) {
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) box(0.35, 3.6, 0.35, x + dx, 13.6, z + dz, sand, { c: false });
    const d = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); d.position.set(x, 15.4, z); scene.add(d);
  }
  for (let x = -35; x <= 35; x += 1.5) box(0.9, 1.4, 0.4, x, 12.4, -12.2, sand, { c: false }); // crenellations
  // arches with glowing jaali on the front facade
  const arch = (w: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.absarc(0, h, r, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; };
  const aOuter = arch(3.2, 3.2, 1.6), aInner = arch(2.7, 3.0, 1.35); aOuter.holes.push(new THREE.Path(aInner.getPoints(24)));
  const aFrame = new THREE.ExtrudeGeometry(aOuter, { depth: 0.2, bevelEnabled: false }), aGlass = new THREE.ShapeGeometry(aInner);
  const jt = jaaliTexture(); jt.repeat.set(0.6, 0.6);
  const jaaliM = new THREE.MeshBasicMaterial({ map: jt, color: new THREE.Color(0xffa860).multiplyScalar(1.1), toneMapped: false });
  for (const x of [-32, -28, -20, -14, -8, 8, 14, 20, 28, 32]) {
    mesh(aFrame, goldM, x, 3.5, -11.9); mesh(aGlass, jaaliM, x, 3.5, -11.85);
  }
  const bigA = arch(9, 7.5, 4.5), bigAi = arch(8.4, 7.4, 4.2); bigA.holes.push(new THREE.Path(bigAi.getPoints(24)));
  mesh(new THREE.ExtrudeGeometry(bigA, { depth: 0.6, bevelEnabled: false }), goldM, 0, 0, -11.9);
  // entrance lanterns + steps
  for (const x of [-5.5, 5.5]) { box(0.5, 4.5, 0.5, x, 2.25, -11, goldM, { c: false }); mesh(new THREE.SphereGeometry(0.45, 12, 12), glow(0xffc766, 2.2), x, 4.9, -11); }
  box(12, 0.25, 2, 0, 0.12, -10.9, sand, { c: false }); box(10, 0.25, 1.4, 0, 0.3, -10.9, sand, { c: false });

  /* ───────── hall interior ───────── */
  // stage + mandap
  const stageM = new THREE.MeshPhysicalMaterial({ color: 0x7a1431, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0xff8fa3) });
  box(24, 0.9, 6.5, 0, 0.45, -48, stageM, { solid: true });
  for (const [x, z] of [[-6, -45.5], [6, -45.5], [-6, -50], [6, -50]] as const) box(0.45, 7.5, 0.45, x, 4.6, z, goldM);
  const domeP = [0, 0.7, 1.5, 2.1, 2.5].map((h, i) => new THREE.Vector2(7.6 - i * 1.7, 8.2 + h)); domeP.push(new THREE.Vector2(0.1, 11));
  const mdome = new THREE.Mesh(new THREE.LatheGeometry(domeP, 4), new THREE.MeshPhysicalMaterial({ color: 0x8c1235, roughness: 0.6, sheen: 1, side: THREE.DoubleSide })); mdome.position.set(0, -0.6, -48); mdome.rotation.y = Math.PI / 4; scene.add(mdome);
  const throneM = new THREE.MeshPhysicalMaterial({ color: 0x9d0208, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xff6b6b) });
  for (const s of [-1, 1]) { box(1.6, 0.8, 1.0, s * 1.0, 1.3, -48.3, throneM); box(1.6, 1.9, 0.22, s * 1.0, 2.2, -48.9, throneM); }
  // flower wall + hanging jhalar (instanced)
  const flowers = (n: number, palette: number[], r: number, place: (i: number, o: THREE.Object3D) => void) => {
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 1), std(0xffffff, { roughness: 0.6 }), n); const o = new THREE.Object3D(); const c = new THREE.Color();
    for (let i = 0; i < n; i++) { place(i, o); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.setHex(pick(palette)).offsetHSL(rnd(-0.02, 0.02), 0, rnd(-0.06, 0.05)); im.setColorAt(i, c); }
    scene.add(im); return im;
  };
  const pal = [0xff8c00, 0xffb703, 0xff6b00, 0xffffff, 0xff2d55, 0xf7a1b5];
  const cols = hi ? 60 : 36, rows = hi ? 22 : 12;
  flowers(cols * rows, pal, 0.18, (i, o) => { o.position.set(((i % cols) / (cols - 1)) * 21 - 10.5 + rnd(-0.05, 0.05), 1 + Math.floor(i / cols) * (8 / rows) + rnd(-0.05, 0.05), -51 + rnd(0, 0.15)); o.scale.setScalar(rnd(0.85, 1.5)); });
  const strands: [number, number][] = []; for (let x = -11; x <= 11; x += 0.45) strands.push([x, -44.6]); for (let x = -22; x <= 22; x += 0.8) strands.push([x, -13.7]);
  flowers(strands.length * 10, pal, 0.1, (i, o) => { const [x, z] = strands[Math.floor(i / 10)]; const k = i % 10; o.position.set(x + Math.sin(k * 0.7 + x) * 0.04, 10.6 - k * 0.45, z); o.scale.setScalar(rnd(0.8, 1.2)); });
  // drapes
  const curt = std(0x6b0f2a, { roughness: 0.65, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(10, 10, 60, 1); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 8) * 0.18); g.computeVertexNormals(); mesh(g, curt, s * 17, 5.4, -50.8); }
  // LED dance floor
  const [dc, dx] = canvas(256); const lc = ["#ff2e88", "#ffb703", "#12d8fa", "#8a5cff"];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { dx.fillStyle = "#0c0710"; dx.fillRect(i * 64, j * 64, 64, 64); dx.fillStyle = lc[(i + j * 2) % 4]; dx.fillRect(i * 64 + 4, j * 64 + 4, 56, 56); }
  const dtex = srgb(new THREE.CanvasTexture(dc));
  plane(16, 10, 0, -31, new THREE.MeshStandardMaterial({ map: dtex, emissive: 0xffffff, emissiveMap: dtex, emissiveIntensity: 0.45, roughness: 0.12 }), 0.06);
  // DJ booth
  box(5, 1.1, 1.6, -18, 0.55, -48.4, std(0x111118), { solid: true }); box(4.4, 0.06, 1.2, -18, 1.14, -48.4, glow(0x22d3ee, 1.4), { c: false });
  for (const x of [-21.4, -14.6]) box(1.2, 2.4, 1, x, 1.2, -48.4, std(0x0a0a0f), { solid: true });
  // food counters
  for (const z of [-46, -42, -38]) { box(5, 1.1, 1.4, 20, 0.55, z, std(0xefe6d2), { solid: true }); for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glow(0xffb347, 1.3), 18.5 + k * 1.1, 1.15, z); }
  // columns
  const colG = new THREE.CylinderGeometry(0.5, 0.56, 10.6, 32); const colB = new THREE.BoxGeometry(1.5, 0.5, 1.5);
  for (const x of [-22.6, 22.6]) for (const z of [-17, -23, -35, -41, -47]) { mesh(colG, marble, x, 5.3, z, { c: true }); mesh(colB, goldM, x, 0.28, z); mesh(colB, goldM, x, 10.8, z); }
  // tables + chairs
  const tbl: [number, number][] = [[-17, -20], [-17, -28], [-17, -36], [-11, -42], [17, -20], [17, -30], [17, -36], [-9, -18], [9, -18]];
  tbl.forEach(([x, z]) => colliders.push({ x0: x - 1.7, x1: x + 1.7, z0: z - 1.7, z1: z + 1.7 }));
  const linenG = new THREE.CylinderGeometry(1.2, 1.5, 0.92, 40, 1, true); const linenM = new THREE.MeshPhysicalMaterial({ color: 0xfff8ea, roughness: 0.85, sheen: 1, side: THREE.DoubleSide });
  const chairG = new THREE.BoxGeometry(0.48, 0.9, 0.48); const chairs = new THREE.InstancedMesh(chairG, goldM, tbl.length * 6); const o3 = new THREE.Object3D(); let ci = 0;
  tbl.forEach(([x, z]) => {
    mesh(linenG, linenM, x, 0.46, z, { c: true }); mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.04, 28), std(0x2f8f5b, { roughness: 0.6 }), x, 0.94, z);
    mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.75, 8), goldM, x, 1.3, z); mesh(new THREE.SphereGeometry(0.06, 8, 8), glow(0xffd37a, 1.5), x + 0.45, 1.02, z);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; o3.position.set(x + Math.cos(a) * 1.85, 0.45, z + Math.sin(a) * 1.85); o3.rotation.y = -a; o3.updateMatrix(); chairs.setMatrixAt(ci++, o3.matrix); }
  });
  scene.add(chairs);
  flowers(tbl.length * 30, pal, 0.09, (i, o) => { const [x, z] = tbl[Math.floor(i / 30)]; const u = Math.random() * 6.28, v = Math.random() * 1.2; o.position.set(x + Math.cos(u) * Math.sin(v) * 0.4, 1.8 + Math.cos(v) * 0.3, z + Math.sin(u) * Math.sin(v) * 0.4); });
  // chandeliers
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 8), glow(0xffe2a8, 2), 600); let bi = 0;
  const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0.2, clearcoat: 1, envMapIntensity: 2 }), 300); let di = 0;
  const chand: [number, number][] = [[0, -20], [0, -31], [0, -42]];
  for (const [x, z] of chand) {
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), goldM, x, 9.4, z);
    ([[1.9, 26, 8.0], [1.3, 18, 7.5], [0.7, 10, 7.0]] as const).forEach(([R, n, y]) => { const ring = mesh(new THREE.TorusGeometry(R, 0.05, 8, 40), goldM, x, y, z); ring.rotation.x = Math.PI / 2; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o3.position.set(x + Math.cos(a) * R, y + 0.12, z + Math.sin(a) * R); o3.rotation.set(0, 0, 0); o3.updateMatrix(); bulbs.setMatrixAt(bi++, o3.matrix); } });
    for (let k = 0; k < 70; k++) { const a = rnd(0, 6.28), R = rnd(0.3, 2.0); o3.position.set(x + Math.cos(a) * R, 7.9 - rnd(0.1, 1.5), z + Math.sin(a) * R); o3.rotation.set(rnd(0, 3), rnd(0, 3), 0); o3.scale.set(0.8, rnd(1.5, 3.2), 0.8); o3.updateMatrix(); drops.setMatrixAt(di++, o3.matrix); }
    const pl = new THREE.PointLight(0xffd7a0, 55, 26, 1.8); pl.position.set(x, 8, z); scene.add(pl);
  }
  o3.scale.set(1, 1, 1);
  for (let k = 0; k < 220; k++) { o3.position.set(rnd(-23, 23), rnd(9.2, 10.6), rnd(-50, -13)); o3.rotation.set(0, 0, 0); o3.scale.setScalar(rnd(0.4, 0.7)); o3.updateMatrix(); bulbs.setMatrixAt(bi++, o3.matrix); }
  bulbs.count = bi; drops.count = di; scene.add(bulbs, drops);

  /* ───────── side rooms ───────── */
  // VIP room: safe, table, sofa
  box(1.4, 1.4, 1.4, -35, 0.7, -46, std(0x2b2f36, { metalness: 0.8, roughness: 0.35 }), { solid: true }); // safe
  box(3, 0.9, 1.4, -30, 0.45, -49, std(0x3a2414, { roughness: 0.4 }), { solid: true }); // table
  box(0.7, 0.2, 0.5, -30, 1.0, -49, std(0x6b1020, { roughness: 0.5 })); // open box
  box(3.6, 0.9, 1.3, -30, 0.45, -43.4, std(0x5a1030, { roughness: 0.9 }), { solid: true }); // sofa
  const vipL = new THREE.PointLight(0xffc27a, 90, 16, 1.6); vipL.position.set(-30, 5, -46.5); scene.add(vipL);
  const vipDoorMesh = box(0.3, 4.4, 2, -23.6, 2.2, -46, std(0x4a2b12, { roughness: 0.45 }), { c: false });
  vipDoorMesh.geometry.translate(0, 0, 1);
  vipDoorMesh.position.z = -47;
  const vipBox: Box = { x0: -24, x1: -23.2, z0: -47, z1: -45, id: "vip" }; colliders.push(vipBox);
  mesh(new THREE.SphereGeometry(0.18, 10, 10), glow(0xff3344, 1.8), -23.35, 2.2, -45.3); // red lock light
  // corridor: fuse board + footprints
  box(0.4, 2, 1.4, -35.4, 1.6, -38, std(0x555a60, { metalness: 0.6 }), { c: false });
  const fp = std(0x2a1a0e, { roughness: 1 });
  for (let i = 0; i < 7; i++) { const p = mesh(new THREE.CircleGeometry(0.16, 8), fp, -27 - i * 1.2, 0.07, -38.6 + (i % 2) * 0.55); p.rotation.x = -Math.PI / 2; p.scale.set(1, 1.9, 1); }
  mesh(new THREE.SphereGeometry(0.1, 8, 8), glow(0xffaa33, 2), -28, 3.2, -38);
  // office
  box(2.6, 0.9, 1.2, -33, 0.45, -29.4, std(0x3a2a1a, { roughness: 0.5 }), { solid: true });
  const mon = box(1.0, 0.6, 0.06, -33.5, 1.4, -30.1, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x66ccff).multiplyScalar(1.6), toneMapped: false }), { c: false });
  box(1.6, 1.7, 1.2, -34, 0.85, -26, std(0x30343a, { metalness: 0.7 }), { solid: true }); // safe
  box(1.2, 2, 0.6, -28, 1, -33.8, std(0x555d66), { solid: true });
  const offL = new THREE.PointLight(0xc8e0ff, 55, 14, 1.6); offL.position.set(-30, 5, -29.5); scene.add(offL);
  // jewellery room
  for (const z of [-31, -27, -24]) { box(4.4, 1.1, 1.0, 30, 0.55, z, std(0x1a1218, { roughness: 0.3 }), { solid: true }); box(4.2, 0.06, 0.9, 30, 1.13, z, new THREE.MeshPhysicalMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.3, roughness: 0 })); for (let k = 0; k < 5; k++) mesh(new THREE.OctahedronGeometry(0.1), glow(0xffe28a, 2), 28.4 + k * 0.8, 1.2, z); }
  const jewL = new THREE.PointLight(0xffe0a0, 70, 15, 1.6); jewL.position.set(30, 5, -28); scene.add(jewL);

  /* ───────── outdoors ───────── */
  // fountain
  box(7, 0.6, 7, 0, 0.3, 4, sand, { solid: true }); mesh(new THREE.CylinderGeometry(3, 3, 0.5, 40), sand, 0, 0.5, 4, { c: true });
  mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 40), glow(0x2a9dff, 0.8), 0, 0.78, 4);
  mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.4, 12), sand, 0, 1.8, 4, { c: true }); mesh(new THREE.CylinderGeometry(1.2, 0.4, 0.3, 24), sand, 0, 3, 4);
  mesh(new THREE.SphereGeometry(0.28, 12, 12), glow(0x9fd8ff, 2), 0, 3.4, 4);
  const fl = new THREE.PointLight(0x66b8ff, 40, 16, 1.8); fl.position.set(0, 2.5, 4); scene.add(fl);
  // cars
  const carColors = [0x111111, 0xf5f5f5, 0x7b0d1e, 0x0b2a5a, 0xc0c4cc, 0x1d1d1d, 0xb8860b, 0x14532d];
  const makeCar = (x: number, z: number, ry: number, col: number) => {
    const g = new THREE.Group(); const body = new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.8, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.5), body); b.position.y = 0.62; b.castShadow = true; g.add(b);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 2.4), new THREE.MeshPhysicalMaterial({ color: 0x0b0e14, metalness: 0.2, roughness: 0.05, clearcoat: 1 })); cab.position.set(0, 1.18, -0.1); cab.castShadow = true; g.add(cab);
    for (const [wx, wz] of [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16), std(0x0c0c0c)); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.36, wz); g.add(w); }
    for (const hx of [-0.6, 0.6]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.05), glow(0xfff1c2, 2)); h.position.set(hx, 0.7, 2.27); g.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.05), glow(0xff2222, 1.4)); t.position.set(hx, 0.7, -2.27); g.add(t); }
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const sw = Math.abs(Math.sin(ry)), cw = Math.abs(Math.cos(ry)); const hx = 0.95 * cw + 2.25 * sw, hz = 0.95 * sw + 2.25 * cw;
    colliders.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });
  };
  [[-16, 8], [-16, 16], [16, 10], [16, 18], [-9, 29], [9, 33], [-9, 39], [9, 41]].forEach(([x, z], i) => makeCar(x, z, i % 2 ? 0 : Math.PI, carColors[i % carColors.length]));
  for (const x of [-42, -50, -58]) for (let z = -2; z < 42; z += 9) if (Math.random() < 0.8) makeCar(x + rnd(-0.2, 0.2), z + rnd(-0.3, 0.3), Math.random() < 0.5 ? 0 : Math.PI, pick(carColors));
  // perimeter walls + gate
  const pw = std(0xb89870, { roughness: 0.9 });
  const per = (x0: number, z0: number, x1: number, z1: number) => { box(x1 - x0, 4, z1 - z0, (x0 + x1) / 2, 2, (z0 + z1) / 2, pw, { solid: true }); };
  per(-66, 46.4, -4.5, 47.2); per(4.5, 46.4, 66, 47.2); per(-66, -55.6, 66, -54.8); per(-66.8, -55, -66, 47); per(66, -55, 66.8, 47);
  for (const x of [-5, 5]) { box(1.2, 6, 1.2, x, 3, 46.8, sand, { solid: true }); mesh(new THREE.SphereGeometry(0.5, 12, 12), glow(0xffc766, 2.2), x, 6.5, 46.8); }
  // hedges + trees + lanterns
  const hedge = std(0x1f5c2c, { roughness: 1 });
  for (const z of [-4, 6, 20, 32]) { box(14, 1.6, 1.2, 46, 0.8, z, hedge, { solid: true }); }
  for (let i = 0; i < 16; i++) {
    const x = rnd(34, 62), z = rnd(-6, 44); if (Math.hypot(x - 46, z - 14) < 8) continue;
    mesh(new THREE.CylinderGeometry(0.18, 0.26, 3, 8), std(0x4a2f1a), x, 1.5, z, { c: true }); const lf = mesh(new THREE.SphereGeometry(1.8, 12, 10), std(0x1b5e2b, { roughness: 1 }), x, 4, z, { c: true }); lf.scale.y = 1.2;
    colliders.push({ x0: x - 0.5, x1: x + 0.5, z0: z - 0.5, z1: z + 0.5 });
  }
  // gazebo + key planter
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(0.4, 4, 0.4, 48 + dx, 2, 10 + dz, sand, { solid: true });
  const gd = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); gd.position.set(48, 4, 10); gd.castShadow = true; scene.add(gd);
  box(8, 0.2, 8, 48, 0.1, 10, marble, { c: false });
  box(1.5, 0.8, 0.7, 46, 0.4, 14, std(0xa0522d), { solid: true }); flowers(40, [0xff4d8d, 0xffb703, 0xffffff], 0.12, (_i, o) => { o.position.set(45.4 + rnd(0, 1.2), 0.9 + rnd(0, 0.3), 13.7 + rnd(0, 0.6)); });
  // lamp posts + string lights
  const lampPos: [number, number][] = []; for (let z = 14; z < 46; z += 8) { lampPos.push([-6, z], [6, z]); } for (let x = 34; x <= 62; x += 7) lampPos.push([x, -6]); for (let x = -62; x <= -34; x += 7) lampPos.push([x, -6]);
  lampPos.forEach(([x, z]) => { mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), std(0x15151a, { metalness: 0.7 }), x, 2.1, z); mesh(new THREE.SphereGeometry(0.3, 12, 12), glow(0xffd28a, 2.2), x, 4.4, z); });
  const sl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 6), glow(0xffe6b0, 2.4), 800); let si = 0;
  for (let z = 14; z < 38; z += 8) for (let k = 0; k <= 24; k++) { const t = k / 24; o3.position.set(-6 + 12 * t, 4.3 - Math.sin(t * Math.PI) * -0.7 - 0.0, z); o3.position.y = 4.4 - Math.sin(t * Math.PI) * 0.6; o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); sl.setMatrixAt(si++, o3.matrix); }
  for (let x = -30; x <= 30; x += 1.2) { o3.position.set(x, 9.0 + Math.sin(x * 0.4) * 0.15, -12.6); o3.updateMatrix(); sl.setMatrixAt(si++, o3.matrix); }
  sl.count = si; scene.add(sl);
  for (const [x, z] of [[-14, -6], [14, -6]]) { const p = new THREE.PointLight(0xffc27a, 45, 22, 1.8); p.position.set(x, 4, z); scene.add(p); }
  for (const [x, z] of [[-46, 14], [48, 14]]) { const p = new THREE.PointLight(0xffd28a, 30, 24, 1.8); p.position.set(x, 4.5, z); scene.add(p); }

  /* ───────── crowd (instanced guests) ───────── */
  const nCrowd = hi ? 170 : 90;
  const cBody = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.24, 0.85, 4, 8), std(0xffffff, { roughness: 0.7 }), nCrowd);
  const cHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), std(0xffffff, { roughness: 0.6 }), nCrowd);
  const cData: { x: number; z: number; ph: number; dance: boolean; r: number }[] = [];
  const free = (x: number, z: number) => !colliders.some((b) => x > b.x0 - 0.7 && x < b.x1 + 0.7 && z > b.z0 - 0.7 && z < b.z1 + 0.7);
  const skinC = [0xc58c5c, 0xd9a074, 0xb9784a, 0xa8663a, 0xe0b48a], outC = [0xc2185b, 0x1d4ed8, 0xd97706, 0x15803d, 0x6d28d9, 0xb91c1c, 0x0e7490, 0xc2410c, 0x9d174d, 0xf2e3c2];
  const cc = new THREE.Color();
  for (let i = 0; i < nCrowd; i++) {
    let x = 0, z = 0, tries = 0, dance = false;
    do {
      const r = Math.random();
      if (r < 0.34) { x = rnd(-7, 7); z = rnd(-35.5, -26.5); dance = true; } // dance floor
      else if (r < 0.62) { x = rnd(-22, 22); z = rnd(-44, -14); } // hall
      else if (r < 0.84) { x = rnd(-20, 22); z = rnd(-4, 20); } // forecourt
      else { x = rnd(34, 62); z = rnd(-6, 44); } // garden
      tries++;
    } while (!free(x, z) && tries < 20);
    cData.push({ x, z, ph: rnd(0, 6.28), dance, r: rnd(0, 6.28) });
    cc.setHex(pick(outC)).offsetHSL(0, 0, rnd(-0.08, 0.08)); cBody.setColorAt(i, cc); cc.setHex(pick(skinC)); cHead.setColorAt(i, cc);
  }
  cBody.castShadow = true; scene.add(cBody, cHead);
  const dum = new THREE.Object3D();
  const updateCrowd = (t: number) => {
    for (let i = 0; i < cData.length; i++) {
      const c = cData[i]; const jump = c.dance ? Math.abs(Math.sin(t * 5 + c.ph)) * 0.12 : Math.sin(t * 1.4 + c.ph) * 0.012;
      dum.position.set(c.x, 0.9 + jump, c.z); dum.rotation.set(0, c.r + (c.dance ? Math.sin(t * 3 + c.ph) * 0.5 : 0), c.dance ? Math.sin(t * 5 + c.ph) * 0.12 : 0); dum.updateMatrix(); cBody.setMatrixAt(i, dum.matrix);
      dum.position.set(c.x, 1.78 + jump, c.z); dum.rotation.set(0, 0, 0); dum.updateMatrix(); cHead.setMatrixAt(i, dum.matrix);
    }
    cBody.instanceMatrix.needsUpdate = true; cHead.instanceMatrix.needsUpdate = true;
  };

  /* ───────── lights ───────── */
  scene.add(new THREE.HemisphereLight(0x6f86c9, 0x2b1a2e, 0.55));
  const moonL = new THREE.DirectionalLight(0x9db4ff, 0.8); moonL.position.set(-30, 50, -20); moonL.castShadow = true;
  moonL.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024); Object.assign(moonL.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 }); moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.05;
  scene.add(moonL, moonL.target);

  let vipOpen = 0, vipOpening = false;
  return {
    colliders, vipBox, vipDoorMesh, dtex,
    unlockVip() { vipOpening = true; const i = colliders.indexOf(vipBox); if (i >= 0) colliders.splice(i, 1); },
    update(t: number, dt: number, px: number, pz: number) {
      updateCrowd(t);
      moonL.position.set(px - 30, 50, pz - 20); moonL.target.position.set(px, 0, pz); moonL.target.updateMatrixWorld();
      dtex.offset.x = Math.sin(t * 0.3) * 0.02;
      if (vipOpening && vipOpen < 1) { vipOpen = Math.min(1, vipOpen + dt * 0.9); vipDoorMesh.rotation.y = -vipOpen * 1.6; }
      fl.intensity = 36 + Math.sin(t * 3) * 5;
    },
  };
}
