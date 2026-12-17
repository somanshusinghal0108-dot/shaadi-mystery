"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { animate, person, type Rig } from "@/components/Hall";
import { buildWorld } from "@/components/palace/world";
import { NPCS, ZONES } from "@/lib/palacePublic";
import { EXTRA, GUARDS, RESTRICTED, SUSPECTS, ENDING_TEXT, bioFor, makeCase, reply, type Case, type EndKind, type Mood } from "@/lib/lastGuest";
import { speak, stopSpeaking } from "@/lib/voice";

type Phase = "title" | "cine" | "play" | "end";
type Outfit = "guest" | "waiter" | "security";
const MISSIONS = [
  { t: "The Invitation", mech: "TALK" }, { t: "Blackout", mech: "STEALTH" }, { t: "The Missing Groom", mech: "DISGUISE" }, { t: "The Frame-Up", mech: "EVIDENCE & HEAT" },
  { t: "The Hidden Room", mech: "SECRET PASSAGE" }, { t: "Trust Nobody", mech: "CHOICE" }, { t: "The Final Escape", mech: "CHASE" },
];
const LOOKS = {
  guest: { g: "m", skin: "#c58c5c", hair: "#111", style: "short", beard: "none", outfit: "#1b2a4a", outfit2: "#d4af37", jewelry: false },
  waiter: { g: "m", skin: "#c58c5c", hair: "#111", style: "short", beard: "none", outfit: "#f1f5f9", outfit2: "#dc2626" },
  security: { g: "m", skin: "#c58c5c", hair: "#111", style: "cap", beard: "none", outfit: "#25303f", outfit2: "#fbbf24", turban: "#25303f" },
} as const;
const GUARD_LOOK = { g: "m", skin: "#a8663a", hair: "#222", style: "cap", beard: "mustache", outfit: "#25303f", outfit2: "#fbbf24", turban: "#25303f" } as const;
const HIDDEN = { x0: 78, x1: 94, z0: -22, z1: -6 };
const FUSE: [number, number] = [-31, -28], TERM: [number, number] = [-28, -31], LOCK_SEC: [number, number] = [-33, -33], LOCK_WAIT: [number, number] = [21.5, -47], DOOR: [number, number] = [-33, -38.5];
const GATE: [number, number] = [0, 43.5], WALL: [number, number] = [62, 30], TUNNEL: [number, number] = [-56, 42];
const HIDES: [number, number][] = [[-20, -50], [41, 21.5], [-49.5, 10], [-27, -38], [34, -32], [-26, -27]];
const clockOf = (t: number) => { const m = 9 * 60 + (t / 900) * 45; const mm = Math.floor(m); const h = Math.floor(mm / 60), mi = mm % 60; return `${h > 12 ? h - 12 : h}:${String(mi).padStart(2, "0")} PM`; };

