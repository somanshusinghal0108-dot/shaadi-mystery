"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { speak, stopSpeaking, unlockVoice } from "@/lib/voice";

type Pt = { name: string; age: number; issue: string; radio: string; thanks: string };
const TPL: Pt[] = [
  { name: "Ramesh", age: 58, issue: "chest pain", radio: "Dispatch to Doctor: Ramesh, 58, chest pain near the signal. Move fast, Doctor!", thanks: "Doctor, my heart still beats because of you." },
  { name: "Priya", age: 27, issue: "labour pains", radio: "Priya is in labour and the roads are flooding. Get there before the baby does!", thanks: "We have a daughter. Thank you, Doctor!" },
  { name: "Imran", age: 34, issue: "bike accident", radio: "Imran skidded on the wet road. Conscious but bleeding. Go go go!", thanks: "I thought I was finished. You drove like lightning." },
  { name: "Savitri", age: 71, issue: "stroke symptoms", radio: "Savitri's family says her speech is slurring. Minutes matter. Hurry!", thanks: "She is talking again. God bless you, Doctor." },
  { name: "Arjun", age: 9, issue: "asthma attack", radio: "Little Arjun cannot breathe. His mother is waiting at the junction. Hurry!", thanks: "Arjun is breathing easy. Thank you so much!" },
  { name: "Kavita", age: 45, issue: "severe allergic reaction", radio: "Kavita ate something and her face is swelling. Anaphylaxis risk. Rush!", thanks: "You saved my life tonight, Doctor." },
];


const P = 70, R = 8, LIM = 225;
type Box = { x0: number; x1: number; z0: number; z1: number };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function winTex() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d")!; x.fillStyle = "#1d1f26"; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = Math.random() < 0.4 ? "#ffcf7a" : "#0a1020"; x.fillRect(6 + i * 30, 8 + j * 28, 20, 18); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

function mkCar(color: number, amb: boolean) {
  const g = new THREE.Group();
  const m = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, amb ? 4.8 : 4.2), m(color)); body.position.y = 0.9; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2, amb ? 1.5 : 0.9, amb ? 2.6 : 2.2), m(amb ? 0xffffff : color)); cab.position.set(0, amb ? 2 : 1.75, amb ? -0.6 : -0.2); g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.5, 1), m(0x1b2a3a)); glass.position.set(0, amb ? 2.1 : 1.8, amb ? 0.9 : 0.8); g.add(glass);
  for (const sx of [-1, 1]) for (const sz of [-1.4, 1.4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12), m(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.1, 0.5, sz); g.add(w); }
  const em = (c: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.5), toneMapped: false });
  for (const sx of [-0.8, 0.8]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.08), em(0xfff2c0)); hl.position.set(sx, 0.95, amb ? 2.42 : 2.12); g.add(hl); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.08), em(0xff1a1a)); tl.position.set(sx, 0.95, amb ? -2.42 : -2.12); g.add(tl); }
  let lights: THREE.Mesh[] = [];
  if (amb) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.25, 4.2), m(0xd62839)); st.position.set(0, 0.9, -0.1); g.add(st);
    for (const sx of [-1.12, 1.12]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.25), m(0xd62839)); const v = h.clone(); v.scale.set(1, 0.3, 3); v.position.set(sx, 1.5, -1.3); h.position.set(sx, 1.5, -1.3); h.scale.set(1, 1, 1); g.add(h); g.add(v); }
    for (const [sx, c] of [[-0.55, 0xff2233], [0.55, 0x2255ff]] as [number, number][]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.28, 0.4), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 })); l.position.set(sx, 2.95, -0.7); g.add(l); lights.push(l);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), m(0xd9a679)); head.position.set(-0.45, 2.3, 0.55); g.add(head);
  }
  return { g, lights };
}

