// CLIENT-SAFE data for the 3D open-world mode. Nothing here reveals who did it.
import type { Look } from "./cases";

export type Route = [number, number, number][]; // x, z, wait seconds
export type PNpc = { id: string; name: string; role: string; emoji: string; look: Look; blurb: string; home: [number, number]; route: Route; speed: number; room?: string };
export type PClue = { id: string; kind: "fingerprint" | "box" | "cctv" | "message" | "footprint" | "key" | "statement" | "call" | "object"; icon: string; title: string; desc: string; pos?: [number, number]; src: "world" | "talk" | "chase" };

export const NPCS: PNpc[] = [
  { id: "aarohi", name: "Aarohi Rathore", role: "The Bride", emoji: "👰", blurb: "Owner of the missing heirloom necklace. Visibly shaken.", home: [-6, -41], speed: 0.8,
    look: { g: "f", skin: "#d9a074", hair: "#1a1010", style: "long", outfit: "#b0102c", outfit2: "#f6c453", bindi: true, jewelry: true, dupatta: "#ff9f1c" },
    route: [[-6, -41, 6], [6, -41, 6], [0, -37, 8]] },
  { id: "vikram", name: "Vikram Shekhawat", role: "The Groom", emoji: "🤵", blurb: "Calm on the outside. His watch is missing too.", home: [8, -42], speed: 0.8,
    look: { g: "m", skin: "#c58c5c", hair: "#111", style: "turban", beard: "mustache", outfit: "#f2e3c2", outfit2: "#c9962b", turban: "#c1121f", jewelry: true },
    route: [[8, -42, 5], [14, -36, 6], [4, -39, 6]] },
  { id: "rohan", name: "Rohan Rathore", role: "The Bride's Brother", emoji: "🧑‍💼", blurb: "Keeps slipping away to take phone calls.", home: [-40, 14], speed: 1.0,
    look: { g: "m", skin: "#d9a074", hair: "#1a1a1a", style: "slick", outfit: "#1e3a5f", outfit2: "#9ca3af", jewelry: false },
    route: [[-40, 14, 6], [-46, 22, 5], [-38, 28, 6], [-44, 8, 5]] },
  { id: "meera", name: "Meera Kapoor", role: "The Wedding Planner", emoji: "📋", blurb: "Runs every detail of the wedding. Has a master key to everything.", home: [0, -22], speed: 1.3,
    look: { g: "f", skin: "#c58c5c", hair: "#2a1a14", style: "bun", glasses: true, outfit: "#0f766e", outfit2: "#f6c453", bindi: true, jewelry: true, dupatta: "#f6c453" },
    route: [[0, -20, 3], [10, -25, 3], [-10, -25, 3], [0, -31, 4], [-14, -18, 3]] },
  { id: "zed", name: "DJ Zed", role: "The DJ", emoji: "🎧", blurb: "Controls the music and the sound-and-light board.", home: [-18, -48.6], speed: 0,
    look: { g: "m", skin: "#b9784a", hair: "#111", style: "cap", glasses: true, outfit: "#111827", outfit2: "#22d3ee", turban: "#111827", jewelry: true },
    route: [[-18, -48.6, 999]] },
  { id: "bahadur", name: "Bahadur Singh", role: "The Security Guard", emoji: "💂", blurb: "Ex-army. Patrols the forecourt and the main gate.", home: [-4, -8], speed: 1.2,
    look: { g: "m", skin: "#a8663a", hair: "#222", style: "cap", beard: "full", outfit: "#5b6b3a", outfit2: "#fbbf24", turban: "#5b6b3a" },
    route: [[-4, -9, 3], [9, 0, 4], [-9, 5, 3], [0, 14, 3], [12, 8, 3]] },
  { id: "kabir", name: "Kabir Malhotra", role: "The Groom's Best Friend", emoji: "🕺", blurb: "Loudest dancer. Famous for pranks.", home: [-5, -31], speed: 1.1,
    look: { g: "m", skin: "#d9a074", hair: "#2b1b12", style: "short", beard: "none", outfit: "#7c3aed", outfit2: "#f6c453" },
    route: [[-5, -31, 4], [5, -33, 4], [0, -28, 4], [-6, -35, 4]] },
  { id: "tanya", name: "Tanya D'Souza", role: "The Photographer", emoji: "📸", blurb: "Has been shooting the whole evening from every angle.", home: [-14, -34], speed: 1.1,
    look: { g: "f", skin: "#d9a074", hair: "#2a1a14", style: "long", outfit: "#1f2937", outfit2: "#f6c453", jewelry: false },
    route: [[-14, -34, 3], [14, -38, 3], [0, -42.5, 3], [16, -28, 3], [-12, -26, 3]] },
  { id: "sethi", name: "Harish Sethi", role: "The Jewellery Manager", emoji: "💎", blurb: "Insurer's representative who guards the family jewels.", home: [30, -28.7], speed: 1.0,
    look: { g: "m", skin: "#c58c5c", hair: "#888", style: "slick", beard: "mustache", glasses: true, outfit: "#374151", outfit2: "#d4af37" },
    route: [[30, -28.7, 8], [26, -26, 6], [33, -29.5, 6]] },
  { id: "ramu", name: "Ramu", role: "The Waiter", emoji: "🍽️", blurb: "Jumpy. Seems to be everywhere at once.", home: [18, -40], speed: 1.4,
    look: { g: "m", skin: "#a8663a", hair: "#111", style: "short", beard: "mustache", outfit: "#f1f5f9", outfit2: "#dc2626" },
    route: [[18, -40, 3], [10, -30, 3], [-12, -32, 3], [20, -22, 3], [22, -44, 3]] },
];