export default function LG() {
  const mount = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), mapRef = useRef<HTMLCanvasElement>(null), joyRef = useRef<HTMLDivElement>(null), knobRef = useRef<HTMLDivElement>(null);
  const act = useRef<any>({});
  const [phase, setPhase] = useState<Phase>("title");
  const [hud, setHud] = useState({ m: 0, obj: "", clock: "9:00 PM", left: 900, aw: 0, stam: 1, zone: "", outfit: "guest" as Outfit, coins: 3, hidden: false, wanted: false, dark: false, hold: 0, ev: 0, evTotal: 0 });
  const [prompt, setPrompt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string; kind: string }[]>([]);
  const [sub, setSub] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ a: string; b: string } | null>(null);
  const [popup, setPopup] = useState<{ icon: string; title: string; desc: string } | null>(null);
  const [talk, setTalk] = useState<{ id: string; name: string; role: string; line: string; mood: Mood; busy: boolean } | null>(null);
  const [notes, setNotes] = useState(false), [have, setHave] = useState<string[]>([]), [kase, setKase] = useState<Case | null>(null);
  const [choice, setChoice] = useState<"trust" | "accuse" | null>(null);
  const [ending, setEnding] = useState<{ kind: EndKind; name: string } | null>(null);
  const [fade, setFade] = useState(0), [coarse, setCoarse] = useState(false), [ready, setReady] = useState(false), [hiq, setHiq] = useState(true);

  useEffect(() => {
    const el = mount.current!, lab = labels.current!; const isCoarse = matchMedia("(pointer:coarse)").matches; setCoarse(isCoarse);
    const hi = localStorage.getItem("lgq") !== "low"; setHiq(hi);
    const seed = Number(new URLSearchParams(location.search).get("seed")) || Math.floor(Math.random() * 1e9); const C = makeCase(seed); setKase(C);
    const G: any = { phase: "title", m: 0, t: 0, talked: new Set<string>(), have: new Set<string>(), outfit: "guest" as Outfit, coins: 3, hidden: false, dark: false, darkF: 1, wanted: false, betrayed: false, allyOpen: false, trust: "", groomFreed: false, hiddenRoom: false, lockdown: false, popup: false, talking: null as string | null, choice: null, aw: 0, hold: 0, ck: { x: 0, z: -5 }, asked: {} as any, shown: {} as any, destroyed: false, tunnelUnlocked: false, notes: false, terminal: 0, events: { arg: 40, move: 70, flick: 110 }, doorHint: false, removed: new Set<string>(), over: false, groomMissing: false };
    let toastId = 1, subT = 0;
    const toast = (text: string, kind = "info") => { const id = toastId++; setToasts((t) => [...t.slice(-3), { id, text, kind }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4300); };
    const subtitle = (t: string | null, ms = 6000) => { setSub(t); clearTimeout(subT); if (t && ms) subT = window.setTimeout(() => setSub(null), ms); };
    const setPh = (p: Phase) => { G.phase = p; setPhase(p); };

    const pr = Math.min(devicePixelRatio, hi ? 1.5 : 1.2);
    const renderer = new THREE.WebGLRenderer({ antialias: !hi, powerPreference: "high-performance" }); renderer.setPixelRatio(pr); renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement); const cv = renderer.domElement; cv.style.touchAction = "none";
    const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b1028, 0.0085);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22;
    const camera = new THREE.PerspectiveCamera(62, el.clientWidth / el.clientHeight, 0.1, 500);
    const world = buildWorld(scene, hi); const colliders = world.colliders;
    /* hidden room (secret passage) */
    const hm = new THREE.MeshStandardMaterial({ color: "#2b2420", roughness: 0.9 }), hmw = new THREE.MeshStandardMaterial({ color: "#4a3a30", roughness: 0.85 });
    const hbox = (x0: number, z0: number, x1: number, z1: number, h: number, y = 0, m = hmw) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), m); b.position.set((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
    hbox(HIDDEN.x0, HIDDEN.z0, HIDDEN.x1, HIDDEN.z1, 0.2, -0.2, hm); hbox(HIDDEN.x0, HIDDEN.z0, HIDDEN.x1, HIDDEN.z1, 0.2, 4, hm);
    for (const [a, b, c2, d] of [[HIDDEN.x0 - 1, HIDDEN.z0 - 1, HIDDEN.x1 + 1, HIDDEN.z0], [HIDDEN.x0 - 1, HIDDEN.z1, HIDDEN.x1 + 1, HIDDEN.z1 + 1], [HIDDEN.x0 - 1, HIDDEN.z0, HIDDEN.x0, HIDDEN.z1], [HIDDEN.x1, HIDDEN.z0, HIDDEN.x1 + 1, HIDDEN.z1]]) { hbox(a, b, c2, d, 4.2); colliders.push({ x0: a, z0: b, x1: c2, z1: d } as any); }
    for (const [x, z] of [[82, -18], [90, -18], [82, -10], [90, -10]]) { const l = new THREE.PointLight(0xffb35a, 18, 14, 1.6); l.position.set(x, 3.2, z); scene.add(l); }
    hbox(86, -21.5, 92, -20.5, 2.4, 0, new THREE.MeshStandardMaterial({ color: "#1b1410", roughness: 0.6 }));   // ledger table-wall
    for (let i = 0; i < 4; i++) hbox(HIDDEN.x0 + 1, -20 + i * 3.3, HIDDEN.x0 + 1.8, -19 + i * 3.3, 2.2, 0, new THREE.MeshStandardMaterial({ color: "#7a5230", roughness: 0.5 }));
    /* blackout: capture lights + emissive */
    const lights: { l: THREE.Light; i: number }[] = []; const ems: { m: THREE.MeshStandardMaterial; i: number }[] = [];
    scene.traverse((o: any) => { if (o.isLight && !(o.isPointLight && o.position.x > 70)) lights.push({ l: o, i: o.intensity }); if (o.isMesh && o.material?.emissiveIntensity > 0.05 && !Array.isArray(o.material)) ems.push({ m: o.material, i: o.material.emissiveIntensity }); });
    const torch = new THREE.SpotLight(0xfff1c8, 0, 22, 0.55, 0.6, 1.4); scene.add(torch, torch.target);
    const setDark = (f: number) => { for (const x of lights) x.l.intensity = x.i * (x.l.type === "DirectionalLight" ? 0.3 + 0.7 * f : f); for (const e of ems) e.m.emissiveIntensity = e.i * f; scene.environmentIntensity = 0.04 + 0.18 * f; renderer.toneMappingExposure = 0.62 + 0.38 * f; torch.intensity = (1 - f) * 22; };

    let composer: EffectComposer | null = null, grade: ShaderPass | null = null;
    if (hi) {
      const rt = new THREE.WebGLRenderTarget(el.clientWidth * pr, el.clientHeight * pr, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, rt); composer.setPixelRatio(pr); composer.setSize(el.clientWidth, el.clientHeight);
      composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(el.clientWidth / 2, el.clientHeight / 2), 0.36, 0.6, 0.9));
      grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, alert: { value: 0 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float time;uniform float alert;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=smoothstep(.95,.25,length(d*vec2(1.,1.1)));c.rgb*=mix(.55,1.,v);c.rgb=mix(c.rgb,c.rgb*vec3(.96,1.0,1.08),.5);c.r+=alert*(1.-v)*.55*(.7+.3*sin(time*9.));float g=fract(sin(dot(vUv*vec2(1234.,4321.)+time,vec2(12.9898,78.233)))*43758.5453);c.rgb+=(g-.5)*.028;gl_FragColor=c;}" });
      composer.addPass(grade); composer.addPass(new OutputPass());
    }

    /* characters */
    type N = { id: string; name: string; role: string; female: boolean; g: THREE.Group; rig: Rig; x: number; z: number; yaw: number; ri: number; wait: number; speed: number; ph: number; moving: boolean; route: [number, number, number][]; label: HTMLDivElement; stuck: number; stuckT: number; follow: number; vanish: boolean; talk: boolean };
    const civ: N[] = []; const mkLabel = (txt: string) => { const d = document.createElement("div"); d.style.cssText = "position:absolute;left:0;top:0;will-change:transform;font:700 11px Poppins,system-ui;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap;visibility:hidden"; d.textContent = txt; lab.appendChild(d); return d; };
    const all = [...NPCS.filter((n) => n.id !== "bahadur").map((n) => ({ id: n.id, name: n.name, role: n.role, emoji: n.emoji, look: n.look, home: n.home, route: n.route, speed: n.speed, female: n.look.g === "f" })), ...EXTRA];
    for (const d of all) { const g = person(d.look, { scale: 1 }); g.position.set(d.home[0], 0, d.home[1]); g.traverse((o: any) => (o.castShadow = true)); scene.add(g); civ.push({ id: d.id, name: d.name, role: d.role, female: d.female, g, rig: g.userData.rig, x: d.home[0], z: d.home[1], yaw: Math.random() * 6, ri: 0, wait: Math.random() * 3, speed: d.speed, ph: Math.random() * 6, moving: false, route: d.route, label: mkLabel(`${(d as any).emoji ?? ""} ${d.name.split(" ")[0]}`), stuck: 0, stuckT: 0, follow: 0, vanish: false, talk: false }); }
    const civById = (id: string) => civ.find((n) => n.id === id)!;
    type Gd = { id: string; name: string; g: THREE.Group; rig: Rig; x: number; z: number; yaw: number; route: [number, number, number][]; ri: number; wait: number; speed: number; ph: number; aw: number; st: "patrol" | "look" | "chase" | "search"; tx: number; tz: number; t: number; stuck: number; stuckT: number; moving: boolean; label: HTMLDivElement; cone: THREE.Mesh; gone: boolean };
    const guards: Gd[] = [];
    for (const d of GUARDS) { const g = person(GUARD_LOOK as any, { scale: 1.03 }); g.traverse((o: any) => (o.castShadow = true)); scene.add(g);
      const cone = new THREE.Mesh(new THREE.CircleGeometry(8, 20, -0.7, 1.4), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })); cone.rotation.x = -Math.PI / 2; cone.position.y = 0.06; scene.add(cone);
      guards.push({ id: d.id, name: d.name, g, rig: g.userData.rig, x: d.route[0][0], z: d.route[0][1], yaw: 0, route: d.route, ri: 0, wait: 0, speed: d.speed, ph: Math.random() * 5, aw: 0, st: "patrol", tx: 0, tz: 0, t: 0, stuck: 0, stuckT: 0, moving: false, label: mkLabel(d.name), cone, gone: false }); }
    const rigs: Record<Outfit, THREE.Group> = { guest: person(LOOKS.guest as any, {}), waiter: person(LOOKS.waiter as any, {}), security: person(LOOKS.security as any, {}) };
    const me = new THREE.Group(); for (const k of Object.keys(rigs) as Outfit[]) { rigs[k].traverse((o: any) => (o.castShadow = true)); me.add(rigs[k]); rigs[k].visible = k === "guest"; } scene.add(me);
    const groom = person(NPCS.find((n) => n.id === "vikram")!.look, {}); groom.position.set(86, 0, -14); groom.visible = false; scene.add(groom);
    const vik = civById("vikram");
    let px = 0, pz = -5, pyaw = Math.PI, yaw = 0, pitch = 0.32, pph = 0, vx = 0, vz = 0, crouch = false, jumpT = 0; me.position.set(px, 0, pz);
    const at = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`; void at;

    /* markers */
    const marks: Record<string, { g: THREE.Group; x: number; z: number; y: number; color: number }> = {};
    const mk = (id: string, x: number, z: number, color = 0xffd166, y = 1.2) => { const g = new THREE.Group(); g.position.set(x, y, z);
      g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false })));
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), toneMapped: false })); h.rotation.x = Math.PI / 2; g.add(h); scene.add(g); marks[id] = { g, x, z, y, color }; };
    for (const e of C.evidence) mk(e.id, e.pos[0], e.pos[1], e.kind === "plot" ? 0xff7a59 : e.kind === "tool" ? 0x7dd3fc : 0xffd166, e.id === "frame_id" ? 1.0 : 1.2);
    mk("fuse", ...FUSE, 0x7dd3fc); mk("term", ...TERM, 0x7dd3fc); mk("lock_s", ...LOCK_SEC, 0xc4b5fd); mk("lock_w", ...LOCK_WAIT, 0xc4b5fd); mk("door", ...DOOR, 0xff7a59); mk("gate", ...GATE, 0x86efac, 1.5); mk("wall", ...WALL, 0x86efac, 1.5); mk("tunnel", ...TUNNEL, 0x86efac, 1.5);
    mk("groom_h", 86, -14, 0xffd166, 2.0); mk("ledger", 90, -20, 0xffd166, 1.4); mk("exit_h", 80, -8, 0xff7a59, 1.4);
    HIDES.forEach((h, i) => mk(`hide${i}`, h[0], h[1], 0x93c5fd, 0.9));
    const vis = (id: string, v: boolean) => { if (marks[id]) marks[id].g.visible = v; };
    for (const id of ["door", "tunnel", "groom_h", "ledger", "exit_h"]) vis(id, false);
    vis("frame_id", false); vis("groom_phone", false);

    /* helpers */
    const BX0 = -65, BX1 = 96, BZ0 = -55, BZ1 = 47;
    const resolve = (o: { x: number; z: number }, r: number) => {
      for (let it = 0; it < 3; it++) for (const b of colliders as any[]) { const cx = Math.max(b.x0, Math.min(o.x, b.x1)), cz = Math.max(b.z0, Math.min(o.z, b.z1)); const dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
        if (d2 < r * r) { if (d2 > 1e-6) { const d = Math.sqrt(d2); o.x = cx + (dx / d) * r; o.z = cz + (dz / d) * r; } else { const l = o.x - b.x0, rr = b.x1 - o.x, t = o.z - b.z0, bt = b.z1 - o.z, m = Math.min(l, rr, t, bt); if (m === l) o.x = b.x0 - r; else if (m === rr) o.x = b.x1 + r; else if (m === t) o.z = b.z0 - r; else o.z = b.z1 + r; } } }
      o.x = Math.max(BX0, Math.min(BX1, o.x)); o.z = Math.max(BZ0, Math.min(BZ1, o.z));
    };
    const walls = () => (colliders as any[]).filter((b) => Math.max(b.x1 - b.x0, b.z1 - b.z0) >= 3);
    const rayT = (ox: number, oz: number, dx: number, dz: number, maxT: number) => { let tmin = maxT; for (const b of walls()) { let t0 = 0, t1 = tmin; const slab = (o: number, d: number, lo: number, hi2: number) => { if (Math.abs(d) < 1e-6) return o >= lo && o <= hi2; let a = (lo - o) / d, c = (hi2 - o) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); return t0 <= t1; }; if (slab(ox, dx, b.x0 - 0.1, b.x1 + 0.1) && slab(oz, dz, b.z0 - 0.1, b.z1 + 0.1) && t0 > 0) tmin = Math.min(tmin, t0); } return tmin; };
    const los = (ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz) || 1; return rayT(ax, az, dx / d, dz / d, d) >= d - 0.01; };
    const lerpAng = (a: number, b: number, t: number) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
    const zoneAt = (x: number, z: number) => (x > HIDDEN.x0 - 2 ? "Secret Passage" : ZONES.find((zn) => x >= zn.r[0] && x <= zn.r[2] && z >= zn.r[1] && z <= zn.r[3])?.name ?? "Palace Grounds");

    /* audio */
    let ac: AudioContext | null = null, master: GainNode | null = null, beatT = 0, beat = 0; const nodes: AudioScheduledSourceNode[] = [];
    const startMusic = () => { try { ac = new (window.AudioContext || (window as any).webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.0001; master.gain.linearRampToValueAtTime(0.5, ac.currentTime + 1.5); master.connect(ac.destination);
      const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1100; f.connect(master);
      for (const [fr, gn] of [[261.6, 0.05], [392, 0.035], [523.2, 0.02]] as const) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; const l = ac.createOscillator(); l.frequency.value = 5.2; const lg = ac.createGain(); lg.gain.value = fr * 0.012; l.connect(lg); lg.connect(o.frequency); const g2 = ac.createGain(); g2.gain.value = gn; o.connect(g2); g2.connect(f); o.start(); l.start(); nodes.push(o, l); }
      const pat = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1];
      beatT = window.setInterval(() => { if (!ac || !master) return; const t = ac.currentTime, s = beat++ % 16; if (pat[s]) { const o = ac.createOscillator(), g2 = ac.createGain(); o.frequency.setValueAtTime(s % 4 === 0 ? 150 : 210, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.16); g2.gain.setValueAtTime(s % 4 === 0 ? 0.9 : 0.5, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g2); g2.connect(master); o.start(t); o.stop(t + 0.22); } }, 135); } catch {} };
    const stopMusic = () => { try { if (master && ac) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(master.gain.value, ac.currentTime); master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.35); } clearInterval(beatT); setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch {} }); ac?.close(); ac = null; }, 600); } catch {} };
    const stinger = (hz = 90) => { try { const a = new (window.AudioContext || (window as any).webkitAudioContext)(); const o = a.createOscillator(), g2 = a.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(hz * 2, a.currentTime); o.frequency.exponentialRampToValueAtTime(hz, a.currentTime + 0.6); g2.gain.setValueAtTime(0.25, a.currentTime); g2.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.9); o.connect(g2); g2.connect(a.destination); o.start(); o.stop(a.currentTime + 1); setTimeout(() => a.close(), 1200); } catch {} };

    /* game logic */
    const objective = () => {
      const t = G.talked.size;
      switch (G.m) {
        case 0: return `Mingle with the guests: talk to 3 people (${Math.min(3, t)}/3).`;
        case 1: return G.dark ? "BLACKOUT. Sneak to the management office and restore the fuse (west wing). Avoid the guards." : "Hold on…";
        case 2: return G.outfit === "security" ? "Open the VIP suite door and find the groom's trail." : "The groom is missing. Take the SECURITY uniform from the office locker, then open the VIP suite.";
        case 3: return "You're being framed. Reach the vault (jewellery room) and wipe the planted badge, hold E.";
        case 4: return G.hiddenRoom ? "Free the groom and read the ledger." : "A hidden door opened in the west corridor bookshelf. Find it.";
        case 5: return "Choose who to trust.";
        default: return "ESCAPE. Gate, garden wall, or tunnel. Don't get caught.";
      }
    };
    const refresh = () => setHud((h) => ({ ...h, m: G.m, obj: objective(), ev: [...G.have].filter((k: string) => C.evidence.find((e) => e.id === k)?.kind === "proof").length, evTotal: 3 }));
    const startMission = (m: number, a: string, b: string) => { G.m = m; G.ck = { x: px, z: pz }; setBanner({ a: `MISSION ${m + 1} · NEW MECHANIC: ${MISSIONS[m].mech}`, b: MISSIONS[m].t.toUpperCase() }); setTimeout(() => setBanner(null), 4800); stinger(m % 2 ? 70 : 110); if (a) setTimeout(() => subtitle(a, 7000), 800); void b; refresh(); };
    const take = (id: string) => { const e = C.evidence.find((x) => x.id === id)!; if (G.have.has(id)) return; G.have.add(id); setHave([...G.have]); vis(id, false); G.popup = true; setPopup({ icon: e.icon, title: e.title, desc: e.desc }); navigator.vibrate?.(25);
      if (id === "bottles") G.coins += 2; if (id === "groom_phone" && G.m === 2) { G.wanted = true; startMission(3, "Meera on the loudspeaker: 'Security. The detective's badge was found at the vault.'", ""); mk("frame_id", 26, -26, 0xff7a59, 1.0); vis("frame_id", true); stinger(60); } refresh(); };
    const setOutfit = (o: Outfit) => { if (G.outfit === o) return; G.outfit = o; for (const k of Object.keys(rigs) as Outfit[]) rigs[k].visible = k === o; toast(o === "guest" ? "Back in your own clothes" : `Disguised as ${o === "waiter" ? "a waiter" : "security"}`, "good"); if (G.m === 2) refresh(); };
    const noise = (x: number, z: number, r: number) => { for (const g of guards) if (!g.gone && g.st !== "chase" && Math.hypot(g.x - x, g.z - z) < r) { g.st = "look"; g.tx = x; g.tz = z; g.t = 5; } const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 32), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.1, z); scene.add(ring); const t0 = performance.now(); const f = () => { const k = (performance.now() - t0) / 900; ring.scale.setScalar(1 + k * 14); (ring.material as THREE.Material).opacity = 0.8 * (1 - k); if (k < 1) requestAnimationFrame(f); else { scene.remove(ring); } }; f(); };
    const throwCoin = () => { if (G.phase !== "play" || G.coins <= 0 || G.talking || G.hidden) return; G.coins--; const tx = Math.max(BX0, Math.min(BX1, px + Math.sin(yaw + Math.PI) * 0 + -Math.sin(yaw) * 9)), tz = pz + -Math.cos(yaw) * 9; const o = { x: tx, z: tz }; resolve(o, 0.2); const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false })); scene.add(m); const sx = px, sz = pz, t0 = performance.now();
      const f = () => { const k = Math.min(1, (performance.now() - t0) / 650); m.position.set(sx + (o.x - sx) * k, 1.4 + Math.sin(k * Math.PI) * 2 - k * 1.3, sz + (o.z - sz) * k); if (k < 1) requestAnimationFrame(f); else { scene.remove(m); noise(o.x, o.z, 22); } }; f(); toast(`Distraction thrown (${G.coins} left)`); };
    const caught = () => { if (G.over) return; stopSpeaking(); G.t += 120; setFade(1); toast("Caught! −2 min. Back to the last checkpoint.", "bad"); setTimeout(() => { px = G.ck.x; pz = G.ck.z; for (const g of guards) { g.aw = 0; g.st = "patrol"; } G.aw = 0; setFade(0); }, 700); };
    const finish = (kind: EndKind, name = "") => { if (G.over) return; G.over = true; stopSpeaking(); try { document.exitPointerLock?.(); } catch {} setEnding({ kind, name }); setPh("end"); };
    const teleport = (x: number, z: number, hid: boolean) => { setFade(1); setTimeout(() => { px = x; pz = z; vx = vz = 0; G.hiddenRoom = hid; setFade(0); refresh(); }, 600); };

    const items = () => {
      type It = { d: number; label: string; run: () => void; hold?: number }; let best: It | null = null; const off = (d: number, label: string, run: () => void, hold?: number) => { if (!best || d < best.d) best = { d, label, run, hold }; };
      const near = (x: number, z: number) => Math.hypot(px - x, pz - z);
      for (const e of C.evidence) { const m = marks[e.id]; if (!m || !m.g.visible || G.have.has(e.id) || G.hidden) continue; if (e.id === "frame_id" && G.m === 3) { if (near(m.x, m.z) < 2.2) off(near(m.x, m.z), "🪪 Wipe the planted badge (hold E)", () => { G.have.add("frame_id"); vis("frame_id", false); toast("Planted evidence destroyed", "good"); G.wanted = true; startMission(4, "Whoever framed you also hid the groom. The phone mentioned the west corridor bookshelf.", ""); mk("door", ...DOOR, 0xff7a59); vis("door", true); }, 2.4); continue; } if (e.id === "frame_id") continue; if (near(m.x, m.z) < 2.2) off(near(m.x, m.z), `${e.icon} Examine: ${e.title}`, () => take(e.id)); }
      if (G.dark && G.m === 1 && near(...FUSE) < 2.4) off(near(...FUSE), "🔌 Restore the fuse (hold E)", () => { G.dark = false; G.darkF = 0; toast("Power restored", "good"); G.m = 2; G.groomMissing = true; G.lockdown = true; vik.vanish = true; vik.g.visible = false; startMission(2, "Meera: 'Please stay calm. The groom has vanished. The palace is sealed, nobody leaves until we find him.'", ""); speak("Please stay calm. The groom has vanished, and the palace is sealed.", { female: true, mood: "nervous" }); vis("phone", false); vis("groom_phone", true); }, 1.8);
      if (near(...TERM) < 2.0 && !G.hidden) off(near(...TERM), "🖥️ Access security terminal", () => { G.terminal = 60; toast("Terminal: guard positions on the minimap for 60 s", "good"); subtitle("CCTV index: 4 patrols active. Dead zone: west corridor between 9:50 and 10:05.", 6000); });
      if (near(...LOCK_SEC) < 2.0) off(near(...LOCK_SEC), G.outfit === "security" ? "👔 Change back into your own clothes" : "👔 Take the SECURITY uniform", () => setOutfit(G.outfit === "security" ? "guest" : "security"));
      if (near(...LOCK_WAIT) < 2.0) off(near(...LOCK_WAIT), G.outfit === "waiter" ? "👔 Change back into your own clothes" : "👔 Take the WAITER uniform", () => setOutfit(G.outfit === "waiter" ? "guest" : "waiter"));
      if (!G.vipOpen && near(-24.4, -46) < 3.2) off(near(-24.4, -46), G.outfit === "security" ? "🔓 Swipe in: VIP suite" : "🔒 VIP suite: security staff only", () => { if (G.outfit !== "security") { toast("Security only. Get the uniform from the office locker.", "bad"); return; } G.vipOpen = true; world.unlockVip(); toast("VIP door unlocked", "good"); });
      if (G.m >= 4 && !G.hiddenRoom && marks.door.g.visible && near(...DOOR) < 2.4) off(near(...DOOR), "📚 Open the hidden bookshelf", () => { toast("The bookshelf swings open…", "good"); G.ck = { x: 82, z: -12 }; teleport(82, -12, true); vis("groom_h", true); vis("ledger", true); vis("exit_h", true); groom.visible = true; });
      if (G.hiddenRoom) {
        if (!G.groomFreed && near(86, -14) < 2.6) off(near(86, -14), "🔓 Free the groom (hold E)", () => { G.groomFreed = true; vis("groom_h", false); groom.rotation.y = 3.14; toast("Groom freed", "good"); subtitle("Vikram: 'I never saw his face. I only know three people knew this passage: Meera, Kabir and Sethi. One of them did this.'", 9000); speak("I never saw his face. Three people knew about this passage. Meera, Kabir, and Sethi. One of them took me.", { female: false, mood: "nervous" }); G.t0 = 1; }, 2.0);
        if (G.groomFreed && !G.ledger && near(90, -20) < 2.6) off(near(90, -20), "📒 Read the ledger", () => { G.ledger = true; vis("ledger", false); G.popup = true; setPopup({ icon: "📒", title: "Operation ledger", desc: "Payments, dates and a plan to blame an undercover investigator at the wedding. The initials are scratched out, but the handwriting matches the person who gave the orders." }); G.have.add("ledger"); setHave([...G.have]); });
        if (near(80, -8) < 2.2) off(near(80, -8), "🚪 Return to the palace", () => { teleport(-33, -39, false); if (G.m === 4 && G.groomFreed) setTimeout(() => { G.m = 5; G.choice = "trust"; setChoice("trust"); startMission(5, "", ""); }, 900); });
      }
      const gateGuard = guards.find((g) => g.id === "gate")!;
      if (G.m >= 5 && near(...GATE) < 3) off(near(...GATE), "🚪 Leave through the main gate", () => { const gd = gateGuard.gone ? 99 : Math.hypot(gateGuard.x - GATE[0], gateGuard.z - GATE[1]); if (G.allyOpen || gd > 14 || (G.outfit === "security" && gateGuard.aw < 0.4)) escape("gate"); else toast("Bahadur is watching the gate. Distract him (Q) or disguise yourself.", "bad"); });
      if (G.m >= 5 && near(...WALL) < 3) off(near(...WALL), "🧗 Climb the garden wall (hold E)", () => escape("wall"), 2.2);
      if (G.tunnelUnlocked && near(...TUNNEL) < 3) off(near(...TUNNEL), "🕳️ Take the service tunnel", () => escape("tunnel"));
      HIDES.forEach((h, i) => { if (near(...h) < 1.8 && !G.hidden) off(near(...h), "🫥 Hide", () => { G.hidden = true; G.hideAt = i; me.visible = false; vx = vz = 0; px = h[0]; pz = h[1]; }); });
      if (G.hidden) off(0, "🚶 Leave hiding spot", () => { G.hidden = false; me.visible = true; });
      for (const n of civ) { if (n.vanish || n.talk) continue; const d = near(n.x, n.z); if (d < 2.7 && !G.hidden) off(d - 0.4, `💬 Talk to ${n.name.split(" ")[0]}`, () => act.current.talkTo(n.id)); }
      return best as null | { d: number; label: string; run: () => void; hold?: number };
    };
    const escape = (route: string) => { G.escapeRoute = route; G.choice = "accuse"; setChoice("accuse"); try { document.exitPointerLock?.(); } catch {} void route; };
    act.current.talkTo = (id: string) => { if (G.talking) return; const n = civById(id); G.talking = id; n.talk = true; G.talked.add(id); try { document.exitPointerLock?.(); } catch {} setPrompt(null); setTalk({ id, name: n.name, role: n.role, line: "Ask me anything, detective. Or show me something.", mood: "calm", busy: false }); if (G.m === 0 && G.talked.size >= 3) { setTimeout(() => { G.m = 1; G.dark = true; G.darkF = 1; G.ck = { x: px, z: pz }; startMission(1, "Every light in the palace dies at once. Someone planned this.", ""); stinger(50); for (const g of guards) { g.st = "look"; g.tx = -30; g.tz = -30; g.t = 12; } speak("Please remain calm. There is a power failure.", { female: true, mood: "nervous" }); }, 2500); } refresh(); };
    act.current.endTalk = () => { const id = G.talking; if (id) civById(id).talk = false; G.talking = null; stopSpeaking(); setTalk(null); };
    act.current.ask = (topic: "where" | "saw" | "groom" | "evidence", ev?: string) => { const id = G.talking; if (!id) return; const n = civById(id); const r = reply(id, topic, ev, C, { asked: G.asked, shownProof: G.shown }, G.groomMissing); setTalk((t) => (t ? { ...t, line: r.text, mood: r.mood } : t)); speak(r.text, { female: n.female, mood: r.mood }); if (r.hint === "door" && !G.doorHint) { G.doorHint = true; toast("Confession: the passage is behind the west-corridor bookshelf", "good"); } if (id === C.culprit && topic === "where" && r.mood === "cornered") toast("😰 Their story is falling apart", "info"); };
    act.current.trust = (id: string) => { G.choice = null; setChoice(null); G.trust = id; G.m = 6; G.tunnelUnlocked = true; vis("tunnel", true); const gd = guards.find((g) => g.id === "gate")!;
      if (id === "none") { subtitle("You trust nobody. Smart. Gate, wall or tunnel; the guards are all yours.", 6000); }
      else if (id === C.culprit) { G.betrayed = true; subtitle(`${SUSPECTS.find((s) => s.id === id)!.name.split(" (")[0]} smiles… and radios the guards. 'The detective is in the west wing.' You were betrayed.`, 8000); stinger(40); for (const g of guards) { g.st = "chase"; g.aw = 1; g.speed = 1.5; } }
      else { G.allyOpen = true; gd.gone = true; gd.g.visible = false; gd.cone.visible = false; subtitle(`${SUSPECTS.find((s) => s.id === id)!.name.split(" (")[0]}: 'I will clear the gate. Run.' The gate guard is called away.`, 8000); }
      startMission(6, "", ""); refresh(); };
    act.current.accuse = (id: string) => { const r = G.escapeRoute; G.choice = null; setChoice(null); const nm = SUSPECTS.find((s) => s.id === id)?.name.split(" (")[0] ?? ""; finish(id === "none" ? "partial" : id === C.culprit ? "hero" : "wrong", nm); void r; };
    act.current.start = () => { try { new (window.AudioContext || (window as any).webkitAudioContext)().resume(); } catch {} if (G.phase !== "title") return; setPh("cine"); G.cineT = 0; G.cineStep = 0; startMusic(); try { if (!isCoarse) Promise.resolve(cv.requestPointerLock?.()).catch(() => {}); } catch {} };
    const endCine = () => { stopSpeaking(); stopMusic(); setPh("play"); setSub(null); setBanner(null); px = 0; pz = -5; yaw = 0; pyaw = Math.PI; setTimeout(() => setBanner({ a: "MISSION 1 · NEW MECHANIC: TALK", b: "THE INVITATION" }), 300); setTimeout(() => setBanner(null), 5000); setTimeout(() => subtitle("Everyone has a secret. Someone wants you dead. You have 45 minutes.", 6000), 900); refresh(); };
    act.current.skip = () => { if (G.phase === "cine") endCine(); };
    act.current.interact = () => { if (G.phase !== "play" || G.talking || G.choice || G.popup) return; const it = items(); if (it && !it.hold) it.run(); };
    act.current.closePopup = () => { G.popup = false; setPopup(null); };
    act.current.notes = () => { if (G.phase !== "play" || G.talking) return; G.notes = !G.notes; setNotes(G.notes); if (G.notes) try { document.exitPointerLock?.(); } catch {} };
    act.current.throw = throwCoin; act.current.crouch = () => { crouch = !crouch; }; act.current.run = (v: boolean) => { G.mobileRun = v; };
    act.current.holdStart = (v: boolean) => { G.holding = v; if (!v) { G.hold = 0; } };
    act.current.quality = () => { localStorage.setItem("lgq", hi ? "low" : "high"); location.reload(); };

    /* input */
    const keys: Record<string, boolean> = {}; const typing = (e: Event) => { const t = e.target as HTMLElement; return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA"); };
    const kd = (e: KeyboardEvent) => { if (typing(e)) return; const k = e.key.toLowerCase(); keys[k] = true; if (k === "e") { if (G.popup) act.current.closePopup(); else { act.current.interact(); G.holding = true; } } if (k === "q") throwCoin(); if (k === "c") crouch = !crouch; if (k === "tab") { e.preventDefault(); act.current.notes(); } if (k === "escape") { if (G.talking) act.current.endTalk(); else if (G.notes) act.current.notes(); } if (k === " ") { e.preventDefault(); if (G.phase === "cine") act.current.skip(); else if (jumpT <= 0 && !G.talking) jumpT = 0.001; } };
    const ku = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); keys[k] = false; if (k === "e") { G.holding = false; G.hold = 0; } };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    const plc = () => {}; document.addEventListener("pointerlockchange", plc);
    const mm = (e: MouseEvent) => { if (document.pointerLockElement === cv && G.phase === "play" && !G.talking && !G.notes && !G.choice) { yaw -= e.movementX * 0.0032; pitch = Math.max(-0.25, Math.min(1.0, pitch + e.movementY * 0.0028)); } }; document.addEventListener("mousemove", mm);
    let drag = -1, lx = 0, ly = 0;
    const pd = (e: PointerEvent) => { if (e.pointerType === "mouse") { if (!isCoarse && G.phase === "play" && !G.talking && !G.notes && !G.choice && document.pointerLockElement !== cv) { try { Promise.resolve(cv.requestPointerLock?.()).catch(() => {}); } catch {} } return; } drag = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); };
    const pmv = (e: PointerEvent) => { if (e.pointerId === drag) { yaw -= (e.clientX - lx) * 0.006; pitch = Math.max(-0.25, Math.min(1.0, pitch + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; } }; const pu = (e: PointerEvent) => { if (e.pointerId === drag) drag = -1; };
    cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pmv); cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu);
    let jx = 0, jy = 0, jid = -1;
    const jm = (e: PointerEvent) => { const joy = joyRef.current, knob = knobRef.current; if (!joy || !knob) return; const r = joy.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy), R = r.width / 2; if (m > R) { dx = (dx / m) * R; dy = (dy / m) * R; } jx = dx / R; jy = -dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
    act.current.jd = (e: PointerEvent) => { jid = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); jm(e); }; act.current.jmv = (e: PointerEvent) => { if (e.pointerId === jid) jm(e); }; act.current.ju = (e: PointerEvent) => { if (e.pointerId === jid) { jid = -1; jx = jy = 0; const k = knobRef.current; if (k) k.style.transform = "translate(0,0)"; } };
    if (process.env.NODE_ENV !== "production") (window as any).__lg = { G, C, tp: (x: number, z: number, y = 0) => { px = x; pz = z; yaw = y; }, start: () => act.current.start(), skip: () => act.current.skip(), take, guards, civ, free: (x: number, z: number) => { const o = { x, z }; resolve(o, 0.5); return Math.hypot(o.x - x, o.z - z) < 0.05; }, items, setOutfit };

    /* minimap */
    const MW = 168, MH = 132; let mapBase: HTMLCanvasElement | null = null; const mxx = (x: number) => ((x + 65) / 130) * MW, mzz = (z: number) => ((z + 55) / 102) * MH;
    { const c = document.createElement("canvas"); c.width = MW; c.height = MH; const x = c.getContext("2d")!; x.fillStyle = "#0b1420"; x.fillRect(0, 0, MW, MH); x.fillStyle = "#17301f"; x.fillRect(mxx(31), mzz(-10), mxx(65) - mxx(31), mzz(46) - mzz(-10)); x.fillStyle = "#202228"; x.fillRect(mxx(-65), mzz(-10), mxx(-31) - mxx(-65), mzz(46) - mzz(-10)); x.fillRect(mxx(-5), mzz(22), mxx(5) - mxx(-5), mzz(47) - mzz(22)); x.fillStyle = "#3a2a2a"; x.fillRect(mxx(-36), mzz(-52), mxx(36) - mxx(-36), mzz(-12) - mzz(-52)); x.fillStyle = "#7a5a40"; x.fillRect(mxx(-24), mzz(-51), mxx(24) - mxx(-24), mzz(-13) - mzz(-51)); mapBase = c; }

    /* frame loop */
    let raf = 0, hudT = 0, mapT = 0; const clock = new THREE.Clock(); const v3 = new THREE.Vector3(), lookV = new THREE.Vector3();
    const camPts = [[0, 3.2, 46], [0, 3.0, 30], [0, 3.4, 14], [0, 4.0, -2], [0, 3.6, -14], [0, 3.0, -26], [0, 3.6, -36], [2, 4.6, -39]].map((p) => new THREE.Vector3(...(p as [number, number, number])));
    const lookPts = [[0, 3, 30], [0, 3.5, 12], [0, 4, -5], [0, 4, -20], [0, 3.5, -30], [0, 3, -40], [0, 3, -46], [0, 2.5, -48]].map((p) => new THREE.Vector3(...(p as [number, number, number])));
    const cc = new THREE.CatmullRomCurve3(camPts, false, "catmullrom", 0.5), lc = new THREE.CatmullRomCurve3(lookPts, false, "catmullrom", 0.5);
    const CINE = 30; const LINES: [number, string, string?][] = [[0.5, "RAJASTHAN. 8:59 PM."], [3.5, "Eight hundred guests. One palace."], [7, "A wedding that merges two empires."], [10.5, "In forty-five minutes, the groom will vanish."], [14.5, "The vault will be empty."], [18, "And someone has already chosen who takes the blame."], [22.5, "EVERYONE HAS A SECRET.", "tag"], [26, "SOMEONE WANTS YOU DEAD.", "tag"]];
    let lastPrompt: string | null = null, lastLabel = "";
    const loop = () => {
      raf = requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime; const playing = G.phase === "play";
      const frozen = G.talking || G.choice || G.popup || G.notes;
      if (G.phase === "cine") { G.cineT += dt; const u = Math.min(1, G.cineT / CINE); const e = u * u * (3 - 2 * u) * 0.3 + u * 0.7; camera.position.copy(cc.getPoint(e)); lookV.copy(lc.getPoint(e)); camera.lookAt(lookV); while (G.cineStep < LINES.length && G.cineT >= LINES[G.cineStep][0]) { const L = LINES[G.cineStep++]; if (L[2]) { setBanner({ a: "", b: L[1] }); stinger(80); setTimeout(() => setBanner(null), 3200); } else subtitle(L[1], 3200); } if (G.cineT > CINE) endCine(); }
      else if (G.phase === "title") { const a = time * 0.09; camera.position.set(Math.sin(a) * 38, 10 + Math.sin(time * 0.2) * 1.5, 14 + Math.cos(a) * 26); camera.lookAt(0, 6, -26); }
      /* darkness smooth */
      const tgt = G.dark ? 0.06 : 1; const prev = G.darkF; G.darkF += (tgt - G.darkF) * Math.min(1, dt * 3); if (Math.abs(G.darkF - prev) > 0.001 || G.dark) setDark(G.darkF);
      if (playing && !frozen) {
        G.t += dt; const left = 900 - G.t; if (left <= 0) finish("time");
        /* player */
        let ix = jx, iy = jy; if (keys["w"] || keys["arrowup"]) iy += 1; if (keys["s"] || keys["arrowdown"]) iy -= 1; if (keys["d"] || keys["arrowright"]) ix += 1; if (keys["a"] || keys["arrowleft"]) ix -= 1;
        const mag = Math.min(1, Math.hypot(ix, iy)), moving = mag > 0.08 && !G.hidden; const wantRun = (keys["shift"] || G.mobileRun || (isCoarse && mag > 0.95)) && moving && !crouch;
        if (G.stam === undefined) G.stam = 1; if (G.stam <= 0.02) G.tired = true; if (G.tired && G.stam > 0.3) G.tired = false; const run = wantRun && G.stam > 0.04 && !G.tired; G.stam = run ? Math.max(0, G.stam - dt / 6.5) : Math.min(1, G.stam + dt * (moving ? 0.12 : 0.3));
        G.running = run; G.crouch = crouch; const sp = (run ? 7 : crouch ? 1.9 : 3.5) * mag; let tvx = 0, tvz = 0;
        if (moving) { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); let a = fx * iy + rx * ix, b = fz * iy + rz * ix; const l = Math.hypot(a, b) || 1; a /= l; b /= l; tvx = a * sp; tvz = b * sp; pyaw = lerpAng(pyaw, Math.atan2(a, b), Math.min(1, dt * 12)); }
        vx += (tvx - vx) * Math.min(1, dt * 10); vz += (tvz - vz) * Math.min(1, dt * 10); const o = { x: px + vx * dt, z: pz + vz * dt }; resolve(o, 0.38); for (const n of civ) { if (n.vanish) continue; const dx = o.x - n.x, dz = o.z - n.z, dd = Math.hypot(dx, dz); if (dd < 0.65 && dd > 0.001) { o.x = n.x + (dx / dd) * 0.65; o.z = n.z + (dz / dd) * 0.65; } } px = o.x; pz = o.z;
        const spd = Math.hypot(vx, vz); pph += dt * (spd > 5 ? 13 : 8.5) * Math.min(1, spd / 3) + dt * 1.5; if (jumpT > 0) { jumpT += dt; if (jumpT > 0.6) jumpT = 0; } const jy2 = jumpT > 0 ? Math.sin((jumpT / 0.6) * Math.PI) * 0.7 : 0;
        me.position.set(px, jy2, pz); me.rotation.y = pyaw; me.scale.y = crouch ? 0.82 : 1; const rg = rigs[G.outfit as Outfit].userData.rig; animate(rg, pph, spd > 0.4 ? Math.min(1.45, spd / 3.6) : 0, time);
        if (G.hidden) me.visible = false;
        /* torch */
        torch.position.set(px, 1.7, pz); torch.target.position.set(px - Math.sin(pyaw + Math.PI) * 0 + Math.sin(pyaw) * 6, 0.5, pz + Math.cos(pyaw) * 6);
        /* civilians */
        for (const n of civ) { if (n.vanish) { n.moving = false; continue; } if (n.talk) { n.moving = false; n.yaw = lerpAng(n.yaw, Math.atan2(px - n.x, pz - n.z), Math.min(1, dt * 6)); } else if (n.wait > 0) { n.wait -= dt; n.moving = false; } else { const [tx, tz, w] = n.route[n.ri]; const dx = tx - n.x, dz = tz - n.z, dd = Math.hypot(dx, dz); if (dd < 0.5) { n.wait = w; n.ri = (n.ri + 1) % n.route.length; n.moving = false; } else { const q = { x: n.x + (dx / dd) * n.speed * dt, z: n.z + (dz / dd) * n.speed * dt }; resolve(q, 0.35); n.stuck += Math.hypot(q.x - n.x, q.z - n.z); n.x = q.x; n.z = q.z; n.yaw = lerpAng(n.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6)); n.moving = true; n.ph += dt * 7 * n.speed; n.stuckT += dt; if (n.stuckT > 1.5) { if (n.stuck < n.speed * n.stuckT * 0.25) { n.ri = (n.ri + 1) % n.route.length; n.wait = 0.2; } n.stuck = 0; n.stuckT = 0; } } }
          n.g.position.set(n.x, 0, n.z); n.g.rotation.y = n.yaw; animate(n.rig, n.moving ? n.ph : time * 1.2 + n.ph, n.moving ? 0.85 : 0.03, time);
          /* following detection */
          const dd2 = Math.hypot(n.x - px, n.z - pz), behind = Math.sin(n.yaw) * (px - n.x) + Math.cos(n.yaw) * (pz - n.z) < 0;
          if (n.moving && behind && dd2 < 4.5 && !G.hidden) { n.follow += dt; if (n.follow > 7) { n.follow = 0; n.wait = 4; n.yaw = Math.atan2(px - n.x, pz - n.z); subtitle(`${n.name.split(" ")[0]}: “Why are you following me?”`, 3500); toast("A guest reported you", "bad"); for (const g of guards) if (!g.gone && Math.hypot(g.x - n.x, g.z - n.z) < 22) { g.st = "look"; g.tx = px; g.tz = pz; g.t = 6; } } } else n.follow = Math.max(0, n.follow - dt); }
        /* guards */
        const zone = zoneAt(px, pz); const restricted = RESTRICTED.includes(zone); let maxAw = 0;
        const mult = G.outfit === "security" ? 0.3 : G.outfit === "waiter" ? (restricted ? 1.4 : 0.8) : restricted ? 2.4 : 1; const heat = G.wanted && G.outfit !== "security" ? (G.outfit === "waiter" ? 1.0 : 1.5) : 1;
        for (const g of guards) { if (g.gone) { g.cone.visible = false; continue; } const dx = px - g.x, dz = pz - g.z, d = Math.hypot(dx, dz);
          const range = 14 * (crouch ? 0.55 : 1) * (G.running ? 1.5 : 1) * (G.dark ? 0.7 : 1) * (G.outfit === "security" ? 0.7 : 1); const facing = Math.sin(g.yaw) * dx + Math.cos(g.yaw) * dz; const inCone = d < 2.5 || (facing / (d || 1) > Math.cos(0.72) && d < range);
          const seen = !G.hidden && inCone && los(g.x, g.z, px, pz) && !(G.outfit === "security" && d > 3.5 && g.st !== "chase" && !G.betrayed && !restricted && false);
          if (seen) { const closeRecog = G.outfit === "security" && d < 3.2 ? 1.0 : 0; g.aw = Math.min(1, g.aw + ((1 - d / range) * 1.6 + 0.25 + closeRecog) * mult * heat * dt); g.tx = px; g.tz = pz; } else g.aw = Math.max(0, g.aw - 0.18 * dt);
          if (G.hidden && g.st === "chase") g.aw = Math.max(g.aw, 0.5);
          if (g.aw >= 1 && g.st !== "chase" && !G.hidden) { g.st = "chase"; g.t = 8; toast("🚨 SPOTTED!", "bad"); stinger(55); for (const o2 of guards) if (o2 !== g && !o2.gone && Math.hypot(o2.x - g.x, o2.z - g.z) < 25) { o2.st = "look"; o2.tx = px; o2.tz = pz; o2.t = 8; o2.aw = Math.max(o2.aw, 0.5); } }
          else if (g.aw > 0.4 && g.st === "patrol") { g.st = "look"; g.t = 4; }
          if (g.st === "chase") { if (seen) g.t = 6; else g.t -= dt; const ax = px - g.x, az = pz - g.z, ad = Math.hypot(ax, az); if (ad < 1.4 && !G.hidden) { caught(); g.st = "patrol"; } else if (!G.hidden || ad > 2) { const sp2 = (G.betrayed ? 6.8 : 6.3) * dt; const q = { x: g.x + (ax / ad) * sp2, z: g.z + (az / ad) * sp2 }; resolve(q, 0.35); g.x = q.x; g.z = q.z; g.yaw = lerpAng(g.yaw, Math.atan2(ax, az), Math.min(1, dt * 10)); g.moving = true; g.ph += dt * 13; } if (g.t <= 0 && !G.betrayed) { g.st = "search"; g.t = 5; g.aw = 0.3; } }
          else if (g.st === "look" || g.st === "search") { g.t -= dt; const ax = g.tx - g.x, az = g.tz - g.z, ad = Math.hypot(ax, az); if (ad > 1.2) { const q = { x: g.x + (ax / ad) * 3.2 * dt, z: g.z + (az / ad) * 3.2 * dt }; resolve(q, 0.35); g.x = q.x; g.z = q.z; g.yaw = lerpAng(g.yaw, Math.atan2(ax, az), Math.min(1, dt * 8)); g.moving = true; g.ph += dt * 9; } else { g.moving = false; g.yaw += dt * 1.4; if (G.hidden && ad < 2.2 && Math.random() < dt * 0.15) { G.hidden = false; me.visible = true; g.aw = 1; } } if (g.t <= 0) { g.st = "patrol"; } }
          else { if (g.wait > 0) { g.wait -= dt; g.moving = false; g.yaw += Math.sin(time * 0.7 + g.ph) * dt * 0.8; } else { const [tx, tz, w] = g.route[g.ri]; const ax = tx - g.x, az = tz - g.z, ad = Math.hypot(ax, az); if (ad < 0.7) { g.wait = w; g.ri = (g.ri + 1) % g.route.length; g.moving = false; } else { const q = { x: g.x + (ax / ad) * 1.7 * dt, z: g.z + (az / ad) * 1.7 * dt }; resolve(q, 0.35); g.stuck += Math.hypot(q.x - g.x, q.z - g.z); g.x = q.x; g.z = q.z; g.yaw = lerpAng(g.yaw, Math.atan2(ax, az), Math.min(1, dt * 6)); g.moving = true; g.ph += dt * 8; g.stuckT += dt; if (g.stuckT > 1.5) { if (g.stuck < 1.7 * g.stuckT * 0.25) { g.ri = (g.ri + 1) % g.route.length; g.wait = 0.3; } g.stuck = 0; g.stuckT = 0; } } } }
          g.g.position.set(g.x, 0, g.z); g.g.rotation.y = g.yaw; animate(g.rig, g.moving ? g.ph : time, g.moving ? (g.st === "chase" ? 1.5 : 0.9) : 0.03, time);
          g.cone.position.set(g.x, 0.06, g.z); g.cone.rotation.z = g.yaw - Math.PI / 2 + Math.PI; (g.cone.material as THREE.MeshBasicMaterial).opacity = g.st === "chase" ? 0.28 : 0.1 + g.aw * 0.25; g.cone.visible = Math.hypot(g.x - px, g.z - pz) < 28; maxAw = Math.max(maxAw, g.aw); }
        G.aw = maxAw; if (G.terminal > 0) G.terminal -= dt;
        /* holds */
        const it = items(); if (it?.hold && G.holding) { G.hold += dt / it.hold; if (G.hold >= 1) { G.hold = 0; G.holding = false; it.run(); } } else if (!G.holding) G.hold = 0;
        const p2 = it ? it.label : null; if (p2 !== lastPrompt) { lastPrompt = p2; setPrompt(p2); }
        /* random dynamic events */
        for (const k of Object.keys(G.events)) if (G.t > G.events[k] && G.m >= 1) { G.events[k] += 90 + Math.random() * 60;
          if (k === "arg") { const a = civ.filter((n) => !n.vanish && !n.talk); const A = a[Math.floor(Math.random() * a.length)], B = a[Math.floor(Math.random() * a.length)]; if (A && B && A !== B) { A.wait = B.wait = 8; A.yaw = Math.atan2(B.x - A.x, B.z - A.z); B.yaw = A.yaw + Math.PI; subtitle(`${A.name.split(" ")[0]} and ${B.name.split(" ")[0]} are arguing loudly near the dance floor.`, 5000); } }
          if (k === "move") { const a = civ.filter((n) => !n.vanish && !n.talk && !["meera", "sethi"].includes(n.id)); const A = a[Math.floor(Math.random() * a.length)]; if (A) { A.ri = Math.floor(Math.random() * A.route.length); A.wait = 0; toast(`${A.name.split(" ")[0]} suddenly changes location`); } }
          if (k === "flick") { if (!G.dark) { G.darkF = 0.4; toast("The lights flicker…"); } } }
        if (G.m >= 3 && !G.destroyed && G.t > 330) { const left2 = C.evidence.filter((e) => e.kind === "proof" && !G.have.has(e.id) && marks[e.id]?.g.visible); if (left2.length >= 2) { const v = left2[0]; G.destroyed = true; vis(v.id, false); G.removed.add(v.id); toast(`🔥 Evidence destroyed: ${v.title}. Someone is cleaning up.`, "bad"); stinger(60); } else G.destroyed = true; }
      }
      /* camera */
      if (G.phase === "play" || G.phase === "end") {
        if (G.talking) { const n = civById(G.talking); const dx = n.x - px, dz = n.z - pz, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl, rx = uz, rz = -ux; v3.set(px - ux * 0.7 + rx * 1.45, 1.62, pz - uz * 0.7 + rz * 1.45); camera.position.lerp(v3, Math.min(1, dt * 4)); lookV.set(n.x + rx * 0.15, 1.5, n.z + rz * 0.15); camera.lookAt(lookV); }
        else { const D = (camera.aspect < 1 ? 5.2 : 4.4) * (crouch ? 0.85 : 1), cp = Math.cos(pitch), sp2 = Math.sin(pitch), tx = px + Math.cos(yaw) * 0.55, tz = pz - Math.sin(yaw) * 0.55, ty = crouch ? 1.2 : 1.55, dx = Math.sin(yaw) * cp, dz = Math.cos(yaw) * cp; const t = Math.min(D, rayT(tx, tz, dx, dz, D + 0.3) - 0.35), Dd = Math.max(1.2, t); v3.set(tx + dx * Dd, Math.max(0.6, ty + sp2 * Dd), tz + dz * Dd); camera.position.lerp(v3, Math.min(1, dt * 14)); lookV.set(tx - dx * 0.3, ty + 0.25, tz - dz * 0.3); camera.lookAt(lookV); }
        const baseFov = camera.aspect < 1 ? 70 : 60; camera.fov += (baseFov + (G.running ? 7 : 0) - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix();
      }
      /* markers */
      for (const id in marks) { const m = marks[id]; if (!m.g.visible) continue; const d = Math.hypot(px - m.x, pz - m.z); m.g.rotation.y = time * 2; m.g.position.y = m.y + Math.sin(time * 2 + m.x) * 0.06; m.g.children.forEach((c) => (c.visible = d < 13)); }
      world.update(time, dt, px, pz); if (grade) { grade.uniforms.time.value = time; grade.uniforms.alert.value = G.aw > 0.5 ? G.aw : 0; }
      if (composer) composer.render(dt); else renderer.render(scene, camera);
      /* labels + hud */
      const W = el.clientWidth, H = el.clientHeight;
      for (const n of civ) { const d = Math.hypot(n.x - px, n.z - pz); if (G.phase !== "play" || d > 18 || n.vanish || G.talking === n.id || G.dark) { n.label.style.visibility = "hidden"; continue; } v3.set(n.x, 2.1, n.z).project(camera); if (v3.z > 1) { n.label.style.visibility = "hidden"; continue; } n.label.style.visibility = "visible"; n.label.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W}px,${(-v3.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`; }
      for (const g of guards) { if (g.gone || G.phase !== "play") { g.label.style.visibility = "hidden"; continue; } v3.set(g.x, 2.2, g.z).project(camera); const d = Math.hypot(g.x - px, g.z - pz); if (v3.z > 1 || d > 24) { g.label.style.visibility = "hidden"; continue; } g.label.style.visibility = "visible"; g.label.style.color = g.st === "chase" ? "#ff6b6b" : g.aw > 0.4 ? "#fbbf24" : "#fff"; g.label.textContent = g.st === "chase" ? `🚨 ${g.name}` : g.aw > 0.4 ? `❓ ${g.name}` : `🛡️ ${g.name}`; g.label.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W}px,${(-v3.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`; }
      hudT += dt; if (hudT > 0.12 && G.phase === "play") { hudT = 0; const z = zoneAt(px, pz); const sig = `${Math.round(G.aw * 20)}|${Math.round((G.stam ?? 1) * 25)}|${Math.floor(G.t)}|${z}|${G.outfit}|${G.coins}|${G.hidden}|${G.wanted}|${G.dark}|${Math.round(G.hold * 20)}`; if (sig !== lastLabel) { lastLabel = sig; setHud((h) => ({ ...h, aw: G.aw, stam: G.stam ?? 1, clock: clockOf(G.t), left: Math.max(0, 900 - G.t), zone: z, outfit: G.outfit, coins: G.coins, hidden: G.hidden, wanted: G.wanted, dark: G.dark, hold: G.hold })); } }
      mapT += dt; const mc = mapRef.current; if (mc && mapBase && mapT > 0.08 && G.phase === "play") { mapT = 0; const x = mc.getContext("2d")!; x.clearRect(0, 0, MW, MH); x.drawImage(mapBase, 0, 0);
        for (const id of ["fuse", "door", "gate", "wall", "tunnel"]) { const m = marks[id]; if (m?.g.visible && ((id === "fuse" && G.dark) || (id === "door" && G.m === 4) || (G.m >= 5 && id !== "fuse" && id !== "door"))) { x.fillStyle = id === "fuse" ? "#7dd3fc" : "#86efac"; x.beginPath(); x.arc(mxx(m.x), mzz(m.z), 3, 0, 7); x.fill(); } }
        if (G.terminal > 0 || G.dark === false && false) for (const g of guards) { if (g.gone) continue; x.fillStyle = g.st === "chase" ? "#ff3b3b" : "#fbbf24"; x.beginPath(); x.arc(mxx(g.x), mzz(g.z), 2.4, 0, 7); x.fill(); }
        else for (const g of guards) { if (g.gone || Math.hypot(g.x - px, g.z - pz) > 22) continue; x.fillStyle = g.st === "chase" ? "#ff3b3b" : "#fbbf24"; x.beginPath(); x.arc(mxx(g.x), mzz(g.z), 2.4, 0, 7); x.fill(); }
        if (px < 70) { x.save(); x.translate(mxx(px), mzz(pz)); x.rotate(-pyaw + Math.PI); x.fillStyle = "#3be3ff"; x.beginPath(); x.moveTo(0, -5); x.lineTo(3.5, 4); x.lineTo(-3.5, 4); x.closePath(); x.fill(); x.restore(); } }
    };
    const onResize = () => { renderer.setSize(el.clientWidth, el.clientHeight); composer?.setSize(el.clientWidth, el.clientHeight); camera.aspect = el.clientWidth / el.clientHeight; camera.updateProjectionMatrix(); };
    addEventListener("resize", onResize); onResize(); loop(); setReady(true); refresh();
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", onResize); removeEventListener("keydown", kd); removeEventListener("keyup", ku); document.removeEventListener("pointerlockchange", plc); document.removeEventListener("mousemove", mm); stopMusic(); stopSpeaking(); lab.innerHTML = ""; composer?.dispose(); pm.dispose(); renderer.dispose(); el.removeChild(cv); };
  }, []);

  const mins = Math.floor(hud.left / 60 * (45 / 15)), low = hud.left < 180;
  const suspects = SUSPECTS; const proofs = kase ? kase.evidence.filter((e) => have.includes(e.id)) : [];
  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-black text-white">
      <div ref={mount} className="absolute inset-0" /><div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" />
      <div className="pointer-events-none absolute inset-0 z-50 bg-black transition-opacity duration-500" style={{ opacity: fade }} />
      {phase === "title" && (
        <div className="absolute inset-0 z-30 grid place-items-center p-5" style={{ background: "radial-gradient(ellipse at center,rgba(8,4,20,.2),rgba(8,4,20,.88))" }}>
          <div className="mx-auto max-w-xl text-center">
            <div className="text-[11px] uppercase tracking-[.4em] text-gold/80">A 45-minute thriller</div>
            <h1 className="font-display mt-2 text-6xl gold-text sm:text-7xl">The Last<br />Guest</h1>
            <p className="mt-3 text-lg italic text-white/85">“Everyone has a secret. Someone wants you dead.”</p>
            <button disabled={!ready} onClick={() => act.current.start()} className="btn-primary mt-7 w-full max-w-xs rounded-2xl py-4 text-lg disabled:opacity-50">▶ Attend the wedding</button>
            <div className="glass mx-auto mt-6 grid max-w-md grid-cols-2 gap-x-6 gap-y-1 rounded-2xl p-4 text-left text-xs text-white/75"><span><b className="text-gold">WASD</b> move</span><span><b className="text-gold">Shift</b> run</span><span><b className="text-gold">C</b> crouch</span><span><b className="text-gold">Space</b> jump</span><span><b className="text-gold">E</b> interact (hold)</span><span><b className="text-gold">Q</b> throw distraction</span><span><b className="text-gold">Tab</b> case notes</span><span><b className="text-gold">Esc</b> release mouse</span></div>
            <div className="mt-4 flex justify-center gap-3 text-xs"><button onClick={() => act.current.quality()} className="glass rounded-full px-4 py-2">Graphics: {hiq ? "HD" : "Lite"} (tap to switch)</button><a href="/" className="glass rounded-full px-4 py-2">Classic mode</a></div>
          </div>
        </div>
      )}
      {phase === "cine" && (<><div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[11%] bg-black" /><div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[16%] bg-black" />{sub && <div className="fadein pointer-events-none absolute inset-x-0 bottom-[3%] z-40 mx-auto max-w-2xl px-6 text-center text-lg font-medium text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.9)] sm:text-xl">{sub}</div>}{banner && <div className="fadein pointer-events-none absolute inset-x-0 top-[38%] z-40 text-center"><div className="font-display text-4xl gold-text drop-shadow-lg sm:text-6xl">{banner.b}</div></div>}<button onClick={() => act.current.skip()} className="glass-strong absolute right-4 top-[13%] z-40 rounded-full px-4 py-2 text-xs">Skip ⏭ (Space)</button></>)}
      {phase === "play" && (<>
        <div className="pointer-events-none absolute left-3 top-3 z-20 w-[min(52vw,300px)]">
          <div className="glass-strong rounded-2xl px-3 py-2.5"><div className="text-[9px] uppercase tracking-[.2em] text-gold/80">Mission {hud.m + 1}/7 · {MISSIONS[hud.m].t}</div><div className="mt-1 text-[13px] font-semibold leading-tight">{hud.obj}</div>
            <div className="mt-2 text-[10px] text-white/60">Proof against the mastermind: {hud.ev}/3 found</div></div>
          <div className="mt-2 flex items-center gap-2"><div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full" style={{ width: `${hud.stam * 100}%`, background: hud.stam < 0.25 ? "#ef4444" : "#3be3ff" }} /></div><span className="text-[9px] uppercase tracking-widest text-white/50">stamina</span></div>
          <div className="mt-1 text-[10px] text-white/70">👔 {hud.outfit}{hud.wanted ? " · 🔴 WANTED" : ""} · 🪙 {hud.coins}{hud.hidden ? " · 🫥 hidden" : ""}</div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-3 z-20 mx-auto w-fit text-center"><div className={`rounded-full px-4 py-1 text-sm font-bold tracking-widest ${low ? "bg-rose-600/90" : "glass-strong"}`}>🕘 {hud.clock} · {Math.floor(hud.left / 20)}:{String(Math.floor((hud.left * 3) % 60)).padStart(2, "0")} left</div><div className="mt-1 h-1 w-40 overflow-hidden rounded-full bg-white/15 mx-auto"><div className="h-full" style={{ width: `${hud.aw * 100}%`, background: hud.aw > 0.6 ? "#ef4444" : "#fbbf24" }} /></div><div className="text-[9px] uppercase tracking-widest text-white/50">suspicion</div></div>
        <div className="absolute right-3 top-3 z-20 flex flex-col items-end gap-2"><div className="glass-strong overflow-hidden rounded-2xl p-1"><canvas ref={mapRef} width={168} height={132} className="block rounded-xl" style={{ width: coarse ? 112 : 168, height: coarse ? 88 : 132 }} /><div className="px-1 pb-0.5 pt-1 text-center text-[10px] uppercase tracking-widest text-gold/80">{hud.zone}</div></div><button onClick={() => act.current.notes()} className="glass-strong rounded-full px-3 py-2 text-xs">📋 Notes{coarse ? "" : " (Tab)"}</button></div>
        {hud.hold > 0 && <div className="pointer-events-none absolute inset-x-0 bottom-[34%] z-20 mx-auto h-2 w-40 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-gold" style={{ width: `${hud.hold * 100}%` }} /></div>}
        {hud.dark && <div className="pointer-events-none absolute inset-0 z-10" style={{ boxShadow: "inset 0 0 160px 40px rgba(0,0,0,.65)" }} />}
        <div className="pointer-events-none absolute inset-x-0 top-14 z-30 flex flex-col items-center gap-2">{toasts.map((t) => <div key={t.id} className="pop rounded-full px-4 py-2 text-xs font-semibold shadow-lg" style={{ background: t.kind === "good" ? "rgba(5,150,105,.92)" : t.kind === "bad" ? "rgba(190,18,60,.92)" : "rgba(30,20,50,.92)" }}>{t.text}</div>)}</div>
        {banner && <div className="fadein pointer-events-none absolute inset-x-0 top-[28%] z-30 text-center"><div className="text-[11px] uppercase tracking-[.35em] text-gold/80">{banner.a}</div><div className="font-display mt-1 text-3xl gold-text drop-shadow-lg sm:text-5xl">{banner.b}</div></div>}
        {sub && !talk && <div className="fadein pointer-events-none absolute inset-x-0 bottom-[19%] z-20 mx-auto max-w-xl px-6 text-center text-[15px] font-medium text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.95)]">{sub}</div>}
        {prompt && !talk && !popup && !choice && <button onClick={() => { act.current.interact(); }} onPointerDown={() => act.current.holdStart(true)} onPointerUp={() => act.current.holdStart(false)} className="pop absolute inset-x-0 bottom-[28%] z-20 mx-auto w-fit rounded-2xl border border-gold/60 bg-black/70 px-5 py-3 text-sm font-semibold backdrop-blur"><span className="mr-2 rounded bg-gold px-2 py-0.5 text-xs font-black text-black">E</span>{prompt}</button>}
        {coarse && !talk && !choice && (<><div ref={joyRef} onPointerDown={(e) => act.current.jd(e.nativeEvent)} onPointerMove={(e) => act.current.jmv(e.nativeEvent)} onPointerUp={(e) => act.current.ju(e.nativeEvent)} onPointerCancel={(e) => act.current.ju(e.nativeEvent)} className="absolute bottom-5 left-5 z-20 h-32 w-32 rounded-full border border-white/25 bg-white/10 backdrop-blur" style={{ touchAction: "none" }}><div ref={knobRef} className="absolute left-1/2 top-1/2 -ml-7 -mt-7 h-14 w-14 rounded-full bg-gradient-to-br from-gold to-marigold shadow-lg" /></div>
          <div className="absolute bottom-6 right-5 z-20 grid grid-cols-2 items-end gap-3"><button onClick={() => act.current.crouch()} className="glass-strong grid h-12 w-12 place-items-center rounded-full text-[10px] font-bold">CROUCH</button><button onClick={() => act.current.throw()} className="glass-strong grid h-12 w-12 place-items-center rounded-full text-[10px] font-bold">🪙 THROW</button><button onPointerDown={() => act.current.run(true)} onPointerUp={() => act.current.run(false)} onPointerCancel={() => act.current.run(false)} className="glass-strong grid h-14 w-14 place-items-center rounded-full text-xs font-bold">RUN</button><button onClick={() => act.current.interact()} onPointerDown={() => act.current.holdStart(true)} onPointerUp={() => act.current.holdStart(false)} className="grid h-16 w-16 place-items-center rounded-full bg-gold text-xl font-black text-black shadow-lg">E</button></div></>)}
      </>)}
      {popup && <div className="absolute inset-0 z-40 grid place-items-center bg-black/55 p-5"><div className="glass-strong pop max-w-sm rounded-3xl p-5 text-center"><div className="text-5xl">{popup.icon}</div><div className="font-display mt-2 text-2xl gold-text">{popup.title}</div><p className="mt-2 text-sm text-white/85">{popup.desc}</p><button onClick={() => act.current.closePopup()} className="btn-primary mt-4 w-full rounded-xl py-3">Got it (E)</button></div></div>}
      {talk && (<div className="absolute inset-x-0 bottom-0 z-40 p-3" style={{ background: "linear-gradient(to top,rgba(5,2,12,.95),transparent)" }}><div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-2"><div className="font-display text-xl gold-text">{talk.name}</div><div className="text-xs text-white/60">{talk.role}</div><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${talk.mood === "cornered" ? "bg-rose-600" : talk.mood === "nervous" ? "bg-amber-500 text-black" : "bg-emerald-600"}`}>{talk.mood}</span><button onClick={() => act.current.endTalk()} className="glass ml-auto rounded-full px-3 py-1 text-xs">✕ Leave</button></div>
        <div className="glass-strong mt-2 min-h-[64px] rounded-2xl p-3 text-[15px]">{talk.line}</div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs"><button onClick={() => act.current.ask("where")} className="glass rounded-xl p-2.5 text-left">💬 Where were you tonight?</button><button onClick={() => act.current.ask("saw")} className="glass rounded-xl p-2.5 text-left">👁 What did you see?</button><button onClick={() => act.current.ask("groom")} className="glass rounded-xl p-2.5 text-left">🤵 What about the groom?</button>
          <select defaultValue="" onChange={(e) => { if (e.target.value) { act.current.ask("evidence", e.target.value); e.target.value = ""; } }} className="glass rounded-xl bg-transparent p-2.5 text-left text-white"><option value="" className="text-black">🔎 Show evidence…</option>{proofs.map((p) => <option key={p.id} value={p.id} className="text-black">{p.icon} {p.title}</option>)}</select></div></div></div>)}
      {notes && kase && (<div className="absolute inset-0 z-40 overflow-y-auto bg-black/80 p-4"><div className="mx-auto max-w-lg"><div className="flex items-center"><div className="font-display text-2xl gold-text">Case notes</div><button onClick={() => act.current.notes()} className="glass ml-auto rounded-full px-4 py-2 text-xs">Close (Tab)</button></div>
        <div className="mt-1 text-[11px] text-white/50">Case #{kase.seed % 100000} · every run has a different mastermind. {hud.dark ? "" : ""}</div>
        <div className="glass mt-3 rounded-2xl p-3 text-sm"><b>Objective:</b> {hud.obj}</div>
        <div className="mt-3 space-y-2">{kase.evidence.filter((e) => have.includes(e.id)).map((e) => <div key={e.id} className="glass rounded-2xl p-3"><div className="text-sm font-semibold">{e.icon} {e.title} <span className="ml-1 text-[10px] uppercase text-white/40">{e.kind === "proof" ? "proof" : e.kind === "herring" ? "lead" : "item"}</span></div><div className="mt-1 text-xs text-white/75">{e.desc}</div></div>)}{!have.length && <div className="text-sm text-white/50">Nothing collected yet. Examine glinting items.</div>}</div>
        <div className="mt-4 text-xs uppercase tracking-widest text-gold/80">Suspects</div><div className="mt-1 grid gap-1 text-xs">{suspects.map((s) => { const n = kase.evidence.filter((e) => have.includes(e.id) && e.points === s.id).length; return <div key={s.id} className="glass flex items-center rounded-xl px-3 py-2"><span>{s.name}</span><span className="ml-auto text-white/60">{n} item{n === 1 ? "" : "s"} pointing here</span></div>; })}</div></div></div>)}
      {choice === "trust" && kase && (<div className="absolute inset-0 z-40 grid place-items-center bg-black/80 p-5"><div className="glass-strong pop max-w-md rounded-3xl p-5"><div className="text-[11px] uppercase tracking-[.3em] text-gold/80">Decision</div><div className="font-display mt-1 text-3xl gold-text">Trust nobody?</div><p className="mt-2 text-sm text-white/85">The groom is free but the palace is sealed. You need help at the gate. Three people knew about the passage. Whoever you call might be the one who took him.</p><div className="mt-4 grid gap-2">{suspects.slice(0, 3).map((s) => <button key={s.id} onClick={() => act.current.trust(s.id)} className="glass rounded-xl p-3 text-left text-sm">Call {s.name.split(" (")[0]}<span className="block text-[11px] text-white/50">{kase.evidence.filter((e) => have.includes(e.id) && e.points === s.id).length} proof pointing at them</span></button>)}<button onClick={() => act.current.trust("none")} className="btn-primary rounded-xl p-3 text-sm">Trust nobody: go alone</button></div></div></div>)}
      {choice === "accuse" && (<div className="absolute inset-0 z-40 grid place-items-center bg-black/80 p-5"><div className="glass-strong pop max-w-md rounded-3xl p-5"><div className="text-[11px] uppercase tracking-[.3em] text-gold/80">You made it out</div><div className="font-display mt-1 text-3xl gold-text">Who is the mastermind?</div><p className="mt-2 text-sm text-white/85">The press is waiting at the gate. Name the person who took the groom, or stay silent.</p><div className="mt-4 grid gap-2">{suspects.map((s) => <button key={s.id} onClick={() => act.current.accuse(s.id)} className="glass rounded-xl p-3 text-left text-sm">{s.name}</button>)}<button onClick={() => act.current.accuse("none")} className="glass rounded-xl p-3 text-left text-sm text-white/60">Say nothing</button></div></div></div>)}
      {ending && kase && (<div className="absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-black/92 p-5"><div className="pop max-w-md text-center"><div className="text-[11px] uppercase tracking-[.4em] text-gold/80">Ending</div><h2 className="font-display mt-2 text-4xl gold-text">{ENDING_TEXT[ending.kind].title}</h2><p className="mt-3 text-white/85">{ENDING_TEXT[ending.kind].body(kase, ending.name)}</p><div className="mt-3 text-xs text-white/50">The mastermind was {kase.culprit === "meera" ? "Meera Kapoor" : kase.culprit === "kabir" ? "Kabir Malhotra" : "Harish Sethi"}. Replay for a different culprit and different clue locations.</div><div className="mt-5 flex justify-center gap-3"><button onClick={() => location.reload()} className="btn-primary rounded-xl px-6 py-3">▶ New case</button><a href="/" className="glass rounded-xl px-6 py-3">Menu</a></div></div></div>)}
    </div>
  );
}
