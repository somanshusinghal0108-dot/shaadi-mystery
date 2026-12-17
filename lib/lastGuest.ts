// THE LAST GUEST — story generator + interrogation engine (client-side vertical slice).
// NOTE: the culprit is generated in the browser from a seed, so this slice is not spoiler-proof. The server-held version lives in lib/palaceData.ts.
import type { Look } from "./cases";

export type Cul = "meera" | "kabir" | "sethi";
export type Mood = "calm" | "nervous" | "cornered";
export type Ev = { id: string; title: string; icon: string; desc: string; pos: [number, number]; kind: "proof" | "herring" | "plot" | "tool"; points?: string };
export type LNpc = { id: string; name: string; role: string; emoji: string; look: Look; home: [number, number]; route: [number, number, number][]; speed: number; female: boolean };

export const rng = (seed: number) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const shuffle = <T,>(a: T[], r: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export const EXTRA: LNpc[] = [
  { id: "jai", name: "Uncle Jai Shekhawat", role: "The Groom's Uncle", emoji: "🧓", female: false, home: [12, -26], speed: 0.8,
    look: { g: "m", skin: "#b9784a", hair: "#999", style: "slick", beard: "mustache", outfit: "#7a1f2b", outfit2: "#d4af37", jewelry: true }, route: [[12, -26, 7], [-8, -30, 7], [4, -20, 7]] },
  { id: "nisha", name: "Nisha Verma", role: "The Bride's Cousin", emoji: "💃", female: true, home: [-8, -22], speed: 1.0,
    look: { g: "f", skin: "#d9a074", hair: "#1a1010", style: "long", outfit: "#1d6fa5", outfit2: "#f6c453", bindi: true, jewelry: true, dupatta: "#ff9f1c" }, route: [[-8, -22, 5], [8, -18, 5], [0, -27, 6]] },
];
export const GUARDS: { id: string; name: string; route: [number, number, number][]; speed: number }[] = [
  { id: "g1", name: "Guard Rawat", speed: 1.5, route: [[-20, -16, 2], [20, -16, 2], [20, -46, 2], [-20, -46, 2]] },
  { id: "g2", name: "Guard Pillai", speed: 1.5, route: [[-27, -40, 3], [-27, -28, 3], [-30, -26, 3], [-27, -36, 3]] },
  { id: "g3", name: "Guard Yadav", speed: 1.5, route: [[40, 0, 3], [55, 10, 3], [50, 30, 3], [38, 20, 3]] },
  { id: "g4", name: "Guard Thakur", speed: 1.5, route: [[-45, 10, 3], [-55, 25, 3], [-40, 35, 3], [-50, 5, 3]] },
  { id: "gate", name: "Bahadur Singh", speed: 1.2, route: [[-6, 38, 4], [6, 38, 4], [0, 42, 6]] },
];
export const RESTRICTED = ["VIP Room", "West Corridor", "Management Office", "Jewellery Room"];

const TRAIT: Record<Cul, string> = { meera: "a woman with a headset and a ring of master keys", kabir: "a loud man in a purple sherwani", sethi: "an older man hugging a jewellery case" };
export const SUSPECTS: { id: string; name: string }[] = [
  { id: "meera", name: "Meera Kapoor (Planner)" }, { id: "kabir", name: "Kabir Malhotra (Best friend)" }, { id: "sethi", name: "Harish Sethi (Jeweller)" },
  { id: "rohan", name: "Rohan Rathore (Brother)" }, { id: "jai", name: "Uncle Jai (Groom's uncle)" },
];
export const MOTIVE: Record<Cul, string> = {
  meera: "Meera's wedding company is bankrupt. The groom's family was about to cancel her contract and expose her books.",
  kabir: "Kabir owes a loan shark ₹2 crore. With the groom gone, he inherits the share the groom promised him.",
  sethi: "Sethi has been selling fake stones for years. The groom's audit would have exposed him by morning.",
};

export type Case = { seed: number; culprit: Cul; accomplice: string; evidence: Ev[]; trustLine: string };
export function makeCase(seed: number): Case {
  const r = rng(seed); const culprit = (["meera", "kabir", "sethi"] as Cul[])[Math.floor(r() * 3)];
  const accomplice = ["ramu", "zed", "jai"][Math.floor(r() * 3)];
  const slots = shuffle<[number, number]>([[-34.2, -46], [-34, -38], [-33.5, -30], [-34, -26], [20.5, -43], [46, 14]], r);
  const P: Record<Cul, [string, string, string][]> = {
    meera: [["📹", "CCTV still: the service passage", "A woman with a headset and a ring of master keys slips behind the west-corridor bookshelf at 9:52 PM."], ["🧾", "Wire receipt: Kapoor Events", "A ₹40 lakh transfer from the wedding budget to a shell company, signed M. Kapoor."], ["🗝️", "Duplicate master key", "A fresh copy of the master key, still warm from the cutter. The tag says 'KE-1'."]],
    kabir: [["📹", "CCTV still: VIP corridor", "A figure in a purple sherwani leaves the VIP corridor with the groom's arm over his shoulder, as if helping a drunk friend."], ["📱", "Loan shark texts", "'Two crore by Sunday or we visit your mother.' Sent to Kabir. Replied: 'After the wedding. I have a plan.'"], ["🧵", "Torn purple silk", "A shred of purple silk caught on the edge of the secret bookshelf."]],
    sethi: [["📹", "CCTV still: the vault", "An older man enters the jewellery room with a case and leaves with the same case, looking heavier."], ["🧾", "Falsified stone invoices", "Invoices showing the family's diamonds were swapped for glass years ago, in Sethi's handwriting."], ["🖐️", "Polish-stained fingerprint", "A fingerprint on the passage latch with a trace of jeweller's rouge."]],
  };
  const items = P[culprit];
  const ev: Ev[] = [
    { id: "groom_phone", title: "The groom's phone", icon: "📱", desc: "Found hidden in the VIP suite. A drafted message: 'I know about the passage behind the west-corridor bookshelf. Meeting there, alone. If I don't come back, it was —' It stops there.", pos: [-29.5, -47.5], kind: "plot" },
    { id: "frame_id", title: "Planted badge with your name", icon: "🪪", desc: "Your forged guest badge and a sticky print have been left at the vault. Someone is framing you. Wipe it before the guards see it.", pos: [26, -26], kind: "plot" },
    ...items.map((x, i): Ev => ({ id: `p${i + 1}`, icon: x[0], title: x[1], desc: x[2], pos: slots[i], kind: "proof", points: culprit })),
    { id: "h1", title: "Rohan's loan note", icon: "✉️", desc: "'₹8 lakh by Monday, or the family hears everything.' Rohan owes money, but nothing ties this note to the groom.", pos: slots[3], kind: "herring", points: "rohan" },
    { id: "h2", title: "Offshore transfer slip", icon: "💶", desc: "Uncle Jai moved money to a Dubai account last month. Shady, but it predates the wedding and has no link to the passage.", pos: slots[4], kind: "herring", points: "jai" },
    { id: "bottles", title: "Champagne bottles", icon: "🍾", desc: "Two spare bottles. Throw them with Q to draw guards away.", pos: slots[5], kind: "tool" },
  ];
  return { seed, culprit, accomplice, evidence: ev, trustLine: `Three people knew about the passage: Meera, Kabir and Sethi. One of them took me.` };
}

/* ───────────── interrogation ───────────── */
type Bio = { where: string; saw: (c: Case) => string; groom: string; secret: string; herring?: string; fem: boolean };
const BIO: Record<string, Bio> = {
  aarohi: { fem: true, where: "Getting ready upstairs, then on stage. Fifty people can tell you.", saw: () => "I saw nothing but cameras and relatives. Please, just find Vikram.", groom: "He said he needed to check something with the planner. He never came back. I'm terrified.", secret: "I didn't want this wedding. But I wouldn't hurt him." },
  vikram: { fem: false, where: "…", saw: () => "…", groom: "…", secret: "…" },
  rohan: { fem: false, where: "Parking lot. I was begging a man for more time. Don't tell my sister.", saw: () => "Nothing near the palace. I wasn't in there.", groom: "Vikram? I liked him. I'm not the one you want.", secret: "I owe ₹8 lakh. It has nothing to do with this.", herring: "That note is about my debt. Not about Vikram, I swear." },
  meera: { fem: true, where: "Running the event, as always. Ask the staff.", saw: (c) => (c.culprit === "meera" ? "Nothing. I was busy with a hundred problems." : "I saw Kabir arguing with Vikram earlier. Maybe I shouldn't say that."), groom: "I'm sure he's just overwhelmed. Don't panic the guests.", secret: "Everything about this wedding runs through me." },
  zed: { fem: false, where: "Right here. The booth hasn't moved all night.", saw: (c) => `Between songs I heard footsteps from the corridor. Someone talking low. ${c.culprit === "kabir" ? "A laugh I know." : c.culprit === "meera" ? "A headset crackling." : "Keys jangling like a jeweller's tray."}`, groom: "He asked me for one slow song. Then he was gone.", secret: "I can hear everything from here." },
  bahadur: { fem: false, where: "At the gate, as ordered. Nobody leaves without my say.", saw: () => "A white SUV waited at the back gate for a long time. I don't know whose.", groom: "The palace is sealed. If he is inside, we will find him.", secret: "I took a family call and left my post for ten minutes." },
  kabir: { fem: false, where: "Dancing, obviously! Ask anyone. Well. Mostly.", saw: (c) => (c.culprit === "kabir" ? "Nothing at all." : "Vikram was nervous. He kept looking at the west corridor."), groom: "He's my brother. If this is a prank, it's not funny.", secret: "I owe dangerous people a lot of money." },
  tanya: { fem: true, where: "Everywhere with a camera. Check the timestamps.", saw: (c) => `My lens caught ${TRAIT[c.culprit]} near the west corridor at 9:52. I only noticed because the light was strange.`, groom: "I photographed him leaving the stage. Alone, and tense.", secret: "I'm seeing someone I shouldn't." },
  sethi: { fem: false, where: "Counting my display in the jewellery room, naturally.", saw: (c) => (c.culprit === "sethi" ? "Nothing worth mentioning." : "A staff member left the vault door ajar earlier. Not my doing."), groom: "A terrible business. Let the police handle it.", secret: "My accounts are not as clean as I'd like." },
  ramu: { fem: false, where: "Carrying trays. The kitchen will say so.", saw: (c) => `Someone paid me to leave the service door open. I won't say who. They had ${TRAIT[c.culprit]}.`, groom: "I didn't see the groom. I swear on my mother.", secret: "I took money to look away." },
  jai: { fem: false, where: "Lighting a cigar on the rooftop. I'm a family man, you know.", saw: () => "Nothing. Though that planner has too many keys for my liking.", groom: "Vikram? He's a clever boy. Too clever.", secret: "I move money offshore, but that's my own business.", herring: "A transfer? Everyone does it. It has nothing to do with Vikram." },
  nisha: { fem: true, where: "Taking selfies with every cousin. There are too many.", saw: (c) => `I overheard ${TRAIT[c.culprit]} arguing on a phone. Something about 'the passage' and 'before sunrise'.`, groom: "He gave me a strange look. Like a goodbye.", secret: "I record gossip for fun." },
};
export const bioFor = (id: string) => BIO[id];

export type TalkOut = { text: string; mood: Mood; hint?: string };
export function reply(npc: string, topic: "where" | "saw" | "groom" | "evidence", evId: string | undefined, c: Case, st: { asked: Record<string, number>; shownProof: Record<string, number> }, missing: boolean): TalkOut {
  const b = BIO[npc]; if (!b) return { text: "…", mood: "calm" };
  const key = `${npc}:${topic}`; const n = (st.asked[key] = (st.asked[key] ?? 0) + 1);
  const isCul = npc === c.culprit;
  if (topic === "evidence" && evId) {
    const e = c.evidence.find((x) => x.id === evId)!;
    if (e.kind === "proof" && e.points === npc) {
      const k = (st.shownProof[npc] = (st.shownProof[npc] ?? 0) + 1);
      if (k >= 2) return { text: "…All right. You're better than I expected. The passage is behind the bookshelf in the west corridor. But you'll never get out of here to tell anyone.", mood: "cornered", hint: "door" };
      return { text: "That proves nothing. Anyone could have left that. Careful who you accuse, detective.", mood: "nervous" };
    }
    if (e.kind === "herring" && e.points === npc) return { text: b.herring ?? "That's nothing to do with this.", mood: "nervous" };
    if (e.kind === "proof") return { text: "I don't recognise that. Why show me?", mood: "calm" };
    return { text: "I can't help with that.", mood: "calm" };
  }
  if (topic === "where") {
    if (isCul) return n === 1 ? { text: b.where, mood: "calm" } : n === 2 ? { text: "I told you. Why do you keep asking me?", mood: "nervous" } : { text: "Fine. I stepped out for a few minutes. Nothing to do with Vikram.", mood: "cornered" };
    return { text: b.where, mood: npc === "bahadur" || npc === "rohan" || npc === "jai" ? "nervous" : "calm" };
  }
  if (topic === "saw") return { text: b.saw(c), mood: isCul ? "nervous" : "calm" };
  if (!missing) return { text: "The groom? He's at the mandap, isn't he? Why do you ask?", mood: "calm" };
  return { text: b.groom, mood: isCul ? "nervous" : "calm" };
}

export type EndKind = "hero" | "partial" | "wrong" | "caught" | "time";
export const ENDING_TEXT: Record<EndKind, { title: string; body: (c: Case, name: string) => string }> = {
  hero: { title: "THE LAST GUEST STANDING", body: (c, n) => `You name ${n} at the gate as dawn lights the walls. The evidence is airtight. The groom is safe, the guards stand down, and the family's secrets finally come out. ${MOTIVE[c.culprit]}` },
  partial: { title: "ESCAPED, NOT SOLVED", body: () => "You made it out alive, but you walk away without accusing anyone. The palace reopens, the culprit smiles at the press, and your name stays on the suspect list." },
  wrong: { title: "THE WRONG MAN", body: (c, n) => `You accuse ${n}. The police arrest an innocent person while the real mastermind walks free. ${MOTIVE[c.culprit]}` },
  caught: { title: "ARRESTED", body: () => "The guards drag you back into the hall. The planted badge is waved before the cameras. The case closes on the wrong person: you." },
  time: { title: "LOCKDOWN", body: () => "The 45 minutes are gone. The palace seals, the evidence burns, and no one ever finds out what happened to the groom." },
};