export default function Doctor() {
  const mount = useRef<HTMLDivElement>(null);
  const keys = useRef({ l: false, r: false, g: false, b: false, s: false });
  const api = useRef<{ start: () => void }>({ start() {} });
  const mini = useRef<HTMLCanvasElement>(null);
  const [muted, setMuted] = useState(false); const mutedR = useRef(false);
  const [ui, setUi] = useState({ phase: "menu", score: 0, time: 0, hp: 100, dist: 0, ang: 0, carry: false, speed: 0, msg: "", n: 0, best: 0, radio: "", ai: false, issue: "" });

  useEffect(() => {
    const el = mount.current!;
    const coarse = matchMedia("(pointer:coarse)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: !coarse });
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
    renderer.setSize(el.clientWidth, el.clientHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = !coarse;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1226); scene.fog = new THREE.Fog(0x0b1226, 40, 230);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
    const cam = new THREE.PerspectiveCamera(65, el.clientWidth / el.clientHeight, 0.5, 400);
    const comp = new EffectComposer(renderer); comp.setSize(el.clientWidth, el.clientHeight); comp.addPass(new RenderPass(scene, cam));
    comp.addPass(new UnrealBloomPass(new THREE.Vector2(el.clientWidth / (coarse ? 2 : 1), el.clientHeight / (coarse ? 2 : 1)), 0.4, 0.5, 0.95)); comp.addPass(new OutputPass());
    scene.add(new THREE.HemisphereLight(0x5a74b8, 0x1a1c24, 0.9));
    const sun = new THREE.DirectionalLight(0x9db6ff, 1.2); sun.position.set(80, 140, 50); sun.castShadow = !coarse;
    sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -60; sc.right = sc.top = 60; sc.far = 400; scene.add(sun, sun.target);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x2a3028, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const roadM = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.22, metalness: 0.15 }), lineM = new THREE.MeshBasicMaterial({ color: 0xe9c445 });
    for (let i = -3; i <= 3; i++) for (const h of [true, false]) {
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(h ? 460 : R * 2, h ? R * 2 : 460), roadM); rd.rotation.x = -Math.PI / 2; rd.position.set(h ? 0 : i * P, 0.03, h ? i * P : 0); scene.add(rd);
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(h ? 460 : 0.3, h ? 0.3 : 460), lineM); ln.rotation.x = -Math.PI / 2; ln.position.set(h ? 0 : i * P, 0.05, h ? i * P : 0); scene.add(ln);
    }
    const boxes: Box[] = []; const tex = winTex(); const pal = [0x8a8f9c, 0x7c8494, 0x9a8f86, 0x6f7a8a, 0x8d8a80];
    for (let bi = -3; bi < 3; bi++) for (let bj = -3; bj < 3; bj++) {
      const cx = (bi + 0.5) * P, cz = (bj + 0.5) * P;
      if (bi === 0 && bj === 0) continue;
      for (const [ox, oz] of [[-15.5, -15.5], [15.5, -15.5], [-15.5, 15.5], [15.5, 15.5]]) {
        const w = rnd(20, 27), d = rnd(20, 27), h = rnd(12, 46), x = cx + ox, z = cz + oz;
        const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / 7, h / 7);
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: pal[(Math.random() * pal.length) | 0], map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.75 }));
        b.position.set(x, h / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b); boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
      }
    }
    // hospital block (0..70)
    const hos = new THREE.Mesh(new THREE.BoxGeometry(34, 22, 34), new THREE.MeshStandardMaterial({ color: 0xdfe4ea, emissive: 0x5a6a80, emissiveIntensity: 0.6 })); hos.position.set(35, 11, 35); hos.castShadow = true; scene.add(hos);
    boxes.push({ x0: 18, x1: 52, z0: 18, z1: 52 });
    const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe5253a).multiplyScalar(2.5), toneMapped: false });
    const c1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.5), red), c2 = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 12), red);
    for (const c of [c1, c2]) { c.position.set(35, 15, 17.9); c.rotation.y = Math.PI; scene.add(c); }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(34.4, 2, 0.6), red); sign.position.set(35, 3, 17.7); scene.add(sign);
    const park = new THREE.Mesh(new THREE.BoxGeometry(34, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0x5f8f5a })); park.position.set(35, 0.05, 35); scene.add(park);

    // streetlights
    const lampPos: [number, number][] = []; for (let i = -3; i <= 3; i++) for (let k = -200; k <= 200; k += 50) { lampPos.push([k, i * P + R + 1.5], [i * P + R + 1.5, k]); }
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.2, 9, 6), new THREE.MeshStandardMaterial({ color: 0x2b2f38 }), lampPos.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd89a).multiplyScalar(3), toneMapped: false }), lampPos.length);
    const gc = document.createElement("canvas"); gc.width = gc.height = 64; { const x = gc.getContext("2d")!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,210,140,.55)"); gr.addColorStop(1, "rgba(255,210,140,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), lampPos.length);
    const dm = new THREE.Matrix4(); lampPos.forEach(([x, z], i) => { dm.makeTranslation(x, 4.5, z); poles.setMatrixAt(i, dm); dm.makeTranslation(x, 9.2, z); heads.setMatrixAt(i, dm); dm.makeRotationX(-Math.PI / 2).setPosition(x, 0.08, z); pools.setMatrixAt(i, dm); });
    scene.add(poles, heads, pools);
    // rain
    const RN = coarse ? 700 : 1400, rp = new Float32Array(RN * 6); const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fb4d8, transparent: true, opacity: 0.35 })); rain.frustumCulled = false; scene.add(rain);
    const rpos = Array.from({ length: RN }, () => [rnd(-40, 40), rnd(0, 30), rnd(-40, 40)]);
    // player
    const { g: car, lights } = mkCar(0xffffff, true); car.traverse(o => { (o as THREE.Mesh).castShadow = true; }); scene.add(car);
    const head = new THREE.SpotLight(0xffeccc, 180, 80, 0.55, 0.5, 1.2); head.position.set(0, 1.2, 2); car.add(head); head.target.position.set(0, 0, 22); car.add(head.target);
    const sirR = new THREE.PointLight(0xff2233, 0, 26, 1.6), sirB = new THREE.PointLight(0x2255ff, 0, 26, 1.6); sirR.position.set(-0.6, 3.2, -0.5); sirB.position.set(0.6, 3.2, -0.5); car.add(sirR, sirB);
    const S = { phase: "menu", x: 0, z: 20, yaw: 0, sp: 0, hp: 100, time: 80, score: 0, n: 0, carry: false, tx: 0, tz: 0, msg: "", msgT: 0, hitT: 0, radio: "", radioT: 0, pt: TPL[0] as Pt, ai: false, best: Number(localStorage.getItem("docbest") || 0) };
    // traffic
    type T = { m: THREE.Group; ax: "x" | "z"; dir: number; lane: number; p: number; v: number; stop: number; x: number; z: number; off: number };
    const tcol = [0xd94f4f, 0x3a6fd8, 0xe0b53a, 0x3aa86f, 0x333333, 0x8a5fd0, 0xff8a3d];
    const traffic: T[] = [];
    for (let k = 0; k < 18; k++) {
      const ax = k % 2 ? "x" : "z" as "x" | "z", dir = Math.random() < 0.5 ? 1 : -1, line = ((Math.random() * 7) | 0) - 3;
      const { g } = mkCar(tcol[k % tcol.length], false); g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); scene.add(g);
      traffic.push({ m: g, ax, dir, lane: line * P + (ax === "x" ? dir * 4 : -dir * 4), p: rnd(-200, 200), v: rnd(9, 15), stop: 0, x: 0, z: 0, off: 0 });
    }
    // markers
    const mk = (col: number) => { const gr = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.35, 8, 32), new THREE.MeshBasicMaterial({ color: col })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 30; gr.add(ring, beam); scene.add(gr); return gr; };
    const mkP = mk(0x22d3ee), mkH = mk(0x4ade80); mkP.visible = mkH.visible = false;
    const patient = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1, 4, 8), new THREE.MeshStandardMaterial({ color: 0xff8fb0 })); b.position.y = 1; const h = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9a679 })); h.position.y = 2.1; patient.add(b, h); scene.add(patient); }

    let ac: AudioContext | null = null, eng: OscillatorNode, sir: OscillatorNode, sirG: GainNode, engG: GainNode;
    const initAudio = () => { if (ac) { ac.resume(); return; } try {
      ac = new AudioContext(); eng = ac.createOscillator(); eng.type = "sawtooth"; engG = ac.createGain(); engG.gain.value = 0; eng.connect(engG).connect(ac.destination); eng.start();
      sir = ac.createOscillator(); sir.type = "square"; sirG = ac.createGain(); sirG.gain.value = 0; sir.connect(sirG).connect(ac.destination); sir.start();
    } catch { ac = null; } };
    const blip = (f: number, d = 0.15, type: OscillatorType = "sine", v = 0.15) => { if (!ac || mutedR.current) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); };
    const pickTpl = () => TPL[(Math.random() * TPL.length) | 0];
    const radio = (m: string, voice = true) => { S.radio = m; S.radioT = 7; if (voice && !mutedR.current) { stopSpeaking(); speak(m, { female: Math.random() < 0.5 }); } };
    const newPatient = () => {
      S.pt = pickTpl(); radio(S.pt.radio);
      const mine = S.n; fetch("/api/doctor/case", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ n: mine }) }).then(r => r.json()).then(d => { if (d?.mode === "ai" && S.n === mine && !S.carry) { S.pt = d; S.ai = true; radio(d.radio); } }).catch(() => {});
       let x = 0, z = 0; do { x = (((Math.random() * 7) | 0) - 3) * P; z = (((Math.random() * 7) | 0) - 3) * P; } while (Math.hypot(x - S.x, z - S.z) < 90); S.tx = x; S.tz = z; S.carry = false; mkP.position.set(x, 0, z); patient.position.set(x + 3, 0, z + 3); };
    const say = (m: string) => { S.msg = m; S.msgT = 2.5; };
    api.current.start = () => { initAudio(); Object.assign(S, { phase: "play", x: 0, z: 20, yaw: 0, sp: 0, hp: 100, time: 80, score: 0, n: 0, msg: "" }); newPatient(); unlockVoice(); say("Follow the arrow!"); };

    const kmap: Record<string, keyof typeof keys.current> = { w: "g", arrowup: "g", s: "b", arrowdown: "b", a: "l", arrowleft: "l", d: "r", arrowright: "r", " ": "s" };
    const kd = (e: KeyboardEvent) => { const k = kmap[e.key.toLowerCase()]; if (k) { keys.current[k] = e.type === "keydown"; e.preventDefault(); } };
    addEventListener("keydown", kd); addEventListener("keyup", kd);
    const onResize = () => { renderer.setSize(el.clientWidth, el.clientHeight); comp.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); };
    addEventListener("resize", onResize);

    let last = performance.now(), uiT = 0, raf = 0, clock = 0; const camP = new THREE.Vector3(0, 8, -10);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
      const k = keys.current;
      if (S.phase === "play") {
        const acc = (k.g ? 1 : 0) - (k.b ? 1 : 0);
        S.sp += acc * (acc > 0 && S.sp < 0 || acc < 0 && S.sp > 0 ? 34 : 17) * dt;
        if (!acc) S.sp *= 1 - 0.9 * dt; if (k.s) S.sp *= 1 - 4 * dt;
        S.sp = Math.max(-10, Math.min(34, S.sp));
        const steer = (k.l ? 1 : 0) - (k.r ? 1 : 0); S.yaw += steer * Math.min(1, Math.abs(S.sp) / 7) * 1.7 * dt * (S.sp >= 0 ? 1 : -1);
        S.x += Math.sin(S.yaw) * S.sp * dt; S.z += Math.cos(S.yaw) * S.sp * dt; S.hitT -= dt;
        const hit = (spd: number) => { if (S.hitT <= 0 && spd > 7) { S.hp -= Math.min(25, spd * 0.7); S.hitT = 0.8; say("Crash!"); blip(90, 0.3, "sawtooth", 0.3); } };
        if (Math.abs(S.x) > LIM) { S.x = Math.sign(S.x) * LIM; S.sp *= 0.5; } if (Math.abs(S.z) > LIM) { S.z = Math.sign(S.z) * LIM; S.sp *= 0.5; }
        for (const b of boxes) {
          const cx = Math.max(b.x0, Math.min(S.x, b.x1)), cz = Math.max(b.z0, Math.min(S.z, b.z1)), dx = S.x - cx, dz = S.z - cz, d = Math.hypot(dx, dz);
          if (d < 2.2) { const nx = d > 0.001 ? dx / d : 1, nz = d > 0.001 ? dz / d : 0; S.x += nx * (2.2 - d); S.z += nz * (2.2 - d); hit(Math.abs(S.sp)); S.sp *= 0.35; }
        }
        for (const t of traffic) {
          const dx = S.x - t.x, dz = S.z - t.z, d = Math.hypot(dx, dz);
          if (d < 3.6) { const nx = dx / (d || 1), nz = dz / (d || 1); S.x += nx * (3.6 - d); S.z += nz * (3.6 - d); hit(Math.abs(S.sp) + 6); S.sp *= 0.4; t.stop = 1.2; }
        }
        S.time -= dt; S.msgT -= dt; S.radioT -= dt;
        const tgx = S.carry ? 35 : S.tx, tgz = S.carry ? 0 : S.tz, dist = Math.hypot(S.x - tgx, S.z - tgz);
        if (!S.carry && dist < 7 && Math.abs(S.sp) < 12) { S.carry = true; S.time += 15; patient.visible = false; say(`${S.pt.name}, ${S.pt.age}: ${S.pt.issue}`); radio(`${S.pt.name} is on board. Get to City General, fast!`, false); blip(660, 0.12); setTimeout(() => blip(880, 0.2), 120); }
        else if (S.carry && dist < 8 && Math.abs(S.sp) < 14) { S.n++; S.score += 100 + Math.floor(S.time) * 2; S.time += 25; say("Delivered! +25s"); radio(`${S.pt.name}: "${S.pt.thanks}"`); blip(523, 0.12); setTimeout(() => blip(659, 0.12), 120); setTimeout(() => blip(784, 0.25), 240); patient.visible = true; newPatient(); }
        if (S.hp <= 0 || S.time <= 0) { S.phase = "over"; if (S.score > S.best) { S.best = S.score; localStorage.setItem("docbest", String(S.best)); } }
        mkP.visible = !S.carry; mkH.visible = S.carry; mkH.position.set(35, 0, 0);
        uiT += dt; if (uiT > 0.1) { uiT = 0; setUi({ phase: S.phase, score: S.score, time: Math.max(0, S.time), hp: Math.max(0, S.hp), dist, ang: wrap(Math.atan2(tgx - S.x, tgz - S.z) - S.yaw), carry: S.carry, speed: Math.abs(S.sp) * 3.6, msg: S.msgT > 0 ? S.msg : "", radio: S.radioT > 0 ? S.radio : "", ai: S.ai, issue: S.carry ? S.pt.issue : "", n: S.n, best: S.best }); }
      } else if (S.phase === "over") { S.sp *= 1 - 3 * dt; if (uiT !== -1) { uiT = -1; setUi(u => ({ ...u, phase: "over", score: S.score, n: S.n, best: S.best })); } }
      for (const t of traffic) {
        const lat = t.ax === "x" ? S.z : S.x, along = t.ax === "x" ? S.x : S.z, near = S.phase === "play" && Math.abs(t.p - along) < 40 && Math.abs(t.lane - lat) < 14;
        t.off += ((near ? Math.sign(t.lane - lat || 1) * 2.4 : 0) - t.off) * Math.min(1, 3 * dt);
        let gap = 99; for (const o of traffic) if (o !== t && o.ax === t.ax && o.dir === t.dir && Math.abs(o.lane - t.lane) < 3) { const d = (o.p - t.p) * t.dir; if (d > 0 && d < gap) gap = d; }
        { const d = (along - t.p) * t.dir; if (Math.abs(lat - (t.lane + t.off)) < 3 && d > 0 && d < gap) gap = d; }
        const fac = Math.max(0, Math.min(1, (gap - 7) / 14));
        if (t.stop > 0) t.stop -= dt; else { t.p += t.dir * t.v * (near ? 0.35 : 1) * fac * dt; if (t.p > 235) t.p = -235; if (t.p < -235) t.p = 235; }
        t.x = t.ax === "x" ? t.p : t.lane + t.off; t.z = t.ax === "x" ? t.lane + t.off : t.p; t.m.position.set(t.x, 0, t.z); t.m.rotation.y = t.ax === "x" ? (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (t.dir > 0 ? 0 : Math.PI);
      }
      car.position.set(S.x, 0, S.z); car.rotation.y = S.yaw;
      lights.forEach((l, i) => { (l.material as THREE.MeshStandardMaterial).emissiveIntensity = (Math.floor(clock * 6) % 2 === i) ? 2 : 0.1; });
      mkP.rotation.y = mkH.rotation.y = clock; patient.rotation.y = clock;
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
      const want = new THREE.Vector3(S.x - fx * 12, 7, S.z - fz * 12); camP.lerp(want, 1 - Math.pow(0.0005, dt)); cam.position.copy(camP);
      cam.lookAt(S.x + fx * 6, 1.5, S.z + fz * 6); sun.position.set(S.x + 80, 140, S.z + 50); sun.target.position.set(S.x, 0, S.z);
      if (ac) { const on = S.phase === "play" && !mutedR.current; engG.gain.value = on ? 0.04 : 0; eng.frequency.value = 55 + Math.abs(S.sp) * 5; sirG.gain.value = on ? 0.025 : 0; sir.frequency.value = Math.floor(clock * 1.6) % 2 ? 960 : 720; }
      const mc = mini.current; if (mc && S.phase === "play") { const x = mc.getContext("2d")!, W = mc.width, k2 = W / 500, cx = (v: number) => W / 2 + v * k2;
        x.clearRect(0, 0, W, W); x.fillStyle = "rgba(10,14,20,.75)"; x.fillRect(0, 0, W, W); x.strokeStyle = "#566"; x.lineWidth = 3;
        for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(cx(i * P), 0); x.lineTo(cx(i * P), W); x.moveTo(0, cx(i * P)); x.lineTo(W, cx(i * P)); x.stroke(); }
        x.fillStyle = "#4ade80"; x.fillRect(cx(18), cx(18), 34 * k2, 34 * k2);
        x.fillStyle = "#f87171"; for (const t of traffic) x.fillRect(cx(t.x) - 1.5, cx(t.z) - 1.5, 3, 3);
        const tx = S.carry ? 35 : S.tx, tz = S.carry ? 0 : S.tz; x.fillStyle = S.carry ? "#4ade80" : "#22d3ee"; x.beginPath(); x.arc(cx(tx), cx(tz), 5, 0, 7); x.fill();
        x.save(); x.translate(cx(S.x), cx(S.z)); x.rotate(-S.yaw + Math.PI); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 6); x.lineTo(-5, 6); x.fill(); x.restore(); }
      const fl = Math.floor(clock * 6) % 2; sirR.intensity = S.phase === "play" ? (fl ? 40 : 2) : 0; sirB.intensity = S.phase === "play" ? (fl ? 2 : 40) : 0;
      cam.fov = 62 + Math.min(14, Math.abs(S.sp) * 0.4); cam.updateProjectionMatrix();
      for (let i = 0; i < RN; i++) { const r = rpos[i]; r[1] -= 38 * dt; if (r[1] < 0) { r[1] = 30; r[0] = rnd(-40, 40); r[2] = rnd(-40, 40); } const j = i * 6; rp[j] = cam.position.x + r[0]; rp[j + 1] = r[1]; rp[j + 2] = cam.position.z + r[2]; rp[j + 3] = rp[j] - 0.05; rp[j + 4] = r[1] + 1.1; rp[j + 5] = rp[j + 2]; }
      rg.attributes.position.needsUpdate = true;
      comp.render();
    };
    loop();
    (window as any).__doc = process.env.NODE_ENV !== "production" ? { S, traffic, boxes } : undefined;
    return () => { cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", kd); removeEventListener("resize", onResize); renderer.dispose(); el.removeChild(renderer.domElement); };
  }, []);

  const hold = (k: "l" | "r" | "g" | "b") => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); keys.current[k] = true; },
    onPointerUp: () => { keys.current[k] = false; }, onPointerLeave: () => { keys.current[k] = false; }, onPointerCancel: () => { keys.current[k] = false; },
  });
  const btn = "select-none touch-none rounded-2xl bg-white/15 backdrop-blur border border-white/30 text-white font-bold flex items-center justify-center active:bg-white/40";
  return (
    <div className="fixed inset-0 bg-black overflow-hidden touch-none select-none">
      <div ref={mount} className="absolute inset-0" />
      {ui.phase === "play" && <>
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between text-white pointer-events-none">
          <div className="rounded-xl bg-black/50 px-3 py-2 text-sm"><div className="text-[10px] tracking-widest text-cyan-300">DR. DRIVER</div><div className="text-lg font-bold">Score {ui.score}</div><div className="text-xs opacity-80">Saved {ui.n}</div></div>
          <div className="rounded-xl bg-black/50 px-4 py-2 text-center"><div className={`text-2xl font-bold ${ui.time < 15 ? "text-red-400" : ""}`}>{Math.ceil(ui.time)}s</div><div className="text-[10px] opacity-70">{ui.carry ? "TO HOSPITAL" : "TO PATIENT"} · {Math.round(ui.dist)}m</div></div>
          <div className="rounded-xl bg-black/50 px-3 py-2 w-28"><div className="text-[10px] opacity-70">AMBULANCE</div><div className="h-2 rounded bg-white/20 mt-1"><div className="h-2 rounded" style={{ width: ui.hp + "%", background: ui.hp > 40 ? "#4ade80" : "#ef4444" }} /></div><div className="text-xs mt-1">{Math.round(ui.speed)} km/h</div></div>
        </div>
        <canvas ref={mini} width={130} height={130} className="absolute top-20 right-3 rounded-xl border border-white/30 pointer-events-none" />
        <button onClick={() => { mutedR.current = !mutedR.current; setMuted(mutedR.current); }} className="absolute top-[13.5rem] right-3 rounded-full bg-black/50 text-white text-xs px-3 py-1">{muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
        <div className="absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none"><div style={{ transform: `rotate(${(-ui.ang * 180) / Math.PI}deg)` }} className={`text-4xl drop-shadow ${ui.carry ? "text-green-400" : "text-cyan-300"}`}>▲</div></div>
        {ui.radio && <div className="absolute bottom-32 left-1/2 -translate-x-1/2 w-[min(92vw,460px)] rounded-xl bg-black/65 border border-cyan-300/40 text-white px-4 py-2 text-xs pointer-events-none"><div className="text-[10px] tracking-widest text-cyan-300 mb-0.5">📻 DISPATCH {ui.ai ? "· AI" : ""}</div>{ui.radio}</div>}
        {ui.msg && <div className="absolute top-44 left-1/2 -translate-x-1/2 rounded-full bg-black/60 text-white px-4 py-2 text-sm pointer-events-none">{ui.msg}</div>}
        <div className="absolute bottom-6 left-4 flex gap-3"><div {...hold("l")} className={btn + " w-20 h-20 text-3xl"}>◀</div><div {...hold("r")} className={btn + " w-20 h-20 text-3xl"}>▶</div></div>
        <div className="absolute bottom-6 right-4 flex gap-3"><div {...hold("b")} className={btn + " w-20 h-20 text-sm"}>BRAKE</div><div {...hold("g")} className={btn + " w-24 h-24 text-lg !bg-emerald-500/40"}>GAS</div></div>
      </>}
      {ui.phase !== "play" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-white p-6">
          <div className="max-w-sm text-center">
            <div className="text-6xl">🚑</div>
            <h1 className="text-4xl font-extrabold mt-2">Doctor Driving<span className="block text-base text-cyan-300 font-semibold">NIGHT SHIFT</span></h1>
            <p className="text-white/70 mt-2 text-sm">Monsoon night. The city's ambulance drivers are stranded, so Dr. Aarav takes the wheel himself. Pick up each patient, beat the clock to City General, and don't wreck the ambulance.</p>
            {ui.phase === "over" && <div className="mt-4 rounded-xl bg-white/10 p-3"><div className="text-xl font-bold">Shift over</div><div>Score {ui.score} · Patients saved {ui.n}</div><div className="text-xs opacity-70">Best {ui.best}</div></div>}
            <button onClick={() => { api.current.start(); }} className="mt-5 px-8 py-3 rounded-full bg-gradient-to-r from-pink-500 to-orange-400 font-bold text-lg">{ui.phase === "over" ? "Drive again" : "Start shift"}</button>
            <div className="mt-4 text-xs text-white/50">WASD / arrows to drive · Space brakes · Phone: on-screen buttons</div>
            <a href="/" className="block mt-3 text-xs text-white/50 underline">Back to menu</a>
          </div>
        </div>
      )}
    </div>
  );
}
