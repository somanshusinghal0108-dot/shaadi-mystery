"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const P = 70, R = 8, LIM = 225;
type Mode = "drive" | "park" | "fuel" | "speed" | "drift";
type Box = { x0: number; x1: number; z0: number; z1: number };
type CP = { x: number; z: number; min?: number };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const MODES: { id: Mode; name: string; icon: string; desc: string }[] = [
  { id: "drive", name: "Drive", icon: "🚗", desc: "Reach 3 checkpoints before time runs out." },
  { id: "park", name: "Parking", icon: "🅿️", desc: "Squeeze into the bay between parked cars." },
  { id: "fuel", name: "Fuel Saver", icon: "⛽", desc: "Reach the target without running dry. Smooth driving saves fuel." },
  { id: "speed", name: "Speed", icon: "⚡", desc: "Hit every gate at 70 km/h or faster." },
  { id: "drift", name: "Drift", icon: "🌀", desc: "Hold the handbrake and turn to score drift points." },
];
type Body = "hatch" | "sedan" | "sports" | "suv" | "truck";
const CARS: { n: string; body: Body; color: number; price: number; max: number; acc: number; steer: number; drift: number; fuel: number }[] = [
  { n: "City Zip", body: "hatch", color: 0xd94f4f, price: 0, max: 26, acc: 13, steer: 1.5, drift: 1, fuel: 1 },
  { n: "Metro Cruiser", body: "sedan", color: 0x3a6fd8, price: 0, max: 28, acc: 14, steer: 1.4, drift: 1, fuel: 1 },
  { n: "Rhino 4x4", body: "suv", color: 0x3aa86f, price: 100, max: 27, acc: 12, steer: 1.25, drift: 0.8, fuel: 1.4 },
  { n: "Hauler", body: "truck", color: 0xe58a2b, price: 80, max: 22, acc: 9, steer: 1.0, drift: 0.7, fuel: 1.6 },
  { n: "Thunder GT", body: "sports", color: 0xe0b53a, price: 150, max: 36, acc: 20, steer: 1.7, drift: 1.3, fuel: 1.3 },
  { n: "Drift King", body: "sports", color: 0x8a5fd0, price: 220, max: 32, acc: 17, steer: 1.95, drift: 1.9, fuel: 1.2 },
];
const STORY: { t: string; s: string; o: string; mode: Mode; time: number; ncp?: number; target?: number }[] = [
  { t: "Day One at the Academy", s: "You join Sunrise Driving Academy. Instructor Mehta tosses you the keys: \"Show me you can find your way around the city.\"", o: "Welcome to the city, rookie.", mode: "drive", time: 100, ncp: 3 },
  { t: "The Tight Spot", s: "The academy bus broke down outside Khanna Market. Park the school car in the one free bay before the traffic warden arrives.", o: "Smooth. Not a scratch.", mode: "park", time: 80 },
  { t: "Late for the Exam", s: "Your licence test starts across town and you overslept. Floor it: pass every gate at 70 km/h or more.", o: "You made it with seconds to spare.", mode: "speed", time: 70 },
  { t: "Fuel Light On", s: "On the way home the fuel light blinks. The next pump is far away. Drive gently and make it.", o: "The engine coughed, but you rolled in on fumes.", mode: "fuel", time: 150 },
  { t: "Drift Club Initiation", s: "The midnight drift club says: \"Score 1500 drift points and you're in.\" Hold the handbrake (Space or the DRIFT button) while turning.", o: "The crowd cheers. You're in the club!", mode: "drift", time: 80, target: 1500 },
  { t: "Parking Master", s: "The city parking contest gives you 50 seconds and zero margin for error. Judges are watching.", o: "The trophy is yours.", mode: "park", time: 50 },
  { t: "Race to the Wedding", s: "Your cousin's wedding starts in minutes and you have the car. Four stops: the bride, the cake, the band, the hall.", o: "You arrive as the baraat begins. Shaadi saved!", mode: "drive", time: 95, ncp: 4 },
];

