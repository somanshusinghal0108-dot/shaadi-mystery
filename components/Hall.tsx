"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import type { Look } from "@/lib/cases";
import { FACES } from "@/lib/faces";

type S = { id: string; name: string; role: string; emoji: string; look: Look };
type Props = {
  caseId: number; title: string; suspects: S[]; asked: Record<string, number>; left: number; clueCount: number;
  onTalk: (id: string) => void; onAccuse: () => void; onClose: () => void;
};

const THEME: Record<number, { warm: number; accent: number; drape: number; flower: number[] }> = {
  1: { warm: 0xffc27a, accent: 0x2f8f5b, drape: 0x6b0f2a, flower: [0xff8c00, 0xffb703, 0xff6b00] },
  2: { warm: 0xe0b0ff, accent: 0xb5179e, drape: 0x3a0f5c, flower: [0xff4d8d, 0xf72585, 0xffd6e7] },
  3: { warm: 0xffb26b, accent: 0xe85d04, drape: 0x7a1f0a, flower: [0xffa200, 0xffcc00, 0xff5400] },
};
const HOMES: Record<number, Record<string, [number, number]>> = {
  1: { chachaji: [15, -8], pinky: [-14, -7], gopal: [15, 9] },
  2: { kamla: [8, -7], bunty: [-11, -8], rocky: [-5, -1], vicky: [-15, 9] },
  3: { pandit: [0, 10], fufaji: [11, 8], kapoor: [-15, 9], raju: [-4, 3], kunal: [-10, 7] },
};
const PLACES: Record<number, { t: string; x: number; z: number }[]> = {
  1: [{ t: "🌿 Mehendi corner", x: -14, z: -10 }, { t: "🪜 Back staircase", x: 17, z: -10 }, { t: "🍛 Kitchen tent", x: 17, z: 11 }, { t: "💍 Mandap", x: 0, z: -12 }],
  2: [{ t: "🎤 Sangeet stage", x: 0, z: -12 }, { t: "🎁 Gift table", x: 9, z: -9 }, { t: "🎧 DJ console", x: -12, z: -10 }, { t: "🚪 Lobby", x: -17, z: 11 }],
  3: [{ t: "🚪 Wedding gate", x: 0, z: 12 }, { t: "🐎 Horse", x: -8, z: 9 }, { t: "🥁 Dhol circle", x: -4, z: 2 }, { t: "💍 Mandap", x: 0, z: -12 }],
};
const STORY: Record<number, string[]> = {
  1: ["Dholak beats echo through the haveli. Mehendi night is in full swing.", "Somewhere upstairs, an almirah stands open and Dadi's Rani Haar is gone.", "Someone here swears they never left the mehendi chair…", "Look for who is not where they claim to be."],
  2: ["The sangeet floor is packed. The DJ is dropping 'Tamma Tamma'.", "Nanaji's red envelope has vanished from a locked box. It wasn't forced.", "Ask who held the groom's jacket tonight.", "One guest keeps glancing at the lobby door…"],
  3: ["The baraat has reached the gate. The dhol is deafening.", "The ring box is empty, and the dhol started fifteen minutes early.", "Two stories don't add up. Two people are covering for each other.", "Who was near the horse when everyone looked away?"],
};

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const srgb = (t: THREE.Texture) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
export const canvas = (w: number, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };

/* ───────────── procedural textures ───────────── */
export function marbleTexture() {
  const [c, x] = canvas(1024);
  x.fillStyle = "#efe7d8"; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${150 + rnd(0, 80)},${130 + rnd(0, 70)},${100 + rnd(0, 60)},${rnd(0.02, 0.07)})`; x.fillRect(rnd(0, 1024), rnd(0, 1024), rnd(1, 7), rnd(1, 7)); }
  for (let k = 0; k < 16; k++) {
    let px = rnd(0, 1024), py = rnd(0, 1024), a = rnd(0, 6.28);
    x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 70; s++) { a += rnd(-0.5, 0.5); px += Math.cos(a) * rnd(8, 26); py += Math.sin(a) * rnd(8, 26); x.lineTo(px, py); }
    x.strokeStyle = `rgba(${95 + rnd(0, 40)},${80 + rnd(0, 30)},${65 + rnd(0, 30)},${rnd(0.08, 0.3)})`; x.lineWidth = rnd(0.6, 3.2); x.stroke();
  }
  x.strokeStyle = "rgba(120,98,60,.75)"; x.lineWidth = 5; x.strokeRect(0, 0, 1024, 1024);
  x.strokeStyle = "rgba(212,165,70,.4)"; x.lineWidth = 2; x.strokeRect(14, 14, 996, 996);
  return srgb(new THREE.CanvasTexture(c));
}
export function damaskTexture(base: string, gold: string) {
  const [c, x] = canvas(512); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = gold; x.fillStyle = gold; x.globalAlpha = 0.7; x.lineWidth = 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    x.save(); x.translate(128 + i * 256, 128 + j * 256);
    for (let k = 0; k < 8; k++) { x.rotate(Math.PI / 4); x.beginPath(); x.ellipse(0, -52, 16, 46, 0, 0, 7); x.stroke(); }
    x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.restore();
  }
  x.globalAlpha = 0.18; for (let i = 0; i <= 512; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); }
  return srgb(new THREE.CanvasTexture(c));
}
export function jaaliTexture() {
  const [c, x] = canvas(256); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#ffd9a0"); g.addColorStop(1, "#ff9d4d"); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "rgba(60,20,10,.75)"; x.lineWidth = 6;
  for (let i = -256; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); x.beginPath(); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke(); }
  return srgb(new THREE.CanvasTexture(c));
}
const clothCache = new Map<string, THREE.MeshPhysicalMaterial>();
function clothMat(color: string, trim: string, zari: boolean) {
  const key = color + trim + zari; if (clothCache.has(key)) return clothCache.get(key)!;
  const [c, x] = canvas(256); x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) { x.fillStyle = "rgba(0,0,0,.09)"; x.fillRect(i, 0, 1, 256); x.fillStyle = "rgba(255,255,255,.05)"; x.fillRect(0, i, 256, 1); }
  if (zari) { x.fillStyle = trim; x.globalAlpha = 0.85; for (let i = 0; i < 256; i += 32) for (let j = 0; j < 256; j += 32) { x.beginPath(); x.arc(i + 16, j + 16, 2.6, 0, 7); x.fill(); if ((i + j) % 64 === 0) { x.fillRect(i + 8, j + 14, 16, 2); x.fillRect(i + 15, j + 8, 2, 16); } } x.globalAlpha = 1; }
  const map = srgb(new THREE.CanvasTexture(c)); map.repeat.set(2, 2);
  const m = new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.62, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(trim), side: THREE.DoubleSide });
  clothCache.set(key, m); return m;
}

/* ───────────── people ───────────── */
export type Rig = { legs: { hip: THREE.Group; knee: THREE.Group }[]; arms: { sh: THREE.Group; el: THREE.Group }[]; head: THREE.Group; fem: boolean; skirt?: THREE.Object3D };
export function person(look: Look, opts: { scale?: number; detective?: boolean; lod?: boolean; face?: THREE.Texture } = {}) {
  const root = new THREE.Group();
  const fem = look.g === "f";
  const skinC = new THREE.Color(look.skin);
  const skin = new THREE.MeshPhysicalMaterial({ color: skinC, roughness: 0.52, sheen: 0.4, sheenColor: skinC.clone().offsetHSL(0, 0.2, 0.1), emissive: skinC.clone().multiplyScalar(0.1) });
  const body = clothMat(opts.detective ? "#5a3d24" : look.outfit, look.outfit2, !opts.detective);
  const trimM = new THREE.MeshStandardMaterial({ color: look.outfit2, roughness: 0.3, metalness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: fem ? "#222" : look.g === "m" && !opts.detective ? "#efe6d2" : "#23232b", roughness: 0.7 });
  const shoe = new THREE.MeshStandardMaterial({ color: "#150d0a", roughness: 0.25, metalness: 0.2 });
  const hairM = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.45, metalness: 0.1 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const rig: Rig = { legs: [], arms: [], head: new THREE.Group(), fem };

  if (fem) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.17 + (0.64 - 0.17) * Math.pow(t, 0.75), 1.02 - t * 0.98)); }
    const g = new THREE.LatheGeometry(pts, 40); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = (1.02 - p.getY(i)) / 0.98, a = Math.atan2(z, x), f = 1 + 0.045 * t * Math.sin(a * 22); p.setX(i, x * f); p.setZ(i, z * f); }
    g.computeVertexNormals(); const sk = add(g, body, root); rig.skirt = sk;
    const hem = add(new THREE.TorusGeometry(0.635, 0.018, 6, 40), trimM, root, 0, 0.04, 0); hem.rotation.x = Math.PI / 2;
    const band = add(new THREE.TorusGeometry(0.4, 0.014, 6, 36), trimM, root, 0, 0.55, 0); band.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.135, 0.15, 0.16, 18), skin, root, 0, 1.12, 0);
    const bl = add(new THREE.CapsuleGeometry(0.15, 0.2, 6, 16), clothMat(look.outfit2, look.outfit, true), root, 0, 1.36, 0); bl.scale.set(1.12, 1, 0.74);
  } else {
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * 0.095, 0.94, 0);
      add(new THREE.CylinderGeometry(0.085, 0.062, 0.47, 12), dark, hip, 0, -0.235, 0);
      const knee = new THREE.Group(); knee.position.y = -0.47; hip.add(knee);
      add(new THREE.CylinderGeometry(0.06, 0.045, 0.44, 12), dark, knee, 0, -0.22, 0);
      const f = add(new THREE.BoxGeometry(0.09, 0.07, 0.25), shoe, knee, 0, -0.46, 0.05); f.geometry.translate(0, 0, 0.02);
      root.add(hip); rig.legs.push({ hip, knee });
    }
    const torso = add(new THREE.CapsuleGeometry(0.17, 0.4, 6, 16), body, root, 0, 1.3, 0); torso.scale.set(1.3, 1, 0.78);
    const sk = add(new THREE.CylinderGeometry(0.205, opts.detective ? 0.3 : 0.26, opts.detective ? 0.8 : 0.62, 24, 1, true), body, root, 0, opts.detective ? 0.72 : 0.78, 0); rig.skirt = sk;
    add(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 14), opts.detective ? body : trimM, root, 0, 1.58, 0);
    if (!opts.detective) for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.014, 6, 6), trimM, root, 0, 1.46 - i * 0.1, 0.135);
    if (opts.detective) { const lap = add(new THREE.BoxGeometry(0.1, 0.45, 0.02), trimM, root, 0, 1.3, 0.14); lap.visible = false; }
  }
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * (fem ? 0.21 : 0.26), 1.47, 0);
    const sleeve = fem ? clothMat(look.outfit2, look.outfit, true) : body;
    add(new THREE.CapsuleGeometry(0.047, 0.22, 4, 10), sleeve, sh, 0, -0.17, 0);
    const el = new THREE.Group(); el.position.y = -0.31; sh.add(el);
    add(new THREE.CapsuleGeometry(0.04, 0.2, 4, 10), fem ? skin : body, el, 0, -0.15, 0);
    add(new THREE.SphereGeometry(0.045, 10, 10), skin, el, 0, -0.31, 0);
    if (fem || look.jewelry) { const b = add(new THREE.TorusGeometry(0.043, 0.008, 6, 14), trimM, el, 0, -0.26, 0); b.rotation.x = Math.PI / 2; }
    root.add(sh); rig.arms.push({ sh, el });
  }
  add(new THREE.CylinderGeometry(0.042, 0.05, 0.12, 12), skin, root, 0, 1.6, 0);
  const head = rig.head; head.position.set(0, 1.7, 0); root.add(head);
  const skull = add(new THREE.SphereGeometry(0.105, 24, 18), skin, head); skull.scale.set(0.92, 1.12, 1.0);
  const jaw = add(new THREE.SphereGeometry(0.085, 16, 12), skin, head, 0, -0.06, 0.012); jaw.scale.set(0.95, 0.9, 0.95);
  add(new THREE.SphereGeometry(0.017, 8, 8), skin, head, 0, -0.01, 0.105).scale.set(1, 1.3, 1.2);
  if (opts.face) {
    const [fc, fx] = canvas(128); const gr = fx.createRadialGradient(64, 66, 18, 64, 66, 62); gr.addColorStop(0, "#fff"); gr.addColorStop(0.72, "#fff"); gr.addColorStop(1, "#000"); fx.fillStyle = gr; fx.fillRect(0, 0, 128, 128);
    const tex = opts.face; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(-0.8, 0.82); tex.offset.set(0.9, 0.1);
    const fm = new THREE.MeshStandardMaterial({ map: tex, alphaMap: new THREE.CanvasTexture(fc), transparent: true, roughness: 0.55, emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.12 });
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.121, 40, 30, Math.PI / 2 - 0.62, 1.24, 0.5, 1.62), fm);
    patch.scale.set(0.92, 1.12, 1.0); patch.position.y = -0.005; head.add(patch);
  }
  if (!opts.lod && !opts.face) {
    for (const s of [-1, 1]) {
      const ear = add(new THREE.SphereGeometry(0.026, 8, 8), skin, head, s * 0.1, -0.005, 0); ear.scale.set(0.5, 1.1, 0.8);
      add(new THREE.SphereGeometry(0.015, 10, 10), new THREE.MeshStandardMaterial({ color: "#f4efe8", roughness: 0.2 }), head, s * 0.04, 0.015, 0.093);
      add(new THREE.SphereGeometry(0.0085, 8, 8), new THREE.MeshStandardMaterial({ color: "#1a0e08", roughness: 0.1 }), head, s * 0.04, 0.015, 0.106);
      const br = add(new THREE.BoxGeometry(0.05, 0.008, 0.012), hairM, head, s * 0.042, 0.048, 0.1); br.rotation.z = s * -0.12;
      if (fem || look.jewelry) add(new THREE.SphereGeometry(0.012, 8, 8), trimM, head, s * 0.103, -0.04, 0);
    }
    add(new THREE.CapsuleGeometry(0.008, 0.03, 4, 8), new THREE.MeshStandardMaterial({ color: fem ? "#b5405a" : "#9a5a50", roughness: 0.4 }), head, 0, -0.06, 0.098).rotation.z = Math.PI / 2;
  }
  const cap = (r: number, k = 0.52) => new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * k);
  const st = look.style;
  if (st === "short" || st === "slick" || st === "bun" || st === "long") {
    const h = add(cap(0.113, opts.face ? 0.34 : 0.56), hairM, head, 0, 0.012, -0.006); h.scale.set(0.95, 1.13, 1.03); h.rotation.x = opts.face ? -0.3 : -0.12;
    if (st === "bun") add(new THREE.SphereGeometry(0.045, 12, 10), hairM, head, 0, 0.115, -0.07);
    if (st === "long") { const b = add(new THREE.CapsuleGeometry(0.095, 0.42, 6, 12), hairM, head, 0, -0.2, -0.07); b.scale.set(1, 1, 0.5); }
  }
  if (st === "turban") {
    const col = new THREE.MeshPhysicalMaterial({ color: look.turban || look.outfit2, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color("#fff3c0") });
    const d = add(new THREE.SphereGeometry(0.125, 20, 14), col, head, 0, 0.055, -0.005); d.scale.set(1, 0.78, 1.08);
    for (let i = 0; i < 3; i++) { const t = add(new THREE.TorusGeometry(0.115 - i * 0.004, 0.028, 8, 28), col, head, 0, 0.035 + i * 0.03, 0); t.rotation.x = Math.PI / 2 + (i - 1) * 0.15; t.rotation.z = i * 0.5; }
    add(new THREE.SphereGeometry(0.014, 8, 8), new THREE.MeshStandardMaterial({ color: "#f6c453", emissive: "#f6c453", emissiveIntensity: 0.6 }), head, 0, 0.085, 0.12);
  }
  if (st === "cap") { const h = add(new THREE.CylinderGeometry(0.095, 0.11, 0.075, 22), new THREE.MeshStandardMaterial({ color: look.turban || look.outfit2, roughness: 0.7 }), head, 0, 0.1, 0); h.rotation.x = -0.1; }
  if (st === "bald") for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.03, 8, 8), hairM, head, s * 0.095, 0.03, -0.02).scale.set(0.5, 1.6, 1.4);
  if (look.beard === "mustache" || look.beard === "full") add(new THREE.CapsuleGeometry(0.007, 0.05, 4, 8), hairM, head, 0, -0.045, 0.102).rotation.z = Math.PI / 2;
  if (look.beard === "full") { const b = add(new THREE.SphereGeometry(0.09, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.45), hairM, head, 0, -0.045, 0.01); b.scale.set(1.0, 1.05, 1.05); }
  if (look.glasses) for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.03, 0.004, 6, 16), new THREE.MeshStandardMaterial({ color: "#111", metalness: 0.8, roughness: 0.2 }), head, s * 0.042, 0.015, 0.108);
  if (look.bindi) add(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: "#c1121f" }), head, 0, 0.055, 0.104);
  if (fem && look.dupatta) {
    const g = new THREE.PlaneGeometry(0.36, 1.35, 4, 18); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); const t = (0.675 - y) / 1.35; p.setZ(i, -0.17 - 0.06 * Math.sin(t * 3.1) + 0.02 * Math.sin(x * 40 + t * 8)); p.setY(i, 1.5 + y * 0.9 - 0.62 + 0.02); p.setX(i, x + 0.14); }
    g.computeVertexNormals();
    const dm = clothMat(look.dupatta, look.outfit2, true); const dp = new THREE.Mesh(g, dm); dp.castShadow = true; root.add(dp);
    const sash = add(new THREE.BoxGeometry(0.56, 0.06, 0.34), dm, root, 0, 1.52, 0); sash.rotation.z = 0.08;
  }
  if (look.jewelry) { const nk = add(new THREE.TorusGeometry(0.1, 0.01, 8, 24), trimM, root, 0, 1.55, 0.04); nk.rotation.x = Math.PI / 2.2; add(new THREE.SphereGeometry(0.02, 8, 8), new THREE.MeshStandardMaterial({ color: "#d1135e", roughness: 0.2, metalness: 0.4 }), root, 0, 1.46, 0.12); }
  if (opts.detective) {
    const fm = new THREE.MeshStandardMaterial({ color: "#2c2118", roughness: 0.75 });
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 28), fm, head, 0, 0.1, 0);
    add(new THREE.CylinderGeometry(0.09, 0.105, 0.1, 24), fm, head, 0, 0.15, 0);
    add(new THREE.CylinderGeometry(0.107, 0.107, 0.02, 24), new THREE.MeshStandardMaterial({ color: "#a4161a", roughness: 0.5 }), head, 0, 0.12, 0);
  }
  root.scale.setScalar(opts.scale ?? 1);
  root.userData.rig = rig;
  return root;
}
export function animate(r: Rig, ph: number, amt: number, time: number, dance = 0) {
  const s = Math.sin(ph) * amt;
  if (!r.fem) { r.legs[0].hip.rotation.x = s * 0.75; r.legs[1].hip.rotation.x = -s * 0.75; r.legs[0].knee.rotation.x = Math.max(0, -s) * 1.0; r.legs[1].knee.rotation.x = Math.max(0, s) * 1.0; }
  else if (r.skirt) r.skirt.rotation.z = Math.sin(ph * 0.5) * 0.02 * amt;
  if (dance) {
    const w = Math.sin(time * 6 + ph);
    r.arms[0].sh.rotation.z = 2.4 + w * 0.4; r.arms[1].sh.rotation.z = -(2.4 - w * 0.4);
    r.arms.forEach((a, i) => { a.sh.rotation.x = 0; a.el.rotation.z = (i ? 1 : -1) * 0.6; a.el.rotation.x = 0; });
    r.head.rotation.z = w * 0.1;
  } else {
    r.arms[0].sh.rotation.x = -s * 0.7; r.arms[1].sh.rotation.x = s * 0.7;
    r.arms[0].sh.rotation.z = 0.07; r.arms[1].sh.rotation.z = -0.07;
    r.arms.forEach((a) => { a.el.rotation.x = -0.18 - Math.abs(s) * 0.5; a.el.rotation.z = 0; });
    r.head.rotation.z = 0;
  }
}

/* ───────────── component ───────────── */
export default function Hall({ caseId, title, suspects, asked, left, clueCount, onTalk, onAccuse, onClose }: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const joyRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<string | null>(null);
  const [cap, setCap] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [quality, setQuality] = useState<"high" | "low">(() => (typeof localStorage !== "undefined" && localStorage.getItem("hallq") === "low" ? "low" : "high"));
  const live = useRef({ onTalk, asked }); live.current = { onTalk, asked };
  const story = STORY[caseId] ?? [];
  useEffect(() => { const t = setInterval(() => setCap((c) => (c + 1) % Math.max(1, story.length)), 6500); return () => clearInterval(t); }, [story.length]);

  useEffect(() => {
    const el = mount.current!, lab = labels.current!;
    const hi = quality === "high";
    const th = THEME[caseId] ?? THEME[1];
    const W = () => el.clientWidth, H = () => el.clientHeight;
    const pr = Math.min(window.devicePixelRatio, hi ? 1.5 : 1.25);
    const renderer = new THREE.WebGLRenderer({ antialias: !hi, powerPreference: "high-performance" });
    renderer.setPixelRatio(pr); renderer.setSize(W(), H());
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.8;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "none";
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x120610); scene.fog = new THREE.FogExp2(0x1a0a12, 0.016);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
    const camera = new THREE.PerspectiveCamera(62, W() / H(), 0.1, 100);

    /* lights */
    scene.add(new THREE.HemisphereLight(0xffe6c8, 0x3a1530, 0.3));
    const key = new THREE.DirectionalLight(th.warm, 0.9); key.position.set(10, 24, 14); key.target.position.set(0, 0, 0);
    key.castShadow = true; key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 70 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04;
    scene.add(key, key.target);
    const chand: [number, number][] = [[0, -5], [-10, 4], [10, 4], [0, 9]];
    for (const [x, z] of chand) { const p = new THREE.PointLight(0xffd7a0, 55, 26, 1.8); p.position.set(x, 8, z); scene.add(p); }
    const spot = new THREE.SpotLight(th.accent, 160, 30, 0.6, 0.6, 1.5); spot.position.set(0, 9, -3); spot.target.position.set(0, 0, -12); scene.add(spot, spot.target);

    /* floor */
    const mt = marbleTexture(); mt.repeat.set(22, 15);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), new THREE.MeshPhysicalMaterial({ map: mt, color: 0xb9ad98, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8, transparent: hi, opacity: hi ? 0.8 : 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true; scene.add(floor);
    let reflector: Reflector | null = null;
    if (hi) { reflector = new Reflector(new THREE.PlaneGeometry(44, 30), { color: 0x6f655c, textureWidth: Math.floor(W() * pr * 0.5), textureHeight: Math.floor(H() * pr * 0.5), clipBias: 0.003 }); reflector.rotation.x = -Math.PI / 2; reflector.position.y = 0.002; scene.add(reflector); }
    const carpetM = new THREE.MeshPhysicalMaterial({ color: 0x8a0f2c, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xff6b81) });
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 25), carpetM); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.03, 0.5); carpet.receiveShadow = true; scene.add(carpet);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 25), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.8, roughness: 0.35 })); e.rotation.x = -Math.PI / 2; e.position.set(s * 2.3, 0.035, 0.5); scene.add(e); }
    // dance floor (LED glass)
    const [dc, dx] = canvas(256); const cols = ["#ff2e88", "#ffb703", "#12d8fa", "#8a5cff"];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { dx.fillStyle = "#0c0710"; dx.fillRect(i * 64, j * 64, 64, 64); dx.fillStyle = cols[(i + j * 2) % 4]; dx.globalAlpha = 0.9; dx.fillRect(i * 64 + 4, j * 64 + 4, 56, 56); dx.globalAlpha = 1; }
    const dtex = srgb(new THREE.CanvasTexture(dc));
    const dance = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: dtex, emissive: 0xffffff, emissiveMap: dtex, emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.2 }));
    dance.rotation.x = -Math.PI / 2; dance.position.set(0, 0.045, 2); dance.receiveShadow = true; scene.add(dance);

    /* walls: damask panels, gold trim, arched jaali alcoves */
    const dm = damaskTexture("#4d0f26", "#e0b04a"); dm.repeat.set(10, 2);
    const wallM = new THREE.MeshPhysicalMaterial({ map: dm, bumpMap: dm, bumpScale: 1.2, roughness: 0.75, sheen: 0.5, sheenColor: new THREE.Color(0xe0b04a) });
    const mkWall = (w: number, h: number, x: number, y: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
    mkWall(44, 11, 0, 5.5, -15, 0); mkWall(44, 11, 0, 5.5, 15, Math.PI); mkWall(30, 11, -22, 5.5, 0, Math.PI / 2); mkWall(30, 11, 22, 5.5, 0, -Math.PI / 2);
    const goldM = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: 0.9, roughness: 0.28 });
    const ivoryM = new THREE.MeshPhysicalMaterial({ map: (() => { const t = marbleTexture(); t.repeat.set(1, 4); return t; })(), roughness: 0.28, clearcoat: 0.6 });
    // skirting + cornice
    for (const [w, d, x, z] of [[44, 0.3, 0, -14.85], [44, 0.3, 0, 14.85], [0.3, 30, -21.85, 0], [0.3, 30, 21.85, 0]] as const) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), ivoryM); b.position.set(x, 0.45, z); scene.add(b);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d + 0.2), goldM); c2.position.set(x, 10.6, z); scene.add(c2);
    }
    // columns
    const colG = new THREE.CylinderGeometry(0.5, 0.56, 10, 40, 1); { const p = colG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 + 0.045 * Math.cos(a * 16); p.setX(i, x * f); p.setZ(i, z * f); } colG.computeVertexNormals(); }
    const colB = new THREE.BoxGeometry(1.5, 0.5, 1.5), colC = new THREE.CylinderGeometry(0.85, 0.5, 0.7, 24);
    for (const x of [-20.6, 20.6]) for (let z = -12; z <= 12; z += 6) {
      const c1 = new THREE.Mesh(colG, ivoryM); c1.position.set(x, 5, z); c1.castShadow = true; scene.add(c1);
      const a = new THREE.Mesh(colB, goldM); a.position.set(x, 0.25, z); scene.add(a);
      const b = new THREE.Mesh(colC, goldM); b.position.set(x, 10.2, z); scene.add(b);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), goldM); r.rotation.x = Math.PI / 2; r.position.set(x, 8.6, z); scene.add(r);
    }
    // arched alcoves with glowing jaali
    const arch = (w: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.absarc(0, h, r, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; };
    const outer = arch(3.6, 4.2, 1.8), inner = arch(3.1, 4.0, 1.55); outer.holes.push(new THREE.Path(inner.getPoints(24)));
    const frameG = new THREE.ExtrudeGeometry(outer, { depth: 0.25, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    const glassG = new THREE.ShapeGeometry(inner); const jt = jaaliTexture(); jt.repeat.set(0.6, 0.6);
    const glassM = new THREE.MeshBasicMaterial({ map: jt, color: new THREE.Color(0xffa860).multiplyScalar(0.9), toneMapped: false });
    for (const s of [-1, 1]) for (let z = -9; z <= 9; z += 6) {
      const f = new THREE.Mesh(frameG, goldM); f.position.set(s * 21.85, 1.2, z); f.rotation.y = -s * Math.PI / 2; scene.add(f);
      const g = new THREE.Mesh(glassG, glassM); g.position.set(s * 21.9, 1.2, z); g.rotation.y = -s * Math.PI / 2; scene.add(g);
    }
    // coffered ceiling
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), new THREE.MeshStandardMaterial({ color: 0x2a0d1e, roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 11; scene.add(ceil);
    const beams: THREE.Matrix4[] = []; const bd = new THREE.Object3D();
    for (let x = -20; x <= 20; x += 5) { bd.position.set(x, 10.8, 0); bd.scale.set(0.3, 0.3, 30); bd.updateMatrix(); beams.push(bd.matrix.clone()); }
    for (let z = -12; z <= 12; z += 6) { bd.position.set(0, 10.8, z); bd.scale.set(44, 0.3, 0.3); bd.updateMatrix(); beams.push(bd.matrix.clone()); }
    const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), goldM, beams.length); beams.forEach((m, i) => bm.setMatrixAt(i, m)); scene.add(bm);

    /* flowers (instanced): rose wall, mandap garlands, jhalar curtains, centrepieces, petals */
    const flowerSet = (count: number, palette: number[], r: number, place: (i: number, o: THREE.Object3D) => void, rough = 0.55) => {
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0 }), count);
      const o = new THREE.Object3D(); const c = new THREE.Color();
      for (let i = 0; i < count; i++) { place(i, o); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.setHex(pick(palette)).offsetHSL(rnd(-0.02, 0.02), 0, rnd(-0.06, 0.05)); im.setColorAt(i, c); }
      scene.add(im); return im;
    };
    const roseP = th.flower.concat([0xffffff, 0xff2d55, 0xf7a1b5]);
    flowerSet(hi ? 1100 : 450, roseP, 0.17, (i, o) => { const cols = hi ? 55 : 35; const x = (i % cols) / (cols - 1) * 13 - 6.5, y = Math.floor(i / cols) / ((hi ? 1100 : 450) / cols) * 7 + 0.6; o.position.set(x + rnd(-0.08, 0.08), y, -14.5 + rnd(0, 0.15)); o.scale.setScalar(rnd(0.8, 1.5)); });
    const curtM = new THREE.MeshPhysicalMaterial({ color: th.drape, roughness: 0.65, sheen: 1, sheenColor: new THREE.Color(0xff9fb2), side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(6, 9, 90, 1); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.16); g.computeVertexNormals(); const cu = new THREE.Mesh(g, curtM); cu.position.set(s * 10, 5.4, -14.3); cu.castShadow = true; scene.add(cu); }
    // jhalar: hanging marigold strands
    const strands: [number, number][] = []; for (let x = -7; x <= 7; x += 0.3) strands.push([x, -9.6]); for (let x = -9; x <= 9; x += 0.5) strands.push([x, 12.8]);
    flowerSet(strands.length * 12, th.flower, 0.11, (i, o) => { const [x, z] = strands[Math.floor(i / 12)]; const k = i % 12; o.position.set(x + Math.sin(k * 0.7 + x) * 0.04, 9.8 - k * 0.42 - (x * 7 % 1) * 0.3, z); o.scale.setScalar(rnd(0.8, 1.2)); }, 0.7);
    // mandap
    const mand = new THREE.Group(); scene.add(mand);
    const stage = new THREE.Mesh(new THREE.BoxGeometry(15, 0.7, 6), new THREE.MeshPhysicalMaterial({ color: 0x7a1431, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0xff8fa3) })); stage.position.set(0, 0.35, -11.5); stage.receiveShadow = true; stage.castShadow = true; mand.add(stage);
    for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(6 - i * 0.6, 0.2, 0.7), goldM); st.position.set(0, 0.1 + i * 0.2, -8.2 + i * 0.35); st.visible = false; mand.add(st); }
    for (const [x, z] of [[-5, -9.5], [5, -9.5], [-5, -13.3], [5, -13.3]] as const) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 6.2, 18), goldM); p.position.set(x, 3.8, z); p.castShadow = true; mand.add(p);
    }
    flowerSet(260, th.flower, 0.15, (i, o) => { const pil = [[-5, -9.5], [5, -9.5], [-5, -13.3], [5, -13.3]][i % 4]; const t = Math.floor(i / 4) / 65; const a = t * 22; o.position.set(pil[0] + Math.cos(a) * 0.3, 1.0 + t * 5.8, pil[1] + Math.sin(a) * 0.3); o.scale.setScalar(rnd(0.9, 1.3)); });
    const domeP = [0, 0.6, 1.4, 2.0, 2.4].map((h, i) => new THREE.Vector2(7.2 - i * 1.65, 7.0 + h)); domeP.push(new THREE.Vector2(0.1, 9.9));
    const dome = new THREE.Mesh(new THREE.LatheGeometry(domeP, 4), new THREE.MeshPhysicalMaterial({ color: th.drape, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0xffc0cb), side: THREE.DoubleSide })); dome.position.set(0, 0, -11.5); dome.rotation.y = Math.PI / 4; mand.add(dome);
    const throneM = new THREE.MeshPhysicalMaterial({ color: 0x9d0208, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xff6b6b) });
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.0), throneM); t.position.set(s * 1.0, 1.1, -12.5); t.castShadow = true; mand.add(t); const bk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.22), throneM); bk.position.set(s * 1.0, 1.9, -13.0); mand.add(bk); const gt = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.15), goldM); gt.position.set(s * 1.0, 0.72, -12.5); mand.add(gt); }
    // tables
    const tables: [number, number][] = []; for (const x of [-15, -9, 9, 15]) for (const z of [-6, 2, 9]) if (!((x === -9 || x === 9) && z === 2)) tables.push([x, z]);
    const colliders: { x: number; z: number; r: number }[] = tables.map(([x, z]) => ({ x, z, r: 2.4 }));
    const linenG = new THREE.CylinderGeometry(1.2, 1.5, 0.92, 56, 1, true); { const p = linenG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), t = (0.46 - p.getY(i)) / 0.92, f = 1 + 0.035 * t * Math.sin(a * 26); p.setX(i, x * f); p.setZ(i, z * f); } linenG.computeVertexNormals(); }
    const linenM = new THREE.MeshPhysicalMaterial({ color: 0xfff8ea, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide });
    const topM = new THREE.MeshPhysicalMaterial({ color: th.accent, roughness: 0.6, sheen: 1 });
    const chairG = (() => { const parts: THREE.BufferGeometry[] = []; const leg = (x: number, z: number) => { const g = new THREE.CylinderGeometry(0.02, 0.018, 0.46, 6); g.translate(x, 0.23, z); parts.push(g); }; [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, z]) => leg(x, z)); const seat = new THREE.BoxGeometry(0.48, 0.07, 0.48); seat.translate(0, 0.48, 0); parts.push(seat); const bk = new THREE.BoxGeometry(0.46, 0.5, 0.04); bk.translate(0, 0.78, -0.22); parts.push(bk); return mergeSimple(parts); })();
    const chairs = new THREE.InstancedMesh(chairG, goldM, tables.length * 6); const cushions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.05, 0.4), new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.8 }), tables.length * 6);
    const o3 = new THREE.Object3D(); let ci = 0;
    tables.forEach(([x, z]) => {
      const lin = new THREE.Mesh(linenG, linenM); lin.position.set(x, 0.46, z); lin.castShadow = true; lin.receiveShadow = true; scene.add(lin);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.04, 40), topM); top.position.set(x, 0.94, z); top.receiveShadow = true; scene.add(top);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.75, 12), goldM); stand.position.set(x, 1.3, z); scene.add(stand);
      const candle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd37a).multiplyScalar(1.6), toneMapped: false })); candle.position.set(x + 0.45, 1.02, z); scene.add(candle);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; o3.position.set(x + Math.cos(a) * 1.85, 0, z + Math.sin(a) * 1.85); o3.rotation.y = -a - Math.PI / 2; o3.scale.setScalar(1); o3.updateMatrix(); chairs.setMatrixAt(ci, o3.matrix); o3.position.y = 0.53; o3.updateMatrix(); cushions.setMatrixAt(ci, o3.matrix); ci++; }
    });
    chairs.castShadow = true; scene.add(chairs, cushions);
    flowerSet(tables.length * 40, th.flower.concat([0xffffff, 0xff4d6d]), 0.09, (i, o) => { const [x, z] = tables[Math.floor(i / 40)]; const u = Math.random() * 6.28, v = Math.random() * 1.2; o.position.set(x + Math.cos(u) * Math.sin(v) * 0.42, 1.78 + Math.cos(v) * 0.32, z + Math.sin(u) * Math.sin(v) * 0.42); o.scale.setScalar(rnd(0.9, 1.4)); });
    flowerSet(hi ? 420 : 160, [0xe5383b, 0xff758f, 0xffffff], 0.05, (_i, o) => { o.position.set(rnd(-2.2, 2.2), 0.06, rnd(-11, 12)); o.scale.set(1.5, 0.35, 1); o.rotation.y = rnd(0, 6); }, 0.8);
    // chandeliers + fairy-light canopy (HDR, bloom-friendly)
    const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe2a8).multiplyScalar(1.5), toneMapped: false });
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 8), bulbM, 4 * 60 + 900); let bi = 0;
    const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0.2, envMapIntensity: 3, clearcoat: 1 }), 4 * 90); let di = 0;
    for (const [x, z] of chand) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), goldM); stem.position.set(x, 9.5, z); scene.add(stem);
      [[1.9, 26, 8.0], [1.3, 18, 7.5], [0.7, 10, 7.0]].forEach(([R, n, y]) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 8, 48), goldM); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z); scene.add(ring); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o3.position.set(x + Math.cos(a) * R, y + 0.12, z + Math.sin(a) * R); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); bulbs.setMatrixAt(bi++, o3.matrix); } });
      for (let k = 0; k < 90; k++) { const a = rnd(0, 6.28), R = rnd(0.3, 2.0); o3.position.set(x + Math.cos(a) * R, 7.9 - rnd(0.1, 1.5) * (1 - R / 2.4), z + Math.sin(a) * R); o3.rotation.set(rnd(0, 3), rnd(0, 3), 0); o3.scale.set(0.8, rnd(1.5, 3.4), 0.8); o3.updateMatrix(); drops.setMatrixAt(di++, o3.matrix); }
    }
    const nCanopy = hi ? 900 : 300; for (let k = 0; k < nCanopy; k++) { o3.position.set(rnd(-21, 21), rnd(8.8, 10.6), rnd(-14, 14)); o3.rotation.set(0, 0, 0); o3.scale.setScalar(rnd(0.4, 0.8)); o3.updateMatrix(); bulbs.setMatrixAt(bi++, o3.matrix); }
    bulbs.count = bi; drops.count = di; scene.add(bulbs, drops);
    // place pads
    const places = PLACES[caseId] ?? [];
    for (const p of places) { const r = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.18, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(1.6), transparent: true, opacity: 0.7, side: THREE.DoubleSide, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.set(p.x, 0.06, p.z); scene.add(r); }
    if (caseId === 2) { const gt = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.0), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.4 })); gt.position.set(9, 0.5, -9); gt.castShadow = true; scene.add(gt); const lid = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.1), goldM); lid.position.set(9, 1.02, -9); scene.add(lid); colliders.push({ x: 9, z: -9, r: 1.3 }); }
    if (caseId === 3) {
      const h = new THREE.Group(); const hm = new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.5 });
      const bd2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.2, 8, 16), hm); bd2.rotation.z = Math.PI / 2; bd2.position.set(0, 1.35, 0); h.add(bd2);
      const nk = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 8, 12), hm); nk.position.set(0.95, 1.9, 0); nk.rotation.z = -0.6; h.add(nk);
      const hd = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 8, 12), hm); hd.position.set(1.3, 2.25, 0); hd.rotation.z = -1.1; h.add(hd);
      for (const [lx, lz] of [[-0.6, -0.2], [-0.6, 0.2], [0.6, -0.2], [0.6, 0.2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 1.0, 8), hm); l.position.set(lx, 0.5, lz); h.add(l); }
      const sd = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.7), new THREE.MeshPhysicalMaterial({ color: 0xc1121f, sheen: 1, roughness: 0.6 })); sd.position.set(0, 1.78, 0); h.add(sd);
      h.traverse((m) => ((m as THREE.Mesh).castShadow = true)); h.position.set(-8, 0, 9); scene.add(h); colliders.push({ x: -8, z: 9, r: 1.5 });
    }
    // drifting dust motes
    const dustN = 260, dustG = new THREE.BufferGeometry(); const dpos = new Float32Array(dustN * 3); for (let i = 0; i < dustN; i++) { dpos[i * 3] = rnd(-20, 20); dpos[i * 3 + 1] = rnd(0.5, 9); dpos[i * 3 + 2] = rnd(-13, 13); }
    dustG.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
    const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ size: 0.06, color: 0xffe2b0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);

    /* characters */
    type NPC = { g: THREE.Group; rig: Rig; x: number; z: number; tx: number; tz: number; pause: number; speed: number; hx: number; hz: number; rad: number; id?: string; ph: number; moving: boolean; label?: HTMLDivElement; bubble?: HTMLDivElement; dancer?: boolean; yaw: number };
    const npcs: NPC[] = [];
    const mkLabel = (html: string, cls: string, click?: () => void) => { const d2 = document.createElement("div"); d2.className = cls; d2.innerHTML = html; d2.style.cssText += ";position:absolute;left:0;top:0;will-change:transform;"; if (click) { d2.style.pointerEvents = "auto"; d2.onclick = click; } lab.appendChild(d2); return d2; };
    const homes = HOMES[caseId] ?? {};
    suspects.forEach((s, i) => {
      const [hx, hz] = homes[s.id] ?? [rnd(-10, 10), rnd(-6, 8)];
      const fc = FACES[s.id]; let ftex: THREE.Texture | undefined;
      if (fc?.front) { ftex = new THREE.TextureLoader().load(fc.src); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 8; }
      const g = person(s.look, { scale: 1, face: ftex }); g.position.set(hx, 0, hz); scene.add(g);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(1.8), transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      const label = mkLabel(`${fc ? `<img src="${fc.src}" style="display:inline-block;width:22px;height:22px;border-radius:50%;object-fit:cover;object-position:${fc.pos ?? "center"};vertical-align:middle;margin-right:4px;border:1.5px solid #ffd166"/>` : `<span style="font-size:14px">${s.emoji}</span>`} ${s.name}<small style="display:block;font-weight:500;opacity:.7;font-size:10px">${s.role}</small>`, "hall-tag", () => { const me2 = npcs.find((n) => n.id === s.id)!; if (Math.hypot(me2.x - px, me2.z - pz) < 4.2) live.current.onTalk(s.id); else flash("Walk closer to talk 🚶"); });
      npcs.push({ g, rig: g.userData.rig, x: hx, z: hz, tx: hx, tz: hz, pause: rnd(0, 2), speed: 0.85 + i * 0.05, hx, hz, rad: 3.2, id: s.id, ph: rnd(0, 6), moving: false, label, yaw: rnd(0, 6) });
    });
    const skins = ["#c58c5c", "#d9a074", "#b9784a", "#a8663a", "#e0b48a"], outs = ["#c2185b", "#1d4ed8", "#d97706", "#15803d", "#6d28d9", "#b91c1c", "#0e7490", "#c2410c", "#9d174d", "#0f766e"], outs2 = ["#f0c15a", "#fff0cf", "#ffd166"];
    const styles: Look["style"][] = ["short", "slick", "bun", "long", "bald", "turban", "short"];
    const talk = ["Hai Ram!", "Kya baat hai!", "Where's the mithai?", "Beta, eat something!", "Shaadi ho toh aisi!", "Photo lo, photo!", "Dekho dulha aa gaya!", "So much gossip 🤫", "Jalebi finished?!", "Wah wah!"];
    const nGuests = hi ? 18 : 12;
    for (let i = 0; i < nGuests; i++) {
      const fem = Math.random() < 0.5;
      const look: Look = { g: fem ? "f" : "m", skin: skins[i % 5], hair: ["#111", "#2a1a14", "#5a5a5a"][i % 3], style: fem ? (i % 2 ? "long" : "bun") : styles[i % 7], beard: !fem && i % 3 === 0 ? "mustache" : "none", outfit: outs[i % outs.length], outfit2: outs2[i % 3], dupatta: fem ? outs[(i + 3) % outs.length] : undefined, jewelry: fem, turban: !fem ? outs[(i + 5) % outs.length] : undefined };
      const g = person(look, { scale: rnd(0.94, 1.04), lod: true }); const x = rnd(-17, 17), z = rnd(-6, 11); g.position.set(x, 0, z); scene.add(g);
      const dancer = i < 5; const bubble = mkLabel("", "hall-bubble"); bubble.style.opacity = "0";
      npcs.push({ g, rig: g.userData.rig, x: dancer ? rnd(-3, 3) : x, z: dancer ? rnd(0.5, 3.5) : z, tx: x, tz: z, pause: rnd(0, 3), speed: rnd(0.8, 1.3), hx: rnd(0, 6), hz: 2, rad: 0, ph: rnd(0, 6), moving: false, dancer, bubble, yaw: rnd(0, 6) });
    }
    let bubbleT = 2;
    const me = person({ g: "m", skin: "#c58c5c", hair: "#111", style: "short", beard: "none", outfit: "#5a3d24", outfit2: "#f6c453" }, { detective: true }); scene.add(me);
    let px = 0, pz = 8, pyaw = Math.PI, yaw = 0, pph = 0; me.position.set(px, 0, pz);

    /* post-processing */
    let composer: EffectComposer | null = null; let grade: ShaderPass | null = null;
    if (hi) {
      const rt = new THREE.WebGLRenderTarget(W() * pr, H() * pr, { type: THREE.HalfFloatType, samples: 4 });
      composer = new EffectComposer(renderer, rt); composer.setPixelRatio(pr); composer.setSize(W(), H());
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(W() / 2, H() / 2), 0.22, 0.5, 1.05));
      grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float time;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=smoothstep(.95,.2,length(d*vec2(1.,1.15)));c.rgb*=mix(.5,1.,v);c.rgb*=vec3(1.05,1.0,.93);float g=fract(sin(dot(vUv*vec2(1234.,4321.)+time,vec2(12.9898,78.233)))*43758.5453);c.rgb+=(g-.5)*.03;gl_FragColor=c;}" });
      composer.addPass(grade); composer.addPass(new OutputPass());
    }

    /* input */
    const keys: Record<string, boolean> = {};
    const kd = (e: KeyboardEvent) => { keys[e.key.toLowerCase()] = true; if (e.key.toLowerCase() === "e" && nearId) live.current.onTalk(nearId); };
    const ku = (e: KeyboardEvent) => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    let jx = 0, jy = 0, joyId = -1; const joy = joyRef.current!, knob = knobRef.current!;
    const jm = (e: PointerEvent) => { const r = joy.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy), R = r.width / 2; if (m > R) { dx = (dx / m) * R; dy = (dy / m) * R; } jx = dx / R; jy = -dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
    const jd = (e: PointerEvent) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); jm(e); };
    const jmv = (e: PointerEvent) => { if (e.pointerId === joyId) jm(e); };
    const ju = (e: PointerEvent) => { if (e.pointerId === joyId) { joyId = -1; jx = jy = 0; knob.style.transform = "translate(0,0)"; } };
    joy.addEventListener("pointerdown", jd); joy.addEventListener("pointermove", jmv); joy.addEventListener("pointerup", ju); joy.addEventListener("pointercancel", ju);
    let dragId = -1, lastX = 0; const cv = renderer.domElement;
    const cd = (e: PointerEvent) => { dragId = e.pointerId; lastX = e.clientX; cv.setPointerCapture(e.pointerId); };
    const cm = (e: PointerEvent) => { if (e.pointerId === dragId) { yaw -= (e.clientX - lastX) * 0.007; lastX = e.clientX; } };
    const cu = (e: PointerEvent) => { if (e.pointerId === dragId) dragId = -1; };
    cv.addEventListener("pointerdown", cd); cv.addEventListener("pointermove", cm); cv.addEventListener("pointerup", cu); cv.addEventListener("pointercancel", cu);
    if (process.env.NODE_ENV !== "production") (window as any).__hallTP = (x: number, z: number, y: number) => { px = x; pz = z; yaw = y; };
    let tt = 0; const flash = (t: string) => { setToast(t); clearTimeout(tt); tt = window.setTimeout(() => setToast(null), 1800); };
    let nearId: string | null = null; const v = new THREE.Vector3();
    const lerpAng = (a: number, b: number, t: number) => { let d2 = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d2 < -Math.PI) d2 += Math.PI * 2; return a + d2 * t; };
    const resolve = (o: { x: number; z: number }, rad: number) => {
      for (const c of colliders) { const dx = o.x - c.x, dz = o.z - c.z, dd = Math.hypot(dx, dz), m = c.r + rad - 1.0; if (dd < m && dd > 0.001) { o.x = c.x + (dx / dd) * m; o.z = c.z + (dz / dd) * m; } }
      o.x = Math.max(-19.8, Math.min(19.8, o.x)); o.z = Math.max(-8.4, Math.min(13.6, o.z));
    };
    const userQ = typeof localStorage !== "undefined" && localStorage.getItem("hallq");
    let frames = 0, fpsT = 0, raf = 0; const clock = new THREE.Clock();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
      frames++; fpsT += dt; if (hi && !userQ && fpsT > 4 && frames / fpsT < 16) { localStorage.setItem("hallq", "low"); setQuality("low"); }
      let ix = jx, iy = jy;
      if (keys["w"] || keys["arrowup"]) iy += 1; if (keys["s"] || keys["arrowdown"]) iy -= 1;
      if (keys["d"] || keys["arrowright"]) ix += 1; if (keys["a"] || keys["arrowleft"]) ix -= 1;
      if (keys["q"]) yaw += dt * 1.8;
      const mag = Math.min(1, Math.hypot(ix, iy)); const moving = mag > 0.08; const sprintNow = moving && (keys["shift"] || mag > 0.92);
      camera.fov += ((sprintNow ? (camera.aspect < 1 ? 76 : 64) : (camera.aspect < 1 ? 70 : 58)) - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix();
      if (moving) {
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        let mx = fx * iy + rx * ix, mz = fz * iy + rz * ix; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
        const sprint = (keys["shift"] || mag > 0.92) ? 1.55 : 1; const sp = 4.4 * mag * sprint; const o = { x: px + mx * sp * dt, z: pz + mz * sp * dt }; resolve(o, 0.4);
        for (const n of npcs) { const dx = o.x - n.x, dz = o.z - n.z, dd = Math.hypot(dx, dz); if (dd < 0.7 && dd > 0.001) { o.x = n.x + (dx / dd) * 0.7; o.z = n.z + (dz / dd) * 0.7; } }
        px = o.x; pz = o.z; pyaw = lerpAng(pyaw, Math.atan2(mx, mz), Math.min(1, dt * 12)); pph += dt * 9 * mag * sprint + dt * 2;
      }
      me.position.set(px, 0, pz); me.rotation.y = pyaw; animate(me.userData.rig, pph, moving ? mag * (sprintNow ? 1.25 : 1) : 0, time);
      bubbleT -= dt; let nearest: NPC | null = null, nd = 3.6;
      for (const n of npcs) {
        const dxp = px - n.x, dzp = pz - n.z, dp = Math.hypot(dxp, dzp);
        if (n.dancer) { n.ph += dt * 5; n.g.position.set(n.x + Math.sin(time * 0.6 + n.hx) * 0.35, Math.abs(Math.sin(n.ph)) * 0.08, n.z + Math.cos(time * 0.5 + n.hx) * 0.3); n.g.rotation.y += dt * 0.7; animate(n.rig, n.ph, 0.5, time, 1); continue; }
        const suspect = !!n.id;
        if (suspect && dp < 3.6) { n.moving = false; n.yaw = lerpAng(n.yaw, Math.atan2(dxp, dzp), Math.min(1, dt * 5)); if (dp < nd) { nd = dp; nearest = n; } }
        else if (n.pause > 0) { n.pause -= dt; n.moving = false; }
        else {
          const dx = n.tx - n.x, dz = n.tz - n.z, dd = Math.hypot(dx, dz);
          if (dd < 0.35) { n.pause = rnd(1.5, 5); if (suspect) { const a = rnd(0, 6.28), r = rnd(0.5, n.rad); n.tx = n.hx + Math.cos(a) * r; n.tz = n.hz + Math.sin(a) * r; } else { n.tx = rnd(-18, 18); n.tz = rnd(-7, 12.5); } }
          else { n.x += (dx / dd) * n.speed * dt; n.z += (dz / dd) * n.speed * dt; n.yaw = lerpAng(n.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6)); n.moving = true; n.ph += dt * 7 * n.speed; }
        }
        const o = { x: n.x, z: n.z }; resolve(o, 0.4); n.x = o.x; n.z = o.z;
        for (const m of npcs) { if (m === n || m.dancer) continue; const dx = n.x - m.x, dz = n.z - m.z, dd = Math.hypot(dx, dz); if (dd < 0.6 && dd > 0.001) { n.x += (dx / dd) * 0.02; n.z += (dz / dd) * 0.02; } }
        n.g.position.set(n.x, 0, n.z); n.g.rotation.y = n.yaw;
        animate(n.rig, n.moving ? n.ph : time * 1.2 + n.ph, n.moving ? 0.8 : 0.03, time);
        if (suspect && !n.moving) n.rig.head.rotation.y = Math.sin(time * 0.8 + n.ph) * 0.3;
      }
      const nid = nearest ? (nearest as NPC).id! : null; if (nid !== nearId) { nearId = nid; setNear(nid); }
      if (bubbleT <= 0) { bubbleT = rnd(1.2, 3); const amb = npcs.filter((n) => n.bubble && !n.dancer); const n = pick(amb); if (n?.bubble && Math.hypot(n.x - px, n.z - pz) < 12) { n.bubble.textContent = pick(talk); n.bubble.style.opacity = "1"; setTimeout(() => n.bubble && (n.bubble.style.opacity = "0"), 2600); } }
      dtex.offset.x = Math.sin(time * 0.3) * 0.02; const dp2 = dust.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < dustN; i += 3) dp2.setY(i, dp2.getY(i) + Math.sin(time + i) * 0.002); dp2.needsUpdate = true;
      // GTA-style over-the-shoulder camera
      const D = camera.aspect < 1 ? 4.6 : 3.8, Hh = 2.1, sh = 0.55;
      const tx = px + Math.sin(yaw) * D + Math.cos(yaw) * sh, tz = pz + Math.cos(yaw) * D - Math.sin(yaw) * sh;
      const cx = Math.max(-21, Math.min(21, tx)), cz = Math.max(-14.2, Math.min(14.2, tz));
      camera.position.lerp(v.set(cx, Hh + (moving ? Math.sin(pph * 2) * 0.02 : 0), cz), Math.min(1, dt * 7));
      camera.lookAt(px + Math.cos(yaw) * sh * 0.5 - Math.sin(yaw) * 1.5, 1.45, pz - Math.sin(yaw) * sh * 0.5 - Math.cos(yaw) * 1.5);
      if (grade) grade.uniforms.time.value = time;
      if (composer) composer.render(dt); else renderer.render(scene, camera);
      const w = W(), h = H();
      const place = (e2: HTMLElement, x: number, y: number, z: number, maxD: number) => { v.set(x, y, z).project(camera); const dd = Math.hypot(x - px, z - pz); if (v.z > 1 || dd > maxD) { e2.style.visibility = "hidden"; return; } e2.style.visibility = "visible"; e2.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`; };
      for (const n of npcs) { if (n.label) { place(n.label, n.x, 2.1, n.z, 24); n.label.style.borderColor = n.id === nearId ? "#ffd166" : "rgba(255,255,255,.25)"; n.label.style.background = n.id === nearId ? "rgba(232,54,143,.92)" : "rgba(20,5,26,.62)"; } if (n.bubble) place(n.bubble, n.x, 2.05, n.z, 12); }
      placeLabels.forEach((p) => place(p.el, p.x, 2.8, p.z, 30));
    };
    const placeLabels = places.map((p) => ({ ...p, el: mkLabel(p.t, "hall-place") }));
    const onResize = () => { renderer.setSize(W(), H()); composer?.setSize(W(), H()); camera.aspect = W() / H(); camera.fov = camera.aspect < 1 ? 70 : 58; camera.updateProjectionMatrix(); };
    onResize(); frame();
    window.addEventListener("resize", onResize); const ro = new ResizeObserver(onResize); ro.observe(el);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("resize", onResize); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; if (mm && !Array.from(clothCache.values()).includes(mm as any)) (Array.isArray(mm) ? mm : [mm]).forEach((x) => x.dispose()); });
      composer?.dispose(); reflector?.dispose?.(); pm.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); lab.innerHTML = "";
    };
  }, [caseId, suspects, quality]);

  const sNear = suspects.find((s) => s.id === near);
  return (
    <div className="fadein absolute inset-0 z-30 bg-black">
      <style>{`.hall-tag{padding:4px 10px;border-radius:12px;border:1.5px solid rgba(255,255,255,.25);color:#fff;font-weight:700;font-size:12px;text-align:center;white-space:nowrap;backdrop-filter:blur(6px);pointer-events:auto;text-shadow:0 1px 3px #000}
      .hall-place{padding:2px 8px;border-radius:10px;background:rgba(0,0,0,.4);color:#ffe9a8;font-size:10px;font-weight:600;white-space:nowrap}
      .hall-bubble{padding:3px 9px;border-radius:12px;background:rgba(255,255,255,.94);color:#2a0a24;font-size:11px;font-weight:600;white-space:nowrap;transition:opacity .3s}`}</style>
      <div ref={mount} className="absolute inset-0" />
      <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" />
      <div className="safe-t pointer-events-none absolute inset-x-0 top-0 flex items-start gap-2 px-3">
        <button onClick={onClose} className="pointer-events-auto grid h-10 w-10 shrink-0 place-items-center rounded-full glass-strong text-lg" aria-label="Leave hall">✕</button>
        <div className="glass-strong min-w-0 flex-1 rounded-2xl px-3 py-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-gold/80"><span>{title}</span><span>❓ {left} · 📓 {clueCount}</span></div>
          <div key={cap} className="fadein mt-0.5 text-xs leading-snug text-white/90">{story[cap]}</div>
        </div>
        <button onClick={() => { const q = quality === "high" ? "low" : "high"; localStorage.setItem("hallq", q); setQuality(q); }} className="pointer-events-auto grid h-10 shrink-0 place-items-center rounded-full glass-strong px-3 text-[10px] font-bold uppercase" aria-label="Graphics quality">{quality === "high" ? "HD" : "Lite"}</button>
      </div>
      {toast && <div className="pop pointer-events-none absolute inset-x-0 top-28 mx-auto w-fit rounded-full bg-black/70 px-4 py-2 text-sm">{toast}</div>}
      <div className="safe-b pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-4">
        <div ref={joyRef} className="pointer-events-auto relative mb-2 h-32 w-32 touch-none rounded-full border border-white/25 bg-white/10 backdrop-blur" style={{ touchAction: "none" }}>
          <div ref={knobRef} className="absolute left-1/2 top-1/2 -ml-7 -mt-7 h-14 w-14 rounded-full bg-gradient-to-br from-gold to-marigold shadow-lg" />
        </div>
        <div className="mb-2 flex flex-col items-end gap-2">
          {sNear ? (
            <button onClick={() => onTalk(sNear.id)} className="btn-primary pop pointer-events-auto rounded-2xl px-5 py-3.5 text-base">💬 Talk to {sNear.name}{asked[sNear.id] ? ` (${asked[sNear.id]})` : ""}</button>
          ) : <div className="glass-strong rounded-2xl px-3 py-2 text-[11px] text-white/70">Walk up to a guest to talk<br />Drag screen to look around</div>}
          <button onClick={onAccuse} className="glass-strong pointer-events-auto rounded-2xl px-4 py-2.5 text-sm font-semibold">⚖️ Accuse</button>
        </div>
      </div>
    </div>
  );
}

function mergeSimple(parts: THREE.BufferGeometry[]) {
  const geos = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; geos.forEach((g) => (n += g.attributes.position.count));
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array as Float32Array, o * 3); nor.set(g.attributes.normal.array as Float32Array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); return out;
}
