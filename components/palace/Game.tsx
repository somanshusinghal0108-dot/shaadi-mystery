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
import { buildWorld, BOUNDS } from "./world";
import { Dialogue, CrimeBoard, Ending, clueById, type Link, type Notes, type Talk, type Mood } from "./ui";
import { CLUES, NPCS, TOTAL_CLUES, ZONES } from "@/lib/palacePublic";
import { FACES } from "@/lib/faces";
import { speak, stopSpeaking } from "@/lib/voice";

type Phase = "title" | "cine" | "play" | "end";
const CHASE_PATH: [number, number][] = [[26, -28.5], [13, -24], [13, -15], [0, -13.5], [0, -6], [10, -3], [32, 2], [32, 36], [14, 36], [-14, 36], [-34, 36], [-34, -6], [-38, -8], [-38, -38], [-30, -38.2]];
const CINE_LEN = 21;
const CAM_PTS = [[0, 3.2, 46], [0, 3.0, 30], [0, 3.4, 14], [0, 4.0, -2], [0, 3.6, -14], [0, 3.0, -26], [0, 3.6, -36], [2, 4.6, -39]].map((p) => new THREE.Vector3(...(p as [number, number, number])));
const LOOK_PTS = [[0, 3, 30], [0, 3.5, 12], [0, 4, -5], [0, 4, -20], [0, 3.5, -30], [0, 3, -40], [0, 3, -46], [0, 2.5, -48]].map((p) => new THREE.Vector3(...(p as [number, number, number])));
const DETECTIVE = { g: "m", skin: "#c58c5c", hair: "#111", style: "short", beard: "none", outfit: "#1c1f2b", outfit2: "#d4af37" } as const;

