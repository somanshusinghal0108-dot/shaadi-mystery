// SERVER-ONLY story bible for the 3D mode: secrets, lies, alibis and the solution.
// Never import this from a client component.
export type Mood = "calm" | "nervous" | "cornered";
type Intent = "where" | "who" | "why" | "evidence" | "free";
type Topic = {
  tags: string[]; intent?: Exclude<Intent, "evidence" | "free">;
  lie?: string; truth: string; truthIf?: string[]; cracks?: number; grants?: string; guilty?: boolean;
  note?: { alibi?: string; motive?: string };
};
type React = { text: string; mood: Mood; grants?: string; susp: number };
type Npc = { persona: string; topics: Topic[]; react: Record<string, React>; idle: string[]; fallbackReact: string };

const WHERE = ["where", "were", "when", "alibi", "doing", "time", "disappear", "necklace"];
const WHO = ["who", "met", "meet", "saw", "see", "anyone", "talk", "spoke", "with"];
const WHY = ["why", "vip", "room", "near", "corridor", "wing", "door", "key"];

export const NPC_DATA: Record<string, Npc> = {
  aarohi: {
    persona: "A warm, shaken young bride. Fiercely loves her late grandmother, whose necklace this was. Polite, emotional, trusting.",
    topics: [
      { tags: WHERE, intent: "where", truth: "I changed into this heavier lehenga at nine-fifteen. I locked the necklace in the VIP room safe myself. Only Meera and Mr. Sethi hold keys to that room.", note: { alibi: "Locked the necklace in the VIP safe at 9:15. Only Meera and Mr. Sethi have keys." } },
      { tags: WHO, intent: "who", truth: "Kabir kept teasing us, Rohan kept stepping out for phone calls, and Meera was running around like a madwoman. I really did not notice anyone else.", note: { motive: "Victim. The necklace was her grandmother's." } },
      { tags: WHY, intent: "why", truth: "That is where my jewellery is kept. Please, detective. That necklace was my grandmother's last gift to me." },
    ],
    react: {
      c_box: { text: "That is the box! The lid is cut? No guest could have done that. It takes a professional.", mood: "nervous", susp: 0 },
      c_print: { text: "A fingerprint on my safe? Then somebody touched it who was not supposed to.", mood: "nervous", susp: 0 },
    },
    idle: ["Please find it. I cannot get married without Dadi's necklace.", "I do not know anything else. Please keep looking."],
    fallbackReact: "I do not know what that has to do with my necklace.",
  },
  vikram: {
    persona: "A confident groom trying to stay composed. Proud, slightly irritated that his watch vanished too. Speaks formally.",
    topics: [
      { tags: WHERE, intent: "where", truth: "On the stage taking blessings from nine-thirty to ten-fifteen. A hundred relatives saw me. And my watch is gone too!", note: { alibi: "On stage from 9:30 to 10:15, in front of the whole family." } },
      { tags: WHO, intent: "who", truth: "Kabir stood beside me, until he vanished for ten minutes. Typical Kabir.", note: { motive: "Victim. His watch has also disappeared." } },
      { tags: WHY, intent: "why", truth: "I have not gone near the VIP room all night. I have been smiling for photographs." },
    ],
    react: { s_prank: { text: "That idiot! My watch was a PRANK? I will deal with him after the pheras.", mood: "calm", susp: 0 } },
    idle: ["Find the thief quietly. I do not want a scene at my own wedding.", "I trust my family. It must be an outsider."],
    fallbackReact: "I do not see what that has to do with me.",
  },
  rohan: {
    persona: "The bride's younger brother. Edgy, sweaty, constantly checking his phone. Defensive, then desperate when pushed. Not a thief, but hiding gambling debts.",
    topics: [
      { tags: WHERE, intent: "where", lie: "I was in the hall the whole time, dancing with everyone. Why are you looking at me like that?", truth: "Fine! I was out in the parking area. I owe a loan shark eight lakh rupees and he turned up at the wedding. I was begging for more time. I swear I never touched the necklace.", cracks: 2, grants: "s_rohan", note: { alibi: "Claimed to be dancing in the hall. Actually in the parking area with a loan shark." } },
      { tags: WHO, intent: "who", lie: "Just family. Nobody special.", truth: "A man I owe money to. That is who. Not a thief, just a creditor.", cracks: 2, grants: "s_rohan", note: { motive: "Owes a loan shark ₹8 lakh." } },
      { tags: WHY, intent: "why", truth: "I was nowhere near the VIP room. I do not even know where the key is." },
    ],
    react: { c_cctv: { text: "That is not me! Why would you even think... okay, I take calls outside, but I never went into any office.", mood: "nervous", susp: 8 } },
    idle: ["I need some air. Can we do this later?", "I have told you everything."],
    fallbackReact: "Why are you showing me that? I did nothing.",
  },
  meera: {
    persona: "The impeccably polished wedding planner. Sharp, quick, charming. Controls every conversation. She is the mastermind behind the thefts and will deflect, redirect and lie smoothly. Never confesses outright, but slips visibly when hard evidence is presented.",
    topics: [
      { tags: WHERE, intent: "where", lie: "I have been in the hall coordinating the baraat entry since nine, running between the stage and the kitchen. Ask anyone.", truth: "Alright. I did step into the management office around five to ten to fetch the guest list. That is all I did.", truthIf: ["c_cctv"], guilty: true, note: { alibi: "Says she coordinated in the hall. CCTV shows her entering the office at 9:55." } },
      { tags: WHO, intent: "who", lie: "Vendors, family, the caterers. A wedding has a thousand people. I could not list them all.", truth: "I hired Mr. Sethi as the jewellery vendor. That is a professional relationship and nothing more.", truthIf: ["c_calls"], guilty: true },
      { tags: WHY, intent: "why", lie: "The VIP room? I only passed the corridor to check the lights. I hold a master key because it is my job.", truth: "Yes, I have the master key. A planner needs every door. That does not make me a thief.", truthIf: ["c_cctv", "c_cash"], guilty: true, note: { motive: "Holds a master key. Unexplained money pressure." } },
    ],
    react: {
      c_cctv: { text: "That footage... that was me fetching the guest list. Nothing more. Are you accusing the person who built this wedding?", mood: "cornered", susp: 25 },
      c_cash: { text: "That is a company bag. We carry vendor payments in them. Anyone could have picked one up.", mood: "cornered", susp: 20 },
      c_note: { text: "An 'M'? There are fifty people here with an M. Mine is Meera, so I will take that as a cheap accusation.", mood: "nervous", susp: 12 },
      c_calls: { text: "Those are private business calls with a vendor. This is... irrelevant.", mood: "cornered", susp: 30 },
      s_ramu: { text: "Ramu is a nervous boy who says whatever comes into his head. I tipped him for good service. Nothing more.", mood: "cornered", susp: 20 },
      s_guard: { text: "My SUV parks at the back gate every night. Is that now a crime?", mood: "cornered", susp: 20 },
    },
    idle: ["I am working with the police. I want this sorted before the pheras.", "Please keep the guests calm. Anything else you need, ask me."],
    fallbackReact: "I am afraid I do not recognise that.",
  },
  zed: {
    persona: "A laid-back DJ in headphones. Talks in music metaphors, speaks fast, helpful, a bit cheeky. Honest witness who noticed a power flicker.",
    topics: [
      { tags: WHERE, intent: "where", truth: "Behind my console, all night. At nine fifty-two, the mains tripped from somewhere in the west corridor. Twenty seconds of blackout. Somebody was messing with the fuse board.", note: { alibi: "Behind the DJ console. Noticed a power trip from the west corridor at 9:52." } },
      { tags: WHO, intent: "who", truth: "Ramu kept begging me to play Tamma Tamma. And Kabir tried to take my mic. Nobody sneaky." },
      { tags: WHY, intent: "why", truth: "I do not go near the VIP room, bro. The only reason I leave this booth is chai.", note: { motive: "Streams the party without permission. A minor thing." } },
    ],
    react: { c_foot: { text: "Loafers in the west corridor? That is where the fuse board is. Someone with fancy shoes cut the lights.", mood: "calm", susp: 0 } },
    idle: ["Want a song request? Ha! Sorry. Mood killer.", "I am just here for the beats."],
    fallbackReact: "No clue, boss. Not my department.",
  },
  bahadur: {
    persona: "Gruff retired army guard, blunt and proud. Hates admitting mistakes. Left his post briefly and is ashamed. Speaks short, direct sentences.",
    topics: [
      { tags: WHERE, intent: "where", lie: "I did not move from my post at the forecourt, sir. Not for a moment.", truth: "Alright. I left my post for ten minutes to smoke behind the east wing. At ten-oh-five I saw a white SUV idling at the back gate. The planner madam's company car. I thought nothing of it.", truthIf: ["c_foot", "c_cctv", "c_cash"], cracks: 3, grants: "s_guard", note: { alibi: "Claims he never left his post. Actually left for a smoke and saw a white SUV at the back gate." } },
      { tags: WHO, intent: "who", lie: "Only guests, sir. I check every invitation.", truth: "I saw Madam Meera's driver at the back gate. That is all. I do not know why he was there.", truthIf: ["c_foot", "c_cctv", "c_cash"], cracks: 3, grants: "s_guard" },
      { tags: WHY, intent: "why", truth: "I do not guard the VIP room. That is the planner's department. I watch the gate." },
    ],
    react: {
      c_foot: { text: "Hmm. Loafer prints at the back door. I should have checked it. That was where I stepped away. Fine, I will say it.", mood: "nervous", grants: "s_guard", susp: 5 },
      c_cctv: { text: "That is Madam Meera. So she was not in the hall at that time. I did see her car at the back gate later.", mood: "nervous", grants: "s_guard", susp: 5 },
    },
    idle: ["Sir, I have a gate to watch.", "Nothing else to report."],
    fallbackReact: "Not my area, sir.",
  },
  kabir: {
    persona: "The groom's loud, goofy best friend who treats everything as a joke. Cracks quickly. Prankster who took the groom's watch for fun.",
    topics: [
      { tags: WHERE, intent: "where", lie: "With Vikram all night, bro! We were practically glued together.", truth: "Okay okay! I took Vikram's watch as a prank. It has been in my pocket the whole time. I did not steal the necklace, I swear!", cracks: 2, grants: "s_prank", note: { alibi: "Said he was with the groom. Actually pranking him with the watch." } },
      { tags: WHO, intent: "who", truth: "Everybody! I know everyone. I even saw Tanya taking pictures near the west corridor at some point." , note: { motive: "Prankster. Hid the groom's watch as a joke." } },
      { tags: WHY, intent: "why", truth: "VIP room? I am not VIP enough, yaar. I stay on the dance floor." },
    ],
    react: { c_note: { text: "'M'? Not me. My name is Kabir. Maybe 'Maharaj'. Ha! Sorry, wrong time.", mood: "nervous", susp: 3 } },
    idle: ["Come on, dance with us!", "I am only here for the jalebi."],
    fallbackReact: "No idea, bhai. Looks serious.",
  },
  tanya: {
    persona: "A sharp-eyed photographer who notices details. Professional, observant, straightforward. Her camera has timestamps and she is proud of her work.",
    topics: [
      { tags: WHERE, intent: "where", truth: "Shooting all over the hall. At nine forty-six I was shooting the west corridor entrance when Mr. Sethi hurried out carrying his jewellery case. He looked right at my lens and did not smile.", grants: "s_tanya", note: { alibi: "Photographing the hall. Photographed Sethi leaving the west corridor at 9:46." } },
      { tags: WHO, intent: "who", truth: "Mr. Sethi, hurrying with that case. Bahadur, smoking behind the east wing when he should not have. Everyone else was just guests.", grants: "s_tanya" },
      { tags: WHY, intent: "why", truth: "I was near the corridor for a wide shot of the arches. I did not go into the VIP room." },
    ],
    react: { c_foot: { text: "Loafers in the corridor, yes. Mr. Sethi wears polished tan loafers. I noticed them in my photograph.", mood: "calm", grants: "s_tanya", susp: 0 } },
    idle: ["Let me show you the timestamps, detective.", "I just document what I see."],
    fallbackReact: "I would have to check my frames.",
  },
  sethi: {
    persona: "The insurer's polite, polished jewellery manager. Soft-spoken, oily courtesy, always adjusting his cufflinks. He physically stole the necklace and will lie calmly, but fidgets and gets short when presented with physical evidence.",
    topics: [
      { tags: WHERE, intent: "where", lie: "At my display counter in the east wing the whole evening. My assistants will confirm it. I never left my duty.", truth: "I... stepped out for a few minutes to check the safe, as the insurer's representative. I have a duplicate key. That is entirely within my role.", truthIf: ["c_print", "c_foot", "c_box", "s_tanya", "c_calls"], guilty: true, note: { alibi: "Says he was at his counter. Evidence puts him in the west corridor and VIP room." } },
      { tags: WHO, intent: "who", lie: "Only clients and family. A very routine evening.", truth: "I speak with the planner often. She hired me. That is all.", truthIf: ["c_calls", "s_tanya"], guilty: true },
      { tags: WHY, intent: "why", lie: "The VIP room? I was never there. A mere vendor does not enter family rooms.", truth: "Fine. As the insurer's man I had to confirm the necklace was secure. I looked inside, and it was gone.", truthIf: ["c_print", "c_box", "c_foot"], guilty: true, note: { motive: "Insurer's rep with a duplicate VIP key. Financial pressure unknown." } },
    ],
    react: {
      c_print: { text: "That print... could be anyone's. I handle jewellery daily; naturally traces remain. Surely you understand.", mood: "cornered", susp: 25 },
      c_box: { text: "A cut lid? A professional's work, perhaps. But I was nowhere near it.", mood: "cornered", susp: 20 },
      c_foot: { text: "Many people wear loafers, detective. Is that your evidence?", mood: "nervous", susp: 18 },
      s_tanya: { text: "She is mistaken. Photographs lie. The light was dim.", mood: "cornered", susp: 25 },
      c_calls: { text: "Where did you get that phone? That is... that is private! Give it back!", mood: "cornered", susp: 35 },
      c_key: { text: "A key? Many keys fit many doors. I have never seen that one.", mood: "nervous", susp: 15 },
    },
    idle: ["Is there anything else I can assist with, detective?", "I am simply here to protect the family's valuables."],
    fallbackReact: "I fail to see the relevance.",
  },
  ramu: {
    persona: "A nervous young waiter, fidgeting with his tray. Scared of losing his job. Cracks easily. Was paid by the planner to leave a door open.",
    topics: [
      { tags: WHERE, intent: "where", lie: "Serving food, sir, only serving food! Banquet to kitchen and back.", truth: "Madam Meera gave me two thousand rupees to leave the back service door open at nine-thirty. She said guests wanted to smoke. I did not think it was wrong!", cracks: 2, grants: "s_ramu", note: { alibi: "Says he only served food. Actually propped the back door open for the planner." } },
      { tags: WHO, intent: "who", lie: "Nobody, sir. Only guests, only trays.", truth: "Madam Meera told me not to tell anyone. She gave me the money herself.", cracks: 2, grants: "s_ramu" },
      { tags: WHY, intent: "why", lie: "I do not go there, sir. That area is not for waiters.", truth: "I only opened the back service door as I was told, sir. I never went into the VIP room.", cracks: 3, grants: "s_ramu", note: { motive: "Paid ₹2000 to leave a door open. Easily intimidated." } },
    ],
    react: {
      c_note: { text: "That note... 'door will be open'... Oh no. Madam Meera told me to open the door. I thought it was harmless!", mood: "cornered", grants: "s_ramu", susp: 10 },
      c_foot: { text: "I wear sandals, sir. See? Those loafer prints are not mine.", mood: "nervous", susp: 0 },
    },
    idle: ["Sir, please, may I serve you something?", "I only do what I am told."],
    fallbackReact: "I do not know, sir. Please do not tell my manager.",
  },
};