export const CLUES: PClue[] = [
  { id: "c_key", kind: "key", icon: "🗝️", title: "Brass key tagged VIP-2", desc: "Hidden under a flower planter in the garden. It looks like it fits the VIP room.", pos: [46, 14], src: "world" },
  { id: "c_box", kind: "box", icon: "📦", title: "Broken jewellery box", desc: "The lid was cut off with a fine blade, not smashed. Whoever did this knew exactly how the lock works.", pos: [-30, -49], src: "world" },
  { id: "c_print", kind: "fingerprint", icon: "🖐️", title: "Fingerprint on the safe", desc: "A clear print with a trace of jeweller's polish. Someone who handles gold every day.", pos: [-34.2, -46], src: "world" },
  { id: "c_foot", kind: "footprint", icon: "👣", title: "Muddy loafer prints", desc: "Smooth-soled leather loafers, leading from the west corridor to the back door. Not sandals. Not sports shoes.", pos: [-34, -38], src: "world" },
  { id: "c_cctv", kind: "cctv", icon: "📹", title: "CCTV: office hallway, 9:55 PM", desc: "Footage shows a woman with a master key and a large duffel bag entering the management office.", pos: [-33.5, -30], src: "world" },
  { id: "c_cash", kind: "object", icon: "💼", title: "Empty cash bag", desc: "The ₹50 lakh bag is empty. The tag carries the logo of an event-management company.", pos: [-34, -26], src: "world" },
  { id: "c_note", kind: "message", icon: "✉️", title: "Crumpled note", desc: "'Door will be open. Don't get greedy. — M'. Found in the banquet bin.", pos: [20.5, -43], src: "world" },
  { id: "c_calls", kind: "call", icon: "📱", title: "Sethi's phone records", desc: "A call to 'M.K.' at 9:31 PM and a message: 'Half now, half after the baraat.'", src: "chase" },
  { id: "s_tanya", kind: "statement", icon: "🗣️", title: "Statement: Tanya", desc: "At 9:46 PM she photographed Mr. Sethi hurrying out of the west corridor with his jewellery case.", src: "talk" },
  { id: "s_ramu", kind: "statement", icon: "🗣️", title: "Statement: Ramu", desc: "He was paid ₹2000 by the planner to leave the back service door open at 9:30.", src: "talk" },
  { id: "s_guard", kind: "statement", icon: "🗣️", title: "Statement: Bahadur", desc: "At 10:05 PM he saw the planner's white SUV waiting at the back gate.", src: "talk" },
  { id: "s_rohan", kind: "statement", icon: "🗣️", title: "Statement: Rohan", desc: "He owes a loan shark ₹8 lakh and spent the evening in the parking area begging for time. No link to the theft.", src: "talk" },
  { id: "s_prank", kind: "statement", icon: "🗣️", title: "Statement: Kabir", desc: "Kabir took the groom's watch as a prank. It was never stolen.", src: "talk" },
];

export const ZONES: { name: string; r: [number, number, number, number] }[] = [
  { name: "VIP Room", r: [-36, -52, -24, -42] },
  { name: "West Corridor", r: [-36, -42, -24, -35] },
  { name: "Management Office", r: [-36, -35, -24, -24] },
  { name: "Jewellery Room", r: [24, -34, 36, -22] },
  { name: "Grand Hall", r: [-24, -52, 24, -12] },
  { name: "Palace Forecourt", r: [-30, -12, 30, 22] },
  { name: "Royal Garden", r: [30, -12, 66, 48] },
  { name: "Parking Area", r: [-66, -12, -30, 48] },
  { name: "Palace Gate", r: [-30, 22, 30, 48] },
];

export const QUESTIONS: { intent: "where" | "who" | "why" | "evidence"; text: string }[] = [
  { intent: "where", text: "Where were you when the necklace disappeared?" },
  { intent: "who", text: "Who did you meet tonight?" },
  { intent: "why", text: "Why were you near the VIP room?" },
  { intent: "evidence", text: "Can you explain this evidence?" },
];

export const TOTAL_CLUES = CLUES.length;