const fmtT = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
async function post<T = any>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export default function Game() {
  const mount = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const joyRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const act = useRef<any>({});

  const [phase, setPhaseS] = useState<Phase>("title");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [zone, setZone] = useState("");
  const [stamina, setStamina] = useState(1);
  const [inv, setInv] = useState<string[]>([]);
  const [toasts, setToasts] = useState<{ id: number; text: string; kind: string }[]>([]);
  const [sub, setSub] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [talk, setTalk] = useState<Talk | null>(null);
  const [susp, setSusp] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Notes>({});
  const [links, setLinks] = useState<Link[]>([]);
  const [board, setBoard] = useState(false);
  const [chase, setChase] = useState<{ gap: number } | null>(null);
  const [sense, setSense] = useState(false);
  const [ending, setEnding] = useState<{ kind: "good" | "secret" | "wrong"; name: string; time: string } | null>(null);
  const [objective, setObjective] = useState("");
  const [coarse, setCoarse] = useState(false);
  const [locked, setLocked] = useState(false);
  const [hiq, setHiq] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = mount.current!, lab = labels.current!;
    const isCoarse = window.matchMedia("(pointer:coarse)").matches; setCoarse(isCoarse);
    const hi = localStorage.getItem("palq") !== "low"; setHiq(hi);
    const G = { phase: "title" as Phase, inv: new Set<string>(), vip: false, chase: "idle" as "idle" | "run" | "end" | "caught", talkId: null as string | null, board: false, sense: false, t0: 0, susp: {} as Record<string, number>, hist: {} as Record<string, { q: string; intent: string }[]>, cineT: 0, cineStep: 0, stamina: 1, tired: false, mobileRun: false, links: [] as Link[] };
    let toastId = 1;
    const toast = (text: string, kind = "info") => { const id = toastId++; setToasts((t) => [...t.slice(-3), { id, text, kind }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200); };
    let subT = 0; const subtitle = (t: string | null, ms = 6000) => { setSub(t); clearTimeout(subT); if (t && ms) subT = window.setTimeout(() => setSub(null), ms); };
    const setPhase = (p: Phase) => { G.phase = p; setPhaseS(p); };

    const pr = Math.min(window.devicePixelRatio, hi ? 1.5 : 1.2);
    const renderer = new THREE.WebGLRenderer({ antialias: !hi, powerPreference: "high-performance" });
    renderer.setPixelRatio(pr); renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement); const cv = renderer.domElement; cv.style.touchAction = "none";
    const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b1028, 0.0085);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22;
    const camera = new THREE.PerspectiveCamera(62, el.clientWidth / el.clientHeight, 0.1, 500);
    const world = buildWorld(scene, hi);
    const colliders = world.colliders;

    /* post */
    let composer: EffectComposer | null = null; let grade: ShaderPass | null = null;
    if (hi) {
      const rt = new THREE.WebGLRenderTarget(el.clientWidth * pr, el.clientHeight * pr, { type: THREE.HalfFloatType, samples: 4 });
      composer = new EffectComposer(renderer, rt); composer.setPixelRatio(pr); composer.setSize(el.clientWidth, el.clientHeight);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(el.clientWidth / 2, el.clientHeight / 2), 0.38, 0.6, 0.9));
      grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float time;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=smoothstep(.95,.25,length(d*vec2(1.,1.1)));c.rgb*=mix(.55,1.,v);c.rgb=mix(c.rgb,c.rgb*vec3(.96,1.0,1.08),.5);float g=fract(sin(dot(vUv*vec2(1234.,4321.)+time,vec2(12.9898,78.233)))*43758.5453);c.rgb+=(g-.5)*.028;gl_FragColor=c;}" });
      composer.addPass(grade); composer.addPass(new OutputPass());
    }

    /* characters */
    type N = { id: string; g: THREE.Group; rig: Rig; x: number; z: number; yaw: number; ri: number; wait: number; speed: number; ph: number; moving: boolean; label: HTMLDivElement; bar: HTMLDivElement; sx: number; sz: number; stuck: number; stuckT: number; fixed: boolean; cp: number; stumble: number; endT: number };
    const npcs: N[] = [];
    const loader = new THREE.TextureLoader();
    for (const d of NPCS) {
      const f = FACES[d.id]; let tex: THREE.Texture | undefined;
      if (f?.front) { tex = loader.load(f.src); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; }
      const g = person(d.look, { scale: 1, face: tex }); g.position.set(d.home[0], 0, d.home[1]); g.traverse((o) => ((o as THREE.Mesh).castShadow = true)); scene.add(g);
      const label = document.createElement("div"); label.style.cssText = "position:absolute;left:0;top:0;will-change:transform;text-align:center;visibility:hidden";
      label.innerHTML = `<div style="font:700 11px Poppins,system-ui;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap">${d.emoji} ${d.name}</div><div style="margin:3px auto 0;width:44px;height:4px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden"><div data-bar style="height:100%;width:0%;background:#22c55e"></div></div>`;
      lab.appendChild(label);
      npcs.push({ id: d.id, g, rig: g.userData.rig, x: d.home[0], z: d.home[1], yaw: Math.random() * 6, ri: 0, wait: Math.random() * 3, speed: d.speed, ph: Math.random() * 6, moving: false, label, bar: label.querySelector("[data-bar]") as HTMLDivElement, sx: d.home[0], sz: d.home[1], stuck: 0, stuckT: 0, fixed: d.route.length === 1 && d.speed === 0, cp: 0, stumble: 5, endT: 0 });
    }
    const npcById = (id: string) => npcs.find((n) => n.id === id)!;
    const me = person(DETECTIVE as any, { detective: true }); me.traverse((o) => ((o as THREE.Mesh).castShadow = true)); scene.add(me);
    let px = 0, pz = -5, pyaw = Math.PI, yaw = 0, pitch = 0.32, pph = 0, vx = 0, vz = 0;
    me.position.set(px, 0, pz);

    /* clue markers */
    const markers: Record<string, { g: THREE.Group; sense: THREE.Mesh; gem: THREE.Mesh; x: number; z: number }> = {};
    for (const c of CLUES) if (c.pos) {
      const g = new THREE.Group(); const y = c.kind === "footprint" ? 0.55 : 1.35; g.position.set(c.pos[0], y, c.pos[1]);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(2.2), toneMapped: false })); g.add(gem);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(1.6), toneMapped: false })); halo.rotation.x = Math.PI / 2; g.add(halo);
      const sense = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd166, depthTest: false, transparent: true, opacity: 0.55 })); sense.renderOrder = 999; sense.visible = false; g.add(sense);
      scene.add(g); markers[c.id] = { g, sense, gem, x: c.pos[0], z: c.pos[1] };
    }

    /* helpers */
    const resolve = (o: { x: number; z: number }, r: number) => {
      for (let it = 0; it < 3; it++) for (const b of colliders) {
        const cx = Math.max(b.x0, Math.min(o.x, b.x1)), cz = Math.max(b.z0, Math.min(o.z, b.z1)); const dx = o.x - cx, dz = o.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-6) { const d = Math.sqrt(d2); o.x = cx + (dx / d) * r; o.z = cz + (dz / d) * r; }
          else { const l = o.x - b.x0, rr = b.x1 - o.x, t = o.z - b.z0, bt = b.z1 - o.z, m = Math.min(l, rr, t, bt); if (m === l) o.x = b.x0 - r; else if (m === rr) o.x = b.x1 + r; else if (m === t) o.z = b.z0 - r; else o.z = b.z1 + r; }
        }
      }
      o.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, o.x)); o.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, o.z));
    };
    const bigWalls = () => colliders.filter((b) => Math.max(b.x1 - b.x0, b.z1 - b.z0) >= 4.5 && !(b.x1 - b.x0 > 20 && b.z1 - b.z0 < 8 && b.z0 > -52 && b.z0 < -44));
    const rayT = (ox: number, oz: number, dx: number, dz: number, maxT: number) => {
      let tmin = maxT;
      for (const b of bigWalls()) {
        let t0 = 0, t1 = tmin; const slab = (o: number, d: number, lo: number, hi2: number) => { if (Math.abs(d) < 1e-6) return o >= lo && o <= hi2; let a = (lo - o) / d, c = (hi2 - o) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); return t0 <= t1; };
        if (slab(ox, dx, b.x0 - 0.15, b.x1 + 0.15) && slab(oz, dz, b.z0 - 0.15, b.z1 + 0.15) && t0 > 0) tmin = Math.min(tmin, t0);
      }
      return tmin;
    };
    const lerpAng = (a: number, b: number, t: number) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
    const zoneAt = (x: number, z: number) => ZONES.find((zn) => x >= zn.r[0] && x <= zn.r[2] && z >= zn.r[1] && z <= zn.r[3])?.name ?? "Palace Grounds";

    /* ── audio: dhol + shehnai, stopped when the necklace is announced ── */
    let ac: AudioContext | null = null, master: GainNode | null = null, beat = 0, beatT = 0; const nodes: AudioScheduledSourceNode[] = [];
    const startMusic = () => {
      try {
        ac = new (window.AudioContext || (window as any).webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.0001; master.gain.linearRampToValueAtTime(0.5, ac.currentTime + 1.5); master.connect(ac.destination);
        const filt = ac.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 1100; filt.connect(master);
        for (const [f, g] of [[261.6, 0.05], [392, 0.035], [523.2, 0.02]] as const) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; const lfo = ac.createOscillator(); lfo.frequency.value = 5.2; const lg = ac.createGain(); lg.gain.value = f * 0.012; lfo.connect(lg); lg.connect(o.frequency); const gg = ac.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(filt); o.start(); lfo.start(); nodes.push(o, lfo); }
        const pat = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1];
        beatT = window.setInterval(() => {
          if (!ac || !master) return; const t = ac.currentTime; const s = beat++ % 16;
          if (pat[s]) { const o = ac.createOscillator(); const g = ac.createGain(); o.frequency.setValueAtTime(s % 4 === 0 ? 150 : 210, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.16); g.gain.setValueAtTime(s % 4 === 0 ? 0.9 : 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.22); }
          if (s % 2 === 1) { const b = ac.createBuffer(1, 2205, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const n = ac.createBufferSource(); n.buffer = b; const g = ac.createGain(); g.gain.value = 0.18; const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500; n.connect(hp); hp.connect(g); g.connect(master); n.start(t); }
        }, 135);
      } catch {}
    };
    const stopMusic = () => { try { if (master && ac) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(master.gain.value, ac.currentTime); master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.35); } clearInterval(beatT); setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch {} }); ac?.close(); ac = null; }, 600); } catch {} };

    /* ── game actions ── */
    const objectiveText = () => {
      if (G.chase === "run" || G.chase === "end") return "CATCH THE FLEEING SUSPECT!";
      const n = G.inv.size;
      if (n === 0) return "FIND THE NECKLACE. TRUST NO ONE.";
      if (!G.vip) return G.inv.has("c_key") ? "Unlock the VIP room in the west wing." : "Search the palace and question the guests.";
      if (n >= 6) return "Open the Crime Board (TAB), connect the dots, accuse.";
      return `Gather evidence and connect the dots (${n}/${TOTAL_CLUES}).`;
    };
    let lastObj = ""; const refreshObj = () => { const o = objectiveText(); if (o !== lastObj) { lastObj = o; setObjective(o); } };
    const addClue = (id: string, via?: string) => {
      if (G.inv.has(id)) return; const c = clueById(id); G.inv.add(id); setInv([...G.inv]);
      if (markers[id]) markers[id].g.visible = false;
      toast(`${c.icon} Evidence collected: ${c.title}`, "good"); subtitle(c.desc, 7000); navigator.vibrate?.(30);
      if (id === "c_key") toast("The key fits the VIP room in the west wing.", "info");
      void via; refreshObj();
    };
    const startCine = () => {
      if (G.phase !== "title") return; setPhase("cine"); G.cineT = 0; G.cineStep = 0; startMusic(); setReady(true);
      const m = npcById("meera"); m.x = 0; m.z = -42.5; m.yaw = 0; m.g.position.set(0, 0, -42.5);
      try { if (!isCoarse) Promise.resolve(cv.requestPointerLock?.()).catch(() => {}); } catch {}
    };
    const endCine = () => {
      stopSpeaking(); stopMusic(); setPhase("play"); G.t0 = performance.now(); setSub(null); const m = npcById("meera"); m.ri = 0; m.wait = 1;
      px = 0; pz = -5; yaw = 0; pyaw = Math.PI; setBanner("FIND THE NECKLACE. TRUST NO ONE."); setTimeout(() => setBanner(null), 5200);
      setTimeout(() => subtitle("Detective Arjun Rao, undercover. Everyone here is a suspect.", 5000), 600); refreshObj();
    };
    const interactables = () => {
      let best: { d: number; label: string; run: () => void } | null = null;
      const offer = (d: number, label: string, run: () => void) => { if (!best || d < best.d) best = { d, label, run }; };
      for (const c of CLUES) { const m = markers[c.id]; if (m && !G.inv.has(c.id)) { const d = Math.hypot(px - m.x, pz - m.z); if (d < 2.3) offer(d, `${c.icon} Inspect: ${c.title}`, () => addClue(c.id)); } }
      for (const n of npcs) { if (G.chase === "run" && n.id === "sethi") continue; const d = Math.hypot(px - n.x, pz - n.z); if (d < 2.7) offer(d - 0.4, `💬 Talk to ${NPCS.find((x) => x.id === n.id)!.name}`, () => act.current.talkTo(n.id)); }
      if (!G.vip) { const d = Math.hypot(px + 24.2, pz + 46); if (d < 3.2) offer(d, G.inv.has("c_key") ? "🔓 Unlock the VIP room" : "🔒 VIP room (locked). Find the key.", () => { if (!G.inv.has("c_key")) { toast("Locked. Someone must have hidden the key.", "bad"); return; } G.vip = true; world.unlockVip(); toast("🔓 VIP room unlocked", "good"); subtitle("The lock turns. Inside, the safe stands open.", 5000); refreshObj(); }); }
      return best as { d: number; label: string; run: () => void } | null;
    };
    act.current.start = () => { try { new (window.AudioContext || (window as any).webkitAudioContext)().resume(); } catch {} startCine(); };
    act.current.skip = () => { if (G.phase === "cine") endCine(); };
    act.current.interact = () => { if (G.phase !== "play" || G.talkId || G.board) return; interactables()?.run(); };
    act.current.talkTo = (id: string) => {
      if (G.talkId) return; G.talkId = id; try { document.exitPointerLock?.(); } catch {}
      setTalk({ npcId: id, lines: [], busy: false, mood: "calm", speaking: false, history: [] }); setPrompt(null); G.hist[id] = G.hist[id] ?? [];
    };
    act.current.endTalk = () => { G.talkId = null; stopSpeaking(); setTalk(null); };
    act.current.ask = async (intent: string, text: string, presented: string[] = []) => {
      const id = G.talkId; if (!id) return; const d = NPCS.find((n) => n.id === id)!;
      setTalk((t) => t && { ...t, lines: [...t.lines, { who: "me", text }], busy: true }); stopSpeaking();
      try {
        const r = await post<{ answer: string; mood: Mood; grants: string[]; susp: number; note: any }>("/api/palace/talk", { npcId: id, intent, question: text, presented, history: G.hist[id] });
        G.hist[id].push({ q: text, intent });
        setTalk((t) => t && { ...t, lines: [...t.lines, { who: "npc", text: r.answer, mood: r.mood }], busy: false, mood: r.mood });
        speak(r.answer, { female: d.look.g === "f", mood: r.mood, onStart: () => setTalk((t) => t && { ...t, speaking: true }), onEnd: () => setTalk((t) => t && { ...t, speaking: false }) });
        if (r.susp) { G.susp[id] = Math.min(100, (G.susp[id] ?? 0) + r.susp); setSusp({ ...G.susp }); if (r.mood === "cornered") toast(`😰 ${d.name.split(" ")[0]} looks cornered`, "info"); }
        if (r.note) setNotes((n) => ({ ...n, [id]: { ...n[id], ...r.note } }));
        for (const g of r.grants) addClue(g, "talk");
      } catch { setTalk((t) => t && { ...t, lines: [...t.lines, { who: "npc", text: "…(too noisy, say that again?)" }], busy: false }); }
    };
    act.current.link = async (a: string, b: string) => {
      const r = await post<{ ok: boolean; kind?: "proof" | "herring"; text: string }>("/api/palace/link", { a, b, have: [...G.inv] });
      if (r.ok && r.kind && !G.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) { G.links.push({ a, b, kind: r.kind, text: r.text }); setLinks([...G.links]); toast("🔗 Connection confirmed", "good"); }
      return { ok: r.ok, text: r.text };
    };
    act.current.accuse = async (npcId: string) => {
      const evidence = G.links.filter((l) => l.kind === "proof" && (l.a === npcId || l.b === npcId)).map((l) => (l.a === npcId ? l.b : l.a)).filter((x) => !NPCS.some((n) => n.id === x));
      const r = await post<{ result: "good" | "secret" | "wrong" | "insufficient"; text: string }>("/api/palace/accuse", { npcId, evidence });
      if (r.result === "insufficient") return r.text;
      G.board = false; setBoard(false); setPhase("end"); try { document.exitPointerLock?.(); } catch {}
      setEnding({ kind: r.result, name: NPCS.find((n) => n.id === npcId)!.name, time: fmtT((performance.now() - G.t0) / 1000) }); return null;
    };
    act.current.toggleBoard = (v?: boolean) => { if (G.phase !== "play" || G.talkId) return; G.board = v ?? !G.board; setBoard(G.board); if (G.board) try { document.exitPointerLock?.(); } catch {} };
    act.current.sense = (v: boolean) => { G.sense = v; setSense(v); };
    act.current.run = (v: boolean) => { G.mobileRun = v; };
    act.current.quality = () => { localStorage.setItem("palq", hi ? "low" : "high"); location.reload(); };

    /* ── input ── */
    const keys: Record<string, boolean> = {};
    const typing = (e: Event) => { const t = e.target as HTMLElement; return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA"); };
    const kd = (e: KeyboardEvent) => {
      if (typing(e)) return; const k = e.key.toLowerCase(); keys[k] = true;
      if (k === "e") act.current.interact(); if (k === "tab") { e.preventDefault(); act.current.toggleBoard(); }
      if (k === "q") act.current.sense(true); if (k === "escape") { if (G.talkId) act.current.endTalk(); else if (G.board) act.current.toggleBoard(false); }
      if (k === " " && G.phase === "cine") { e.preventDefault(); act.current.skip(); }
    };
    const ku = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); keys[k] = false; if (k === "q") act.current.sense(false); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    const plc = () => setLocked(document.pointerLockElement === cv); document.addEventListener("pointerlockchange", plc);
    const mm = (e: MouseEvent) => { if (document.pointerLockElement === cv && G.phase === "play" && !G.talkId && !G.board) { yaw -= e.movementX * 0.0032; pitch = Math.max(-0.25, Math.min(1.0, pitch + e.movementY * 0.0028)); } };
    document.addEventListener("mousemove", mm);
    let drag = -1, lx = 0, ly = 0;
    const pd = (e: PointerEvent) => { if (e.pointerType === "mouse") { if (!isCoarse && G.phase === "play" && !G.talkId && !G.board && document.pointerLockElement !== cv) { try { Promise.resolve(cv.requestPointerLock?.()).catch(() => {}); } catch {} } return; } drag = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); };
    const pmv = (e: PointerEvent) => { if (e.pointerId === drag) { yaw -= (e.clientX - lx) * 0.006; pitch = Math.max(-0.25, Math.min(1.0, pitch + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; } };
    const pu = (e: PointerEvent) => { if (e.pointerId === drag) drag = -1; };
    cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pmv); cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu);
    let jx = 0, jy = 0, jid = -1;
    const jm = (e: PointerEvent) => { const joy = joyRef.current, knob = knobRef.current; if (!joy || !knob) return; const r = joy.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy), R = r.width / 2; if (m > R) { dx = (dx / m) * R; dy = (dy / m) * R; } jx = dx / R; jy = -dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
    act.current.jd = (e: PointerEvent) => { jid = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); jm(e); };
    act.current.jmv = (e: PointerEvent) => { if (e.pointerId === jid) jm(e); };
    act.current.ju = (e: PointerEvent) => { if (e.pointerId === jid) { jid = -1; jx = jy = 0; const k = knobRef.current; if (k) k.style.transform = "translate(0,0)"; } };
    if (process.env.NODE_ENV !== "production") (window as any).__pal = { tp: (x: number, z: number, y = 0) => { px = x; pz = z; yaw = y; }, G, add: addClue, start: () => act.current.start(), skip: () => act.current.skip(), npc: npcById };

    /* ── minimap base ── */
    const MW = 168, MH = 132; let mapBase: HTMLCanvasElement | null = null;
    const mx = (x: number) => ((x - BOUNDS.x0) / (BOUNDS.x1 - BOUNDS.x0)) * MW, mz = (z: number) => ((z - BOUNDS.z0) / (BOUNDS.z1 - BOUNDS.z0)) * MH;
    const buildMapBase = () => {
      const c = document.createElement("canvas"); c.width = MW; c.height = MH; const x = c.getContext("2d")!; x.fillStyle = "#0b1420"; x.fillRect(0, 0, MW, MH);
      x.fillStyle = "#17301f"; x.fillRect(mx(31), mz(-10), mx(65) - mx(31), mz(46) - mz(-10)); x.fillStyle = "#202228"; x.fillRect(mx(-65), mz(-10), mx(-31) - mx(-65), mz(46) - mz(-10)); x.fillRect(mx(-5), mz(22), mx(5) - mx(-5), mz(47) - mz(22));
      x.fillStyle = "#3a2a2a"; x.fillRect(mx(-36), mz(-52), mx(36) - mx(-36), mz(-12) - mz(-52)); x.fillStyle = "#7a5a40"; x.fillRect(mx(-24), mz(-51), mx(24) - mx(-24), mz(-13) - mz(-51));
      x.fillStyle = "#8f6a4a"; for (const b of colliders) if (Math.max(b.x1 - b.x0, b.z1 - b.z0) > 3 && b.z1 < -11) x.fillRect(mx(b.x0), mz(b.z0), Math.max(1, mx(b.x1) - mx(b.x0)), Math.max(1, mz(b.z1) - mz(b.z0)));
      x.fillStyle = "#cbb89a"; x.font = "7px sans-serif"; x.fillText("HALL", mx(-5), mz(-33)); x.fillText("VIP", mx(-34), mz(-47)); x.fillText("GARDEN", mx(41), mz(15)); x.fillText("PARKING", mx(-58), mz(15)); x.fillText("GATE", mx(-3), mz(42));
      mapBase = c;
    };
    buildMapBase();

    /* ── frame loop ── */
    let raf = 0, last = performance.now(), mapT = 0, hudT = 0; const clock = new THREE.Clock(); const v3 = new THREE.Vector3(); const camLook = new THREE.Vector3();
    const camCurve = new THREE.CatmullRomCurve3(CAM_PTS, false, "catmullrom", 0.5), lookCurve = new THREE.CatmullRomCurve3(LOOK_PTS, false, "catmullrom", 0.5);
    let lastPrompt: string | null = null, lastZone = "", lastStam = 1, lastGap = -1;
    const CINE_LINES: [number, string][] = [[0.3, "RAJASTHAN. 9:30 PM."], [3.8, "The Rathore–Shekhawat wedding. Eight hundred guests. One palace."], [8.2, "Somewhere in this hall, someone isn't here to celebrate."]];

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime; void last;
      const playing = G.phase === "play" && !G.board;

      /* cinematic */
      if (G.phase === "cine") {
        G.cineT += dt; const u = Math.min(1, G.cineT / CINE_LEN); const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
        camera.position.copy(camCurve.getPoint(e)); camLook.copy(lookCurve.getPoint(e)); camera.lookAt(camLook);
        for (let i = G.cineStep; i < CINE_LINES.length; i++) if (G.cineT >= CINE_LINES[i][0]) { subtitle(CINE_LINES[i][1], 3800); G.cineStep = i + 1; }
        if (G.cineStep === CINE_LINES.length && G.cineT > 12.3) { G.cineStep++; stopMusic(); subtitle(null); }
        if (G.cineStep === CINE_LINES.length + 1 && G.cineT > 13.6) { G.cineStep++; const line = "Ladies and gentlemen, we have a serious problem. The bride's diamond necklace has disappeared."; subtitle(`Meera Kapoor: “${line}”`, 7500); speak(line, { female: true, mood: "nervous" }); }
        if (G.cineT > CINE_LEN) endCine();
      } else if (G.phase === "title") {
        const a = time * 0.09; camera.position.set(Math.sin(a) * 38, 10 + Math.sin(time * 0.2) * 1.5, 14 + Math.cos(a) * 26); camera.lookAt(0, 6, -26);
      }

      /* player */
      if (playing && !G.talkId) {
        let ix = jx, iy = jy; if (keys["w"] || keys["arrowup"]) iy += 1; if (keys["s"] || keys["arrowdown"]) iy -= 1; if (keys["d"] || keys["arrowright"]) ix += 1; if (keys["a"] || keys["arrowleft"]) ix -= 1;
        if (keys["arrowleft"] && false) yaw += 0;
        const mag = Math.min(1, Math.hypot(ix, iy)); const moving = mag > 0.08;
        const wantRun = (keys["shift"] || G.mobileRun || mag > 0.95 && isCoarse) && moving;
        const canRun = wantRun && (G.stamina > 0.04 && !G.tired);
        if (G.stamina <= 0.02) G.tired = true; if (G.tired && G.stamina > 0.3) G.tired = false;
        G.stamina = canRun ? Math.max(0, G.stamina - dt / 6.5) : Math.min(1, G.stamina + dt * (moving ? 0.12 : 0.3));
        const sp = (canRun ? 7.0 : 3.5) * mag;
        let tvx = 0, tvz = 0;
        if (moving) { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); let mxx = fx * iy + rx * ix, mzz = fz * iy + rz * ix; const l = Math.hypot(mxx, mzz) || 1; mxx /= l; mzz /= l; tvx = mxx * sp; tvz = mzz * sp; pyaw = lerpAng(pyaw, Math.atan2(mxx, mzz), Math.min(1, dt * 12)); }
        vx += (tvx - vx) * Math.min(1, dt * 10); vz += (tvz - vz) * Math.min(1, dt * 10);
        const o = { x: px + vx * dt, z: pz + vz * dt }; resolve(o, 0.38);
        for (const n of npcs) { const dx = o.x - n.x, dz = o.z - n.z, dd = Math.hypot(dx, dz); if (dd < 0.65 && dd > 0.001) { o.x = n.x + (dx / dd) * 0.65; o.z = n.z + (dz / dd) * 0.65; } }
        px = o.x; pz = o.z; const speedNow = Math.hypot(vx, vz); pph += dt * (speedNow > 5 ? 13 : 8.5) * Math.min(1, speedNow / 3) + dt * 1.5;
        me.position.set(px, 0, pz); me.rotation.y = pyaw; animate(me.userData.rig, pph, speedNow > 0.4 ? Math.min(1.45, speedNow / 3.6) : 0, time);
      } else if (G.phase !== "title" && G.phase !== "cine") { me.position.set(px, 0, pz); me.rotation.y = pyaw; animate(me.userData.rig, time * 1.4, 0.02, time); }
      if (G.phase === "title" || G.phase === "cine") { me.visible = G.phase !== "cine" && false; } else me.visible = true;

      /* NPCs */
      const pl = new THREE.Vector2(px, pz);
      for (const n of npcs) {
        const d = NPCS.find((x) => x.id === n.id)!;
        const talking = G.talkId === n.id, cineHold = n.id === "meera" && G.phase === "cine";
        if (n.id === "sethi" && G.chase === "idle" && G.phase === "play" && !talking && G.inv.size >= 3 && Math.hypot(px - n.x, pz - n.z) < 8) { G.chase = "run"; n.cp = 0; n.wait = 0; n.stumble = 5; toast("🚨 Sethi noticed you and bolts!", "bad"); subtitle("“He's running! After him!”", 3500); refreshObj(); }
        if (n.id === "sethi" && (G.chase === "run" || G.chase === "end")) {
          const dist = Math.hypot(px - n.x, pz - n.z);
          if (dist < 2.3) { G.chase = "caught"; addClue("c_calls", "chase"); toast("🏁 Caught him! You grabbed his phone.", "good"); subtitle("Sethi drops his phone as you tackle him. Calls to 'M.K.', and a payment message.", 7000); n.moving = false; n.fixed = true; n.g.position.set(n.x, 0, n.z); setChase(null); refreshObj(); }
          else if (G.chase === "run") {
            if (n.wait > 0) { n.wait -= dt; n.moving = false; }
            else {
              n.stumble -= dt; if (n.stumble <= 0) { n.stumble = 4 + Math.random() * 4; n.wait = 0.8; }
              const [tx, tz] = CHASE_PATH[n.cp]; const dx = tx - n.x, dz = tz - n.z, dd = Math.hypot(dx, dz);
              if (dd < 0.7) { n.cp++; n.wait = 0.12; if (n.cp >= CHASE_PATH.length) { G.chase = "end"; n.endT = 14; setChase({ gap: dist }); toast("He's cornered in the west corridor!", "info"); } }
              else { const s = 6.1; const o = { x: n.x + (dx / dd) * s * dt, z: n.z + (dz / dd) * s * dt }; resolve(o, 0.35); n.stuck += Math.hypot(o.x - n.x, o.z - n.z); n.x = o.x; n.z = o.z; n.yaw = lerpAng(n.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10)); n.moving = true; n.ph += dt * 13; }
              if (n.moving) { n.stuckT += dt; if (n.stuckT > 0.4) { if (n.stuck < 6.1 * n.stuckT * 0.35) { n.cp = Math.min(CHASE_PATH.length - 1, n.cp + 1); n.x = CHASE_PATH[n.cp][0]; n.z = CHASE_PATH[n.cp][1]; } n.stuck = 0; n.stuckT = 0; } }
            }
            if (Math.abs(dist - lastGap) > 0.6) { lastGap = dist; setChase({ gap: dist }); }
          } else { n.endT -= dt; n.moving = false; if (n.endT <= 0) { G.chase = "run"; n.cp = 3; n.x = CHASE_PATH[3][0]; n.z = CHASE_PATH[3][1]; n.wait = 0; toast("He slipped past you and doubled back!", "bad"); } }
        } else if (talking) {
          n.moving = false; n.yaw = lerpAng(n.yaw, Math.atan2(px - n.x, pz - n.z), Math.min(1, dt * 6));
        } else if (cineHold) { n.moving = false; n.yaw = lerpAng(n.yaw, 0, Math.min(1, dt * 3)); }
        else if (n.fixed) { n.moving = false; if (pl.distanceTo(new THREE.Vector2(n.x, n.z)) < 4) n.yaw = lerpAng(n.yaw, Math.atan2(px - n.x, pz - n.z), Math.min(1, dt * 4)); }
        else if (G.phase === "play" && Math.hypot(px - n.x, pz - n.z) < 2.2 && G.talkId == null && false) { n.moving = false; }
        else if (n.wait > 0) { n.wait -= dt; n.moving = false; if (Math.hypot(px - n.x, pz - n.z) < 3.2) n.yaw = lerpAng(n.yaw, Math.atan2(px - n.x, pz - n.z), Math.min(1, dt * 3)); }
        else {
          const [tx, tz, w] = d.route[n.ri]; const dx = tx - n.x, dz = tz - n.z, dd = Math.hypot(dx, dz);
          if (dd < 0.5) { n.wait = w; n.ri = (n.ri + 1) % d.route.length; n.moving = false; }
          else { const o = { x: n.x + (dx / dd) * n.speed * dt, z: n.z + (dz / dd) * n.speed * dt }; resolve(o, 0.35); n.stuck += Math.hypot(o.x - n.x, o.z - n.z); n.x = o.x; n.z = o.z; n.yaw = lerpAng(n.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6)); n.moving = true; n.ph += dt * 7 * n.speed; n.stuckT += dt; if (n.stuckT > 1.5) { if (n.stuck < n.speed * n.stuckT * 0.3) { n.ri = (n.ri + 1) % d.route.length; n.wait = 0.2; } n.stuck = 0; n.stuckT = 0; } }
        }
        n.g.position.set(n.x, 0, n.z); n.g.rotation.y = n.yaw;
        const ch = n.id === "sethi" && G.chase === "run";
        animate(n.rig, n.moving ? n.ph : time * 1.2 + n.ph, n.moving ? (ch ? 1.5 : 0.85) : 0.03, time);
        if (!n.moving && n.fixed === false) n.rig.head.rotation.y = Math.sin(time * 0.8 + n.ph) * 0.25;
        if (n.id === "zed") { n.rig.arms[0].sh.rotation.x = -0.9 + Math.sin(time * 4) * 0.2; n.rig.arms[1].sh.rotation.x = -0.9 + Math.sin(time * 4 + 1) * 0.2; }
      }

      /* interaction prompt, zone, stamina */
      if (playing && !G.talkId) { const it = interactables(); const p = it ? it.label : null; if (p !== lastPrompt) { lastPrompt = p; setPrompt(p); } }
      else if (lastPrompt !== null) { lastPrompt = null; setPrompt(null); }
      const zn = zoneAt(px, pz); if (zn !== lastZone) { lastZone = zn; setZone(zn); }
      if (Math.abs(G.stamina - lastStam) > 0.02) { lastStam = G.stamina; setStamina(G.stamina); }

      /* camera (play) */
      if (G.phase === "play" || G.phase === "end") {
        if (G.talkId) {
          const n = npcById(G.talkId); const dx = n.x - px, dz = n.z - pz, dl = Math.hypot(dx, dz) || 1; const ux = dx / dl, uz = dz / dl; const rx = uz, rz = -ux;
          v3.set(px - ux * 0.7 + rx * 1.45, 1.62, pz - uz * 0.7 + rz * 1.45); camera.position.lerp(v3, Math.min(1, dt * 4));
          camLook.set(n.x + rx * 0.15, 1.5, n.z + rz * 0.15); camera.lookAt(camLook);
          me.visible = true; yaw = Math.atan2(-(n.x - px), -(n.z - pz)) + Math.PI; pyaw = lerpAng(pyaw, Math.atan2(ux, uz), Math.min(1, dt * 6));
        } else {
          const D = camera.aspect < 1 ? 5.2 : 4.4, cp = Math.cos(pitch), sp2 = Math.sin(pitch);
          const tx = px + Math.cos(yaw) * 0.55, tz = pz - Math.sin(yaw) * 0.55; const ty = 1.55;
          const dx = Math.sin(yaw) * cp, dz = Math.cos(yaw) * cp; const t = Math.min(D, rayT(tx, tz, dx, dz, D + 0.3) - 0.35);
          const Dd = Math.max(1.2, t); v3.set(tx + dx * Dd, Math.max(0.6, ty + sp2 * Dd), tz + dz * Dd);
          camera.position.lerp(v3, Math.min(1, dt * 14)); camLook.set(tx - dx * 0.3, ty + 0.25, tz - dz * 0.3); camera.lookAt(camLook);
        }
        const run = Math.hypot(vx, vz) > 5 ? 1 : 0; const baseFov = camera.aspect < 1 ? 70 : 60; camera.fov += (baseFov + run * 7 - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix();
      }

      /* markers */
      for (const id in markers) { const m = markers[id]; if (!m.g.visible) continue; const d = Math.hypot(px - m.x, pz - m.z); m.g.children[0].rotation.y = time * 2; m.g.position.y = (CLUES.find((c) => c.id === id)!.kind === "footprint" ? 0.55 : 1.35) + Math.sin(time * 2 + m.x) * 0.06; m.gem.visible = d < 11 || G.sense; m.g.children[1].visible = d < 11 || G.sense; m.sense.visible = G.sense; m.sense.scale.setScalar(1 + Math.sin(time * 5) * 0.2); }

      world.update(time, dt, px, pz);
      if (grade) grade.uniforms.time.value = time;
      if (composer) composer.render(dt); else renderer.render(scene, camera);

      /* labels */
      const W = el.clientWidth, H = el.clientHeight;
      for (const n of npcs) {
        const show = G.phase === "play" && !G.board; const dd = Math.hypot(n.x - px, n.z - pz);
        if (!show || dd > 22 || G.talkId === n.id) { n.label.style.visibility = "hidden"; continue; }
        v3.set(n.x, 2.15, n.z).project(camera); if (v3.z > 1) { n.label.style.visibility = "hidden"; continue; }
        n.label.style.visibility = "visible"; n.label.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W}px,${(-v3.y * 0.5 + 0.5) * H}px) translate(-50%,-100%)`; n.label.style.opacity = String(Math.max(0.35, 1 - dd / 24));
        const s = G.susp[n.id] ?? 0; n.bar.style.width = `${s}%`; n.bar.style.background = s > 60 ? "#ef4444" : s > 30 ? "#f59e0b" : "#22c55e";
      }
      /* minimap */
      mapT += dt;
      const mapC = mapRef.current;
      if (mapC && mapBase && mapT > 0.07 && G.phase === "play") {
        mapT = 0; const x = mapC.getContext("2d")!; x.clearRect(0, 0, MW, MH); x.drawImage(mapBase, 0, 0);
        for (const id in markers) { const m = markers[id]; if (m.g.visible && (G.sense || Math.hypot(px - m.x, pz - m.z) < 16)) { x.fillStyle = "#ffd166"; x.beginPath(); x.arc(mx(m.x), mz(m.z), 2.2 + Math.sin(time * 5) * 0.7, 0, 7); x.fill(); } }
        for (const n of npcs) { x.fillStyle = n.id === "sethi" && G.chase === "run" ? "#ff3b3b" : "#ffffff"; x.beginPath(); x.arc(mx(n.x), mz(n.z), n.id === "sethi" && G.chase === "run" ? 3 : 1.7, 0, 7); x.fill(); }
        x.save(); x.translate(mx(px), mz(pz)); x.rotate(-pyaw + Math.PI); x.fillStyle = "#3be3ff"; x.beginPath(); x.moveTo(0, -5); x.lineTo(3.5, 4); x.lineTo(-3.5, 4); x.closePath(); x.fill(); x.restore();
      }
      if (G.phase === "play" && Math.floor(time) !== Math.floor(time - dt)) refreshObj();
    };
    const onResize = () => { renderer.setSize(el.clientWidth, el.clientHeight); composer?.setSize(el.clientWidth, el.clientHeight); camera.aspect = el.clientWidth / el.clientHeight; camera.updateProjectionMatrix(); };
    window.addEventListener("resize", onResize); onResize(); frame(); setReady(true);
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); document.removeEventListener("pointerlockchange", plc); document.removeEventListener("mousemove", mm);
      stopMusic(); stopSpeaking(); lab.innerHTML = ""; composer?.dispose(); pm.dispose(); renderer.dispose(); el.removeChild(cv);
    };
  }, []);

  const have = inv;
  const paused = !!talk || board;
  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-black text-white">
      <div ref={mount} className="absolute inset-0" />
      <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {phase === "title" && (
        <div className="absolute inset-0 z-30 grid place-items-center p-5" style={{ background: "radial-gradient(ellipse at center,rgba(8,4,20,.25),rgba(8,4,20,.85))" }}>
          <div className="mx-auto max-w-xl text-center">
            <div className="text-[11px] uppercase tracking-[.4em] text-gold/80">An open-world detective game</div>
            <h1 className="font-display mt-2 text-6xl gold-text sm:text-7xl">Shaadi<br />Mystery</h1>
            <p className="mt-3 text-lg italic text-white/80">“Everyone's celebrating. Someone's stealing.”</p>
            <button disabled={!ready} onClick={() => act.current.start()} className="btn-primary mt-7 w-full max-w-xs rounded-2xl py-4 text-lg disabled:opacity-50">▶ Enter the palace</button>
            <div className="glass mx-auto mt-6 grid max-w-md grid-cols-2 gap-x-6 gap-y-1 rounded-2xl p-4 text-left text-xs text-white/75">
              <span><b className="text-gold">WASD</b> move</span><span><b className="text-gold">Mouse</b> look</span><span><b className="text-gold">Shift</b> run</span><span><b className="text-gold">E</b> interact</span><span><b className="text-gold">Q</b> detective sense</span><span><b className="text-gold">Tab</b> crime board</span>
            </div>
            <div className="mt-4 flex justify-center gap-3 text-xs"><button onClick={() => act.current.quality()} className="glass rounded-full px-4 py-2">Graphics: {hiq ? "HD" : "Lite"} (tap to switch)</button><a href="/" className="glass rounded-full px-4 py-2">Classic mode</a></div>
          </div>
        </div>
      )}

      {phase === "cine" && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[11%] bg-black" /><div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[16%] bg-black" />
          {sub && <div className="fadein pointer-events-none absolute inset-x-0 bottom-[3%] z-40 mx-auto max-w-2xl px-6 text-center text-lg font-medium leading-snug text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.9)] sm:text-xl">{sub}</div>}
          <button onClick={() => act.current.skip()} className="glass-strong absolute right-4 top-[13%] z-40 rounded-full px-4 py-2 text-xs">Skip ⏭ (Space)</button>
        </>
      )}

      {phase === "play" && (
        <>
          {/* vignette frame */}
          <div className="pointer-events-none absolute left-3 top-3 z-20 w-[min(52vw,300px)]">
            <div className="glass-strong rounded-2xl px-3 py-2.5">
              <div className="text-[9px] uppercase tracking-[.25em] text-gold/80">Mission · The Missing Necklace</div>
              <div className="mt-1 text-[13px] font-semibold leading-tight">{objective}</div>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-white/60"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-gold to-marigold transition-all" style={{ width: `${(have.length / TOTAL_CLUES) * 100}%` }} /></div>{have.length}/{TOTAL_CLUES}</div>
            </div>
            <div className="mt-2 flex items-center gap-2"><div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full" style={{ width: `${stamina * 100}%`, background: stamina < 0.25 ? "#ef4444" : "#3be3ff" }} /></div><span className="text-[9px] uppercase tracking-widest text-white/50">stamina</span></div>
          </div>
          <div className="absolute right-3 top-3 z-20 flex flex-col items-end gap-2">
            <div className="glass-strong overflow-hidden rounded-2xl p-1"><canvas ref={mapRef} width={168} height={132} className="block rounded-xl" style={{ width: coarse ? 112 : 168, height: coarse ? 88 : 132 }} /><div className="px-1 pb-0.5 pt-1 text-center text-[10px] uppercase tracking-widest text-gold/80">{zone}</div></div>
            <div className="flex gap-2"><button onClick={() => act.current.toggleBoard()} className="glass-strong rounded-full px-3 py-2 text-xs">📋 Board{coarse ? "" : " (Tab)"}</button><button onPointerDown={() => act.current.sense(true)} onPointerUp={() => act.current.sense(false)} onPointerLeave={() => sense && act.current.sense(false)} className={`rounded-full px-3 py-2 text-xs ${sense ? "bg-gold text-black" : "glass-strong"}`}>👁 Sense{coarse ? "" : " (Q)"}</button></div>
          </div>
          {chase && <div className="pointer-events-none absolute inset-x-0 top-24 z-20 mx-auto w-fit rounded-full bg-rose-600/85 px-5 py-2 text-sm font-bold tracking-wider">🏃 CHASE · gap {Math.round(chase.gap)} m</div>}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex flex-col items-center gap-2">{toasts.map((t) => <div key={t.id} className="pop rounded-full px-4 py-2 text-xs font-semibold shadow-lg" style={{ background: t.kind === "good" ? "rgba(5,150,105,.92)" : t.kind === "bad" ? "rgba(190,18,60,.92)" : "rgba(30,20,50,.92)" }}>{t.text}</div>)}</div>
          {banner && <div className="fadein pointer-events-none absolute inset-x-0 top-[28%] z-30 text-center"><div className="text-[11px] uppercase tracking-[.5em] text-gold/80">New objective</div><div className="font-display mt-1 text-3xl gold-text drop-shadow-lg sm:text-5xl">{banner}</div></div>}
          {sub && !paused && <div className="fadein pointer-events-none absolute inset-x-0 bottom-[19%] z-20 mx-auto max-w-xl px-6 text-center text-[15px] font-medium leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.95)]">{sub}</div>}
          {prompt && !paused && <button onClick={() => act.current.interact()} className="pop absolute inset-x-0 bottom-[28%] z-20 mx-auto w-fit rounded-2xl border border-gold/60 bg-black/70 px-5 py-3 text-sm font-semibold backdrop-blur"><span className="mr-2 rounded bg-gold px-2 py-0.5 text-xs font-black text-black">E</span>{prompt}</button>}
          {!coarse && !locked && !paused && <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 text-center text-[11px] text-white/50">Click the game to capture the mouse · Esc releases it</div>}
          {coarse && !paused && (
            <>
              <div ref={joyRef} onPointerDown={(e) => act.current.jd(e.nativeEvent)} onPointerMove={(e) => act.current.jmv(e.nativeEvent)} onPointerUp={(e) => act.current.ju(e.nativeEvent)} onPointerCancel={(e) => act.current.ju(e.nativeEvent)} className="absolute bottom-5 left-5 z-20 h-32 w-32 rounded-full border border-white/25 bg-white/10 backdrop-blur" style={{ touchAction: "none" }}><div ref={knobRef} className="absolute left-1/2 top-1/2 -ml-7 -mt-7 h-14 w-14 rounded-full bg-gradient-to-br from-gold to-marigold shadow-lg" /></div>
              <div className="absolute bottom-6 right-5 z-20 flex flex-col items-end gap-3">
                <button onClick={() => act.current.interact()} className="grid h-16 w-16 place-items-center rounded-full bg-gold text-xl font-black text-black shadow-lg active:scale-95">E</button>
                <button onPointerDown={() => act.current.run(true)} onPointerUp={() => act.current.run(false)} onPointerCancel={() => act.current.run(false)} className="glass-strong grid h-14 w-14 place-items-center rounded-full text-xs font-bold active:scale-95">RUN</button>
              </div>
            </>
          )}
        </>
      )}

      {talk && <Dialogue talk={talk} susp={susp[talk.npcId] ?? 0} have={have} onAsk={(i, t, p) => act.current.ask(i, t, p)} onClose={() => act.current.endTalk()} />}
      {board && <CrimeBoard have={have} susp={susp} notes={notes} links={links} onLink={(a, b) => act.current.link(a, b)} onAccuse={(id) => act.current.accuse(id)} onClose={() => act.current.toggleBoard(false)} />}
      {ending && <Ending kind={ending.kind} name={ending.name} stats={{ clues: have.length, total: TOTAL_CLUES, time: ending.time }} onAgain={() => location.reload()} />}
    </div>
  );
}