function winTex() {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.fillStyle = "#d8d2c4"; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = "#3b5671"; x.fillRect(6 + i * 30, 8 + j * 28, 20, 18); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mkCar(color: number, body: Body = "hatch") {
  const g = new THREE.Group(); const m = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.35 });
  const d = { hatch: { L: 4.0, W: 2.0, bh: 0.9, ch: 0.8, cl: 2.0, cz: -0.1 }, sedan: { L: 4.6, W: 2.0, bh: 0.9, ch: 0.75, cl: 2.3, cz: -0.2 }, sports: { L: 4.4, W: 2.1, bh: 0.7, ch: 0.6, cl: 1.8, cz: -0.1 }, suv: { L: 4.6, W: 2.2, bh: 1.2, ch: 0.95, cl: 2.6, cz: -0.3 }, truck: { L: 5.6, W: 2.3, bh: 1.2, ch: 1.0, cl: 1.6, cz: 1.5 } }[body];
  const bd = new THREE.Mesh(new THREE.BoxGeometry(d.W, d.bh, d.L), m(color)); bd.position.y = 0.35 + d.bh / 2; g.add(bd);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(d.W - 0.2, d.ch, d.cl), m(color)); cab.position.set(0, 0.35 + d.bh + d.ch / 2, d.cz); g.add(cab);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(d.W - 0.18, d.ch * 0.65, d.cl - 0.2), m(0x1b2a3a)); gl.position.set(0, 0.35 + d.bh + d.ch * 0.55, d.cz); g.add(gl);
  if (body === "truck") { const cg = new THREE.Mesh(new THREE.BoxGeometry(d.W, 1.9, 3.2), m(0xd8d8d8)); cg.position.set(0, 1.9, -1.2); g.add(cg); }
  if (body === "sports") { const sp = new THREE.Mesh(new THREE.BoxGeometry(d.W, 0.08, 0.5), m(0x111111)); sp.position.set(0, 1.45, -d.L / 2 + 0.2); g.add(sp); for (const sx of [-0.8, 0.8]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.1), m(0x111111)); p.position.set(sx, 1.3, -d.L / 2 + 0.2); g.add(p); } }
  for (const sx of [-1, 1]) for (const sz of [-d.L / 2 + 0.9, d.L / 2 - 0.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(body === "suv" || body === "truck" ? 0.6 : 0.45, body === "suv" || body === "truck" ? 0.6 : 0.45, 0.35, 12), m(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(sx * (d.W / 2), 0.45, sz); g.add(w); }
  const em = (c: number) => new THREE.MeshBasicMaterial({ color: c }); for (const sx of [-0.7, 0.7]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.08), em(0xfff2c0)); hl.position.set(sx, 0.9, d.L / 2 + 0.02); g.add(hl); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.08), em(0xcc1111)); tl.position.set(sx, 0.9, -d.L / 2 - 0.02); g.add(tl); }
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g;
}