/* Evidence links the crime board accepts. kind=proof supports guilt; kind=herring explains an innocent. */
export const LINKS: { a: string; b: string; need: string[]; kind: "proof" | "herring"; text: string }[] = [
  { a: "sethi", b: "c_print", need: ["c_print"], kind: "proof", text: "Polish-stained print on the VIP safe: only a jeweller handles gold like this." },
  { a: "sethi", b: "c_box", need: ["c_box"], kind: "proof", text: "The lock was cut with a jeweller's blade: an insider's work." },
  { a: "sethi", b: "c_foot", need: ["c_foot"], kind: "proof", text: "Loafer prints from the corridor to the back door match his shoes." },
  { a: "sethi", b: "s_tanya", need: ["s_tanya"], kind: "proof", text: "Photographed leaving the corridor with his jewellery case at 9:46 PM." },
  { a: "sethi", b: "c_calls", need: ["c_calls"], kind: "proof", text: "His phone records show a call to 'M.K.' and a payment message." },
  { a: "sethi", b: "meera", need: ["c_calls"], kind: "proof", text: "'M.K.' is Meera Kapoor. Sethi worked for her." },
  { a: "meera", b: "c_cctv", need: ["c_cctv"], kind: "proof", text: "She entered the management office with a master key and a duffel bag at 9:55 PM." },
  { a: "meera", b: "c_cash", need: ["c_cash"], kind: "proof", text: "The empty bag carries her company's logo." },
  { a: "meera", b: "c_calls", need: ["c_calls"], kind: "proof", text: "'M.K.' is her. She paid Sethi 'half now, half after the baraat.'" },
  { a: "meera", b: "s_ramu", need: ["s_ramu"], kind: "proof", text: "She paid the waiter to leave the back door open." },
  { a: "meera", b: "s_guard", need: ["s_guard"], kind: "proof", text: "Her SUV waited at the back gate at 10:05 PM." },
  { a: "meera", b: "c_note", need: ["c_note"], kind: "proof", text: "'Door will be open... — M.' Matches the back-door arrangement." },
  { a: "rohan", b: "s_rohan", need: ["s_rohan"], kind: "herring", text: "His shady behaviour is explained by a loan shark. Not the thief." },
  { a: "kabir", b: "s_prank", need: ["s_prank"], kind: "herring", text: "The missing watch was only a prank." },
  { a: "ramu", b: "s_ramu", need: ["s_ramu"], kind: "herring", text: "He only did what he was told. Someone else gave the orders." },
  { a: "bahadur", b: "s_guard", need: ["s_guard"], kind: "herring", text: "He left his post but only saw the SUV. He is a witness." },
];