export default function Drive() {
  const mount = useRef<HTMLDivElement>(null);
  const K = useRef({ l: false, r: false, g: false, b: false, s: false, rev: false, steer: 0 });
  const api = useRef<{ start: (m: Mode, o?: { time?: number; ncp?: number; target?: number; chap?: number }) => void; paint: (i: number) => void }>({ start() {}, paint() {} });
  const wheel = useRef<HTMLDivElement>(null);
  const [coins, setCoins] = useState(0); const [owned, setOwned] = useState<number[]>([0, 1]); const [stars, setStars] = useState<number[]>([]); const [intro, setIntro] = useState<number | null>(null); const [sel, setSel] = useState(0);
  const [ui, setUi] = useState({ phase: "menu", chap: -1, outro: "", dscore: 0, dcomb: 1, target: 0, mode: "drive" as Mode, time: 0, fuel: 100, speed: 0, ang: 0, dist: 0, cp: 0, ncp: 3, msg: "", stars: 0, reward: 0, why: "", hold: 0, gear: "D" });
  useEffect(() => { setCoins(Number(localStorage.getItem("drcoin") || 0)); const o = JSON.parse(localStorage.getItem("drown2") || "[0,1]"); setOwned(o); const sl = Number(localStorage.getItem("drsel2") || 0); setSel(sl); api.current.paint(sl); setStars(JSON.parse(localStorage.getItem("drstory") || "[]")); }, []);
  const stRef = useRef({ coins: 0 }); stRef.current.coins = coins;

  useEffect(() => {
    const el = mount.current!, coarse = matchMedia("(pointer:coarse)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: !coarse }); renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2)); renderer.setSize(el.clientWidth, el.clientHeight); renderer.shadowMap.enabled = !coarse; renderer.toneMapping = THREE.ACESFilmicToneMapping; el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ec9e8); scene.fog = new THREE.Fog(0x9ec9e8, 70, 280);
    const cam = new THREE.PerspectiveCamera(62, el.clientWidth / el.clientHeight, 0.5, 400);
    scene.add(new THREE.HemisphereLight(0xdfefff, 0x6b6a60, 1.4)); const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.castShadow = !coarse; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -60; sc.right = sc.top = 60; sc.far = 400; scene.add(sun, sun.target);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x8e9a86 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; scene.add(gnd);
    const roadM = new THREE.MeshStandardMaterial({ color: 0x33363c, roughness: 0.9 }), lineM = new THREE.MeshBasicMaterial({ color: 0xe9c445 });
    for (let i = -3; i <= 3; i++) for (const h of [true, false]) {
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(h ? 460 : R * 2, h ? R * 2 : 460), roadM); rd.rotation.x = -Math.PI / 2; rd.position.set(h ? 0 : i * P, 0.03, h ? i * P : 0); scene.add(rd);
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(h ? 460 : 0.3, h ? 0.3 : 460), lineM); ln.rotation.x = -Math.PI / 2; ln.position.set(h ? 0 : i * P, 0.05, h ? i * P : 0); scene.add(ln);
    }
    const boxes: Box[] = [], tex = winTex(), pal = [0xd8cfc0, 0xb8b2a8, 0xc9a98a, 0x9aa6b0, 0xcfc6ae];
    for (let bi = -3; bi < 3; bi++) for (let bj = -3; bj < 3; bj++) for (const [ox, oz] of [[-15.5, -15.5], [15.5, -15.5], [-15.5, 15.5], [15.5, 15.5]]) {
      const w = rnd(20, 27), d = rnd(20, 27), h = rnd(10, 40), x = (bi + 0.5) * P + ox, z = (bj + 0.5) * P + oz; const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / 7, h / 7);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: pal[(Math.random() * 5) | 0], map: t })); b.position.set(x, h / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b); boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    }
    const S = { phase: "menu", mode: "drive" as Mode, x: 0, z: 20, yaw: 0, sp: 0, time: 60, fuel: 100, cps: [] as CP[], ci: 0, msg: "", msgT: 0, hold: 0, hitT: 0, hits: 0, bay: { x: 0, z: 0 }, car: 0, ls: 0, dscore: 0, dcomb: 1, dgap: 0, target: 0, t0: 85, chap: -1 };
    let car = mkCar(CARS[0].color, CARS[0].body); scene.add(car);
    const stat: { x: number; z: number; r: number; m?: THREE.Object3D }[] = []; const bayG = new THREE.Group(); scene.add(bayG); bayG.visible = false;
    const tcol = [0x3a6fd8, 0xe0b53a, 0x3aa86f, 0x888888, 0xff8a3d, 0x8a5fd0];
    type T = { m: THREE.Group; ax: "x" | "z"; dir: number; lane: number; p: number; v: number; stop: number; x: number; z: number };
    const traffic: T[] = []; for (let k = 0; k < 14; k++) { const ax = k % 2 ? "x" : "z" as "x" | "z", dir = Math.random() < 0.5 ? 1 : -1, line = ((Math.random() * 7) | 0) - 3; const g = mkCar(tcol[k % 6]); scene.add(g); traffic.push({ m: g, ax, dir, lane: line * P + (ax === "x" ? dir * 4 : -dir * 4), p: rnd(-200, 200), v: rnd(8, 13), stop: 0, x: 0, z: 0 }); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.3, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd23f })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 50, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 25;
    const mk = new THREE.Group(); mk.add(ring, beam); mk.visible = false; scene.add(mk);
    const say = (m: string) => { S.msg = m; S.msgT = 2.5; };
    const rint = () => ({ x: (((Math.random() * 7) | 0) - 3) * P, z: (((Math.random() * 7) | 0) - 3) * P });
    const far = (d: number): CP => { let p = rint(); while (Math.hypot(p.x - S.x, p.z - S.z) < d) p = rint(); return p; };
    const clearStat = () => { stat.forEach(s => s.m && scene.remove(s.m)); stat.length = 0; bayG.clear(); bayG.visible = false; };
    const setCar = (i: number) => { scene.remove(car); car = mkCar(CARS[i].color, CARS[i].body); scene.add(car); S.car = i; };
    api.current.paint = setCar; setCar(Number(localStorage.getItem("drsel2") || 0));
    api.current.start = (mode: Mode, o = {}) => {
      clearStat(); Object.assign(S, { phase: "play", mode, x: 0, z: 20, yaw: 0, sp: 0, ls: 0, ci: 0, hold: 0, hits: 0, fuel: 100, msg: "", dscore: 0, dcomb: 1, dgap: 0, target: o.target || 0, chap: o.chap ?? -1 });
      if (mode === "drive") { S.time = o.time || 85; S.cps = Array.from({ length: o.ncp || 3 }, () => far(70)); }
      if (mode === "fuel") { S.time = o.time || 140; S.cps = [far(240)]; }
      if (mode === "drift") { S.time = o.time || 80; S.target = o.target || 1500; S.cps = [{ x: 0, z: 0 }]; }
      if (mode === "speed") { S.time = o.time || 70; S.x = 0; S.z = -200; S.cps = [{ x: 0, z: -110, min: 70 }, { x: 0, z: -10, min: 70 }, { x: 0, z: 90, min: 70 }, { x: 0, z: 190, min: 70 }]; }
      if (mode === "park") {
        S.time = o.time || 70; const i = ((Math.random() * 5) | 0) - 2, z0 = (((Math.random() * 5) | 0) - 2) * P + P / 2, bx = i * P + 5.8; S.bay = { x: bx, z: z0 }; S.cps = [{ x: bx, z: z0 }]; S.x = i * P - 4; S.z = z0 - 40; S.yaw = 0;
        const lm = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (const [w, d, px, pz] of [[3, 0.2, 0, -3], [3, 0.2, 0, 3], [0.2, 6, -1.5, 0], [0.2, 6, 1.5, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), lm); b.position.set(bx + px, 0.07, z0 + pz); bayG.add(b); } bayG.visible = true;
        for (const dz of [-7, 7]) { const pc = mkCar(tcol[(Math.random() * 6) | 0]); pc.position.set(bx, 0, z0 + dz); scene.add(pc); stat.push({ x: bx, z: z0 + dz, r: 2.3, m: pc }); }
      }
      S.t0 = S.time;
      say(mode === "park" ? "Park inside the white box" : mode === "speed" ? "Go fast! 70+ km/h at each gate" : mode === "drift" ? "Hold handbrake + steer to drift" : "Follow the arrow");
    };
    const km: Record<string, string> = { w: "g", arrowup: "g", s: "b", arrowdown: "b", a: "l", arrowleft: "l", d: "r", arrowright: "r", " ": "s", r: "rev" };
    const kd = (e: KeyboardEvent) => { const k = km[e.key.toLowerCase()]; if (!k) return; e.preventDefault(); if (k === "rev") { if (e.type === "keydown" && !e.repeat) K.current.rev = !K.current.rev; } else (K.current as any)[k] = e.type === "keydown"; };
    addEventListener("keydown", kd); addEventListener("keyup", kd);
    const rs = () => { renderer.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); }; addEventListener("resize", rs);
    const finish = (win: boolean, why: string) => {
      S.phase = "over"; let stars = 0;
      if (win) { const f = S.mode === "fuel" ? S.fuel / 100 : S.time / S.t0; stars = f > 0.5 ? 3 : f > 0.25 ? 2 : 1; if (S.hits > 3) stars = Math.max(1, stars - 1); }
      const reward = stars * 15 + (win ? 10 : 0); const nc = stRef.current.coins + reward; stRef.current.coins = nc; localStorage.setItem("drcoin", String(nc));
      let outro = ""; if (S.chap >= 0 && win) { outro = STORY[S.chap].o; let st: number[] = []; try { st = JSON.parse(localStorage.getItem("drstory") || "[]"); } catch {} st[S.chap] = Math.max(st[S.chap] || 0, stars); localStorage.setItem("drstory", JSON.stringify(st)); setStars([...st]); }
      setUi(u => ({ ...u, phase: "over", stars, reward, why, mode: S.mode, outro, chap: S.chap })); setCoins(nc);
    };
    let last = performance.now(), uiT = 0, raf = 0; const camP = new THREE.Vector3(0, 6, -10);
    const loop = () => {
      raf = requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; const k = K.current;
      if (!k.l && !k.r && Math.abs(k.steer) > 0.01 && !(wheel.current as any)?._drag) k.steer *= 1 - Math.min(1, 6 * dt);
      if (S.phase === "play") {
        const cs = CARS[S.car], dirn = k.rev ? -1 : 1, spd0 = Math.abs(S.sp), hand = k.s && spd0 > 6, dm = S.mode === "drift";
        if (k.g) S.sp += dirn * cs.acc * dt; if (k.b) S.sp *= 1 - 3.2 * dt; if (k.s) S.sp *= 1 - (dm ? 0.5 : 5) * dt; if (!k.g) S.sp *= 1 - 0.5 * dt;
        S.sp = Math.max(-8, Math.min(cs.max, S.sp)); if (S.mode === "park") S.sp = Math.max(-8, Math.min(14, S.sp));
        const st = k.l ? 1 : k.r ? -1 : k.steer; S.yaw += st * Math.min(1, spd0 / 5) * cs.steer * (hand ? 1.35 : 1) * dt * (S.sp >= 0 ? 1 : -1);
        const pw = dm && k.g && spd0 > 16, sk = hand ? 2.4 * cs.drift : pw ? 1.6 * cs.drift : 0.5, dc = hand ? 1.1 : pw ? 2 : 5.5;
        S.ls += st * S.sp * sk * dt; S.ls *= Math.exp(-dc * dt); S.ls = Math.max(-0.65 * spd0, Math.min(0.65 * spd0, S.ls));
        S.x += (Math.sin(S.yaw) * S.sp - Math.cos(S.yaw) * S.ls) * dt; S.z += (Math.cos(S.yaw) * S.sp + Math.sin(S.yaw) * S.ls) * dt; S.hitT -= dt;
        if (dm) { const sl = Math.abs(S.ls); if (sl > 2.5 && spd0 > 8) { S.dcomb = Math.min(5, S.dcomb + dt * 0.6); S.dscore += sl * spd0 * 0.12 * S.dcomb * dt; S.dgap = 0; } else { S.dgap += dt; if (S.dgap > 1) S.dcomb = 1; } if (S.dscore >= S.target) finish(true, "Drift master!"); }
        if (S.mode === "fuel") S.fuel -= (0.5 + Math.abs(S.sp) * 0.035 + (k.g ? 0.9 : 0)) * dt * 1.6 * CARS[S.car].fuel;
        if (Math.abs(S.x) > LIM) { S.x = Math.sign(S.x) * LIM; S.sp *= 0.5; } if (Math.abs(S.z) > LIM) { S.z = Math.sign(S.z) * LIM; S.sp *= 0.5; }
        const hit = (v: number) => { if (S.hitT <= 0 && v > 5) { S.hitT = 0.8; S.hits++; say("Bump!"); } };
        for (const b of boxes) { const cx = Math.max(b.x0, Math.min(S.x, b.x1)), cz = Math.max(b.z0, Math.min(S.z, b.z1)), dx = S.x - cx, dz = S.z - cz, d = Math.hypot(dx, dz); if (d < 2.1) { const nx = d > 0.001 ? dx / d : 1, nz = d > 0.001 ? dz / d : 0; S.x += nx * (2.1 - d); S.z += nz * (2.1 - d); hit(Math.abs(S.sp)); S.sp *= 0.3; } }
        for (const o of [...stat, ...traffic.map(t => ({ x: t.x, z: t.z, r: 2.2 }))]) { const dx = S.x - o.x, dz = S.z - o.z, d = Math.hypot(dx, dz), rr = o.r + 1.4; if (d < rr) { S.x += (dx / (d || 1)) * (rr - d); S.z += (dz / (d || 1)) * (rr - d); hit(Math.abs(S.sp) + 3); S.sp *= 0.4; } }
        S.time -= dt; S.msgT -= dt;
        const cp = S.cps[S.ci], dist = Math.hypot(S.x - cp.x, S.z - cp.z); mk.visible = S.mode !== "park" && S.mode !== "drift"; mk.position.set(cp.x, 0, cp.z);
        const kmh = Math.abs(S.sp) * 3.6;
        if (S.mode === "park") { const dyaw = Math.abs(wrap(S.yaw)); const ok = dist < 1.3 && Math.min(dyaw, Math.PI - dyaw) < 0.3 && Math.abs(S.sp) < 1.2; S.hold = ok ? S.hold + dt : 0; bayG.children.forEach(c => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(ok ? 0x4ade80 : 0xffffff)); if (S.hold > 1) finish(true, "Perfectly parked!"); }
        else if (S.mode !== "drift" && dist < 7) { if (cp.min && kmh < cp.min) { if (S.msgT <= 0) say(`Too slow! Need ${cp.min} km/h`); } else { S.ci++; if (S.ci >= S.cps.length) finish(true, "Destination reached!"); else say(`Checkpoint ${S.ci}/${S.cps.length}`); } }
        if (S.time <= 0) finish(false, "Time's up"); if (S.mode === "fuel" && S.fuel <= 0) finish(false, "Out of fuel"); if (S.hits >= 8) finish(false, "Too many crashes");
        uiT += dt; if (uiT > 0.1) { uiT = 0; setUi(u => ({ ...u, phase: S.phase, mode: S.mode, time: Math.max(0, S.time), fuel: Math.max(0, S.fuel), speed: kmh, ang: wrap(Math.atan2(cp.x - S.x, cp.z - S.z) - S.yaw), dist, cp: S.ci, ncp: S.cps.length, msg: S.msgT > 0 ? S.msg : "", hold: S.hold, gear: K.current.rev ? "R" : "D", dscore: S.dscore, dcomb: S.dcomb, target: S.target })); }
      }
      for (const t of traffic) { const near = Math.hypot(t.x - S.x, t.z - S.z) < 16; if (t.stop > 0) t.stop -= dt; else { t.p += t.dir * t.v * (near ? 0.4 : 1) * dt; if (t.p > 235) t.p = -235; if (t.p < -235) t.p = 235; } t.x = t.ax === "x" ? t.p : t.lane; t.z = t.ax === "x" ? t.lane : t.p; t.m.position.set(t.x, 0, t.z); t.m.rotation.y = t.ax === "x" ? (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (t.dir > 0 ? 0 : Math.PI); }
      car.position.set(S.x, 0, S.z); car.rotation.y = S.yaw; mk.rotation.y += dt;
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), top = S.mode === "park"; camP.lerp(new THREE.Vector3(S.x - fx * (top ? 4 : 11), top ? 16 : 6.5, S.z - fz * (top ? 4 : 11)), 1 - Math.pow(0.001, dt)); cam.position.copy(camP); cam.lookAt(S.x + fx * 5, 1, S.z + fz * 5);
      sun.position.set(S.x + 80, 140, S.z + 50); sun.target.position.set(S.x, 0, S.z); renderer.render(scene, cam);
    };
    loop(); (window as any).__dr = process.env.NODE_ENV !== "production" ? { S } : undefined;
    return () => { cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", kd); removeEventListener("resize", rs); renderer.dispose(); el.removeChild(renderer.domElement); };
  }, []);

  const hold = (k: "g" | "b" | "s") => ({ onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); K.current[k] = true; }, onPointerUp: () => { K.current[k] = false; }, onPointerLeave: () => { K.current[k] = false; }, onPointerCancel: () => { K.current[k] = false; } });
  const wd = (e: React.PointerEvent, on: boolean) => { const el = wheel.current as any; if (!el) return; if (e.type === "pointerdown") { el._drag = true; el.setPointerCapture(e.pointerId); } if (el._drag && on) { const r = el.getBoundingClientRect(); K.current.steer = Math.max(-1, Math.min(1, -((e.clientX - (r.left + r.width / 2)) / (r.width * 0.4)))); } if (!on) el._drag = false; };
  const buy = (i: number) => { const c = CARS[i]; const pick = () => { setSel(i); localStorage.setItem("drsel2", String(i)); api.current.paint(i); }; if (owned.includes(i)) { pick(); return; } if (coins >= c.price) { const nc = coins - c.price, no = [...owned, i]; setCoins(nc); setOwned(no); localStorage.setItem("drcoin", String(nc)); localStorage.setItem("drown2", JSON.stringify(no)); pick(); } };
  
  const btn = "select-none touch-none rounded-2xl bg-white/20 backdrop-blur border border-white/40 text-white font-bold flex items-center justify-center active:bg-white/45";
  const play = ui.phase === "play";
  return (
    <div className="fixed inset-0 bg-black overflow-hidden touch-none select-none">
      <div ref={mount} className="absolute inset-0" />
      {play && <>
        <div className="absolute top-3 left-3 right-3 flex justify-between text-white pointer-events-none">
          <div className="rounded-xl bg-black/50 px-3 py-2"><div className="text-[10px] tracking-widest text-yellow-300 uppercase">{ui.mode}</div><div className="text-xs">{ui.mode === "park" ? "Align & stop" : ui.mode === "drift" ? "Score drift points" : `Checkpoint ${Math.min(ui.cp + 1, ui.ncp)}/${ui.ncp}`}</div><div className="text-[11px] opacity-70">{Math.round(ui.dist)} m</div></div>
          <div className="rounded-xl bg-black/50 px-4 py-2 text-center"><div className={`text-2xl font-bold ${ui.time < 12 ? "text-red-400" : ""}`}>{Math.ceil(ui.time)}s</div></div>
          <div className="rounded-xl bg-black/50 px-3 py-2 w-28 text-right"><div className="text-xl font-bold">{Math.round(ui.speed)}<span className="text-[10px] opacity-70"> km/h</span></div>{ui.mode === "fuel" && <div className="h-2 rounded bg-white/20 mt-1"><div className="h-2 rounded" style={{ width: ui.fuel + "%", background: ui.fuel > 25 ? "#facc15" : "#ef4444" }} /></div>}</div>
        </div>
        <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-none"><div style={{ transform: `rotate(${(-ui.ang * 180) / Math.PI}deg)` }} className="text-4xl text-yellow-300 drop-shadow">▲</div></div>
        {ui.msg && <div className="absolute top-40 left-1/2 -translate-x-1/2 rounded-full bg-black/60 text-white px-4 py-2 text-sm pointer-events-none">{ui.msg}</div>}
        {ui.mode === "drift" && <div className="absolute top-56 left-1/2 -translate-x-1/2 text-center pointer-events-none"><div className="text-3xl font-extrabold text-yellow-300">{Math.floor(ui.dscore)}<span className="text-sm text-white/70"> / {ui.target}</span></div><div className="text-sm font-bold text-pink-300">x{ui.dcomb.toFixed(1)} combo</div></div>}
        {ui.mode === "park" && ui.hold > 0 && <div className="absolute top-52 left-1/2 -translate-x-1/2 text-green-300 font-bold">Hold still…</div>}
        <div ref={wheel} onPointerDown={e => wd(e, true)} onPointerMove={e => wd(e, true)} onPointerUp={e => wd(e, false)} onPointerCancel={e => wd(e, false)} className="absolute bottom-6 left-5 w-28 h-28 rounded-full border-[10px] border-neutral-300/80 bg-black/20 touch-none flex items-center justify-center" style={{ transform: `rotate(${-K.current.steer * 100}deg)` }}><div className="w-full h-3 bg-neutral-300/80 absolute" /><div className="h-1/2 w-3 bg-neutral-300/80 absolute bottom-0" /></div>
        <div className="absolute bottom-6 right-4 flex gap-3 items-end">
          <div onClick={() => { K.current.rev = !K.current.rev; }} className={btn + " w-14 h-14 text-lg"}>{ui.gear}</div>
          <div {...hold("s")} className={btn + " w-16 h-16 text-xs !bg-pink-500/50"}>DRIFT</div><div {...hold("b")} className={btn + " w-20 h-20 text-sm"}>BRAKE</div><div {...hold("g")} className={btn + " w-24 h-24 text-lg !bg-emerald-500/50"}>GAS</div>
        </div>
      </>}
      {!play && intro !== null && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-white p-6"><div className="max-w-sm text-center">
          <div className="text-xs tracking-widest text-yellow-300">CHAPTER {intro + 1}</div><h2 className="text-3xl font-extrabold mt-1">{STORY[intro].t}</h2>
          <p className="text-white/80 mt-3 text-sm leading-relaxed">{STORY[intro].s}</p>
          <button onClick={() => { const c = STORY[intro]; setIntro(null); api.current.start(c.mode, { time: c.time, ncp: c.ncp, target: c.target, chap: intro }); }} className="mt-6 px-8 py-3 rounded-full bg-gradient-to-r from-pink-500 to-orange-400 font-bold text-lg">Start</button>
          <button onClick={() => setIntro(null)} className="block mx-auto mt-3 text-xs text-white/50 underline">Back</button>
        </div></div>
      )}
      {!play && intro === null && (
        <div className="absolute inset-0 overflow-auto bg-black/65 text-white p-5"><div className="max-w-md mx-auto text-center">
          <h1 className="text-4xl font-extrabold mt-4">Bengaluru Driving</h1>
          <div className="text-yellow-300 text-sm mt-1">🪙 {coins} coins · {CARS[sel].n}</div>
          {ui.phase === "over" && <div className="mt-4 rounded-xl bg-white/10 p-4"><div className="text-xl font-bold">{ui.why}</div>{ui.outro && <div className="text-sm italic text-white/80 mt-1">“{ui.outro}”</div>}<div className="text-3xl mt-1">{[1, 2, 3].map(i => i <= ui.stars ? "⭐" : "☆")}</div><div className="text-sm opacity-80">+{ui.reward} coins</div></div>}
          <h2 className="mt-6 text-left text-sm font-bold text-yellow-300">STORY</h2>
          <div className="mt-2 grid gap-2">{STORY.map((c, i) => { const open = i === 0 || (stars[i - 1] || 0) > 0; return <button key={i} disabled={!open} onClick={() => setIntro(i)} className={`rounded-xl border p-3 text-left flex items-center gap-3 ${open ? "bg-white/10 border-white/20 active:bg-white/25" : "opacity-40 border-white/10"}`}><div className="text-2xl">{open ? MODES.find(m => m.id === c.mode)!.icon : "🔒"}</div><div className="flex-1"><div className="text-[10px] opacity-60">CHAPTER {i + 1}</div><div className="font-bold text-sm">{c.t}</div></div><div className="text-xs">{[1, 2, 3].map(n => n <= (stars[i] || 0) ? "⭐" : "☆")}</div></button>; })}</div>
          <h2 className="mt-6 text-left text-sm font-bold text-yellow-300">FREE PLAY</h2>
          <div className="mt-2 grid grid-cols-2 gap-3">{MODES.map(m => <button key={m.id} onClick={() => { api.current.start(m.id); }} className="rounded-2xl bg-white/10 border border-white/20 p-4 text-left active:bg-white/25"><div className="text-3xl">{m.icon}</div><div className="font-bold mt-1">{m.name}</div><div className="text-[11px] opacity-70 mt-1">{m.desc}</div></button>)}</div>
          <h2 className="mt-6 text-left text-sm font-bold text-yellow-300">GARAGE</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">{CARS.map((c, i) => <button key={i} onClick={() => buy(i)} className={`rounded-xl p-3 text-left border ${sel === i ? "border-yellow-300 bg-white/10" : "border-white/20"}`}><div className="h-5 rounded mb-2" style={{ background: "#" + c.color.toString(16).padStart(6, "0") }} /><div className="font-bold text-sm">{c.n}</div><div className="text-[10px] opacity-70 capitalize">{c.body}</div>{([["Speed", c.max / 36], ["Handling", c.steer / 2], ["Drift", c.drift / 1.9]] as [string, number][]).map(([n, v]) => <div key={n} className="flex items-center gap-1 mt-1"><div className="text-[9px] w-12 opacity-70">{n}</div><div className="flex-1 h-1.5 rounded bg-white/15"><div className="h-1.5 rounded bg-sky-400" style={{ width: Math.min(100, v * 100) + "%" }} /></div></div>)}<div className="text-[11px] mt-2">{owned.includes(i) ? (sel === i ? "✔ Selected" : "Tap to use") : `🪙 ${c.price}${coins >= c.price ? " · tap to buy" : ""}`}</div></button>)}</div>
          <div className="mt-6 text-xs text-white/50">A/D or ←/→ steer · W gas · S brake · R reverse · Space handbrake (drift) · Phone: drag the wheel</div>
          <a href="/" className="block mt-3 mb-6 text-xs text-white/50 underline">All games</a>
        </div></div>
      )}
    </div>
  );
}