export function judge(npcId: string, evidence: string[]): { result: "good" | "secret" | "wrong" | "insufficient"; text: string } {
  const has = (id: string) => evidence.includes(id);
  if (npcId === "sethi") {
    const n = ["c_print", "c_foot", "c_box", "s_tanya", "c_calls"].filter(has).length;
    if (n >= 2) return { result: "good", text: "" };
    return { result: "insufficient", text: "Sethi smiles. 'Do you have anything that proves it, detective?' You need at least two solid pieces of evidence linked to him." };
  }
  if (npcId === "meera") {
    const ok = has("c_calls") && ["c_cctv", "c_cash", "s_ramu", "s_guard"].some(has);
    if (ok) return { result: "secret", text: "" };
    return { result: "insufficient", text: "Meera raises an eyebrow. 'You have a theory, not proof.' You need the phone records plus something that puts her at the scene." };
  }
  return { result: "wrong", text: "" };
}

/* ───────── answer engine ───────── */
const STOP = new Set(["the", "a", "an", "of", "to", "you", "your", "is", "it", "in", "on", "and", "that", "this", "me", "my", "did", "do", "i"]);
const toks = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t && !STOP.has(t));

function pickTopic(n: Npc, intent: Intent, q: string): Topic | null {
  if (intent === "where" || intent === "who" || intent === "why") return n.topics.find((t) => t.intent === intent) ?? null;
  const tk = new Set(toks(q));
  let best: Topic | null = null, score = 0;
  for (const t of n.topics) { const s = t.tags.filter((g) => tk.has(g)).length; if (s > score) { score = s; best = t; } }
  return best;
}

export function engineReply(npcId: string, intent: Intent, question: string, presented: string[], history: { q: string; intent: Intent }[]) {
  const n = NPC_DATA[npcId];
  if (!n) return null;
  // Presenting evidence
  if (presented.length) {
    for (const id of presented) {
      const r = n.react[id];
      if (r) return { line: r.text, mood: r.mood, grants: r.grants ? [r.grants] : [], susp: r.susp, truth: true, note: undefined as Topic["note"] };
    }
    // Maybe the evidence unlocks a topic's truth
    const t = n.topics.find((x) => x.truthIf?.some((e) => presented.includes(e)));
    if (t) return { line: t.truth, mood: "cornered" as Mood, grants: t.grants ? [t.grants] : [], susp: t.guilty ? 25 : 8, truth: true, note: t.note };
    return { line: n.fallbackReact, mood: "calm" as Mood, grants: [] as string[], susp: 0, truth: false, note: undefined };
  }
  const t = pickTopic(n, intent, question);
  if (!t) return { line: n.idle[Math.floor(Math.random() * n.idle.length)], mood: "calm" as Mood, grants: [] as string[], susp: 0, truth: false, note: undefined };
  const repeats = history.filter((h) => pickTopic(n, h.intent, h.q) === t).length;
  const crack = t.cracks !== undefined && repeats >= t.cracks - 1;
  if (!t.lie || crack) return { line: t.truth, mood: (crack ? "nervous" : "calm") as Mood, grants: t.grants ? [t.grants] : [], susp: crack ? 8 : 0, truth: true, note: t.note };
  const mood: Mood = repeats >= 2 ? "cornered" : repeats >= 1 ? "nervous" : "calm";
  return { line: t.lie, mood, grants: [] as string[], susp: t.guilty ? 6 : 4, truth: false, note: undefined };
}

/* ───────── optional Claude paraphrase (adds voice, never adds facts) ───────── */
export async function paraphrase(npcId: string, name: string, role: string, line: string, mood: Mood, question: string): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  const n = NPC_DATA[npcId];
  if (!key || !n) return null;
  const system = `You voice ${name}, ${role}, in an Indian wedding detective game. Persona: ${n.persona}
The detective asked: "${question}"
The game has decided what ${name} says. The content is: "${line}"
Mood: ${mood}.
Rewrite it in ${name}'s own voice in 1 to 3 short spoken sentences (Indian English, a little Hinglish is fine, spoken style, no stage directions, no emojis). Keep EXACTLY the same facts, names, numbers and the same level of honesty. Never add new facts, never confess, never name a thief. Output only the spoken words.`;
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5", max_tokens: 200, ...(/haiku/i.test(process.env.ANTHROPIC_MODEL || "haiku") ? { thinking: { type: "disabled" } } : {}), system, messages: [{ role: "user", content: question }] }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: string = ((Array.isArray(data?.content) ? data.content : []).filter((b: any) => b?.type === "text").map((b: any) => b.text).join("")).trim().replace(/^["']|["']$/g, "");
    return text && text.length < 500 ? text : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
