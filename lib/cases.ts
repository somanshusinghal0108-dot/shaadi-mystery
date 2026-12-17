// SERVER-ONLY case files (the RAG source of truth). Never import this from a client component.
// The thief's identity lives here and is never sent to the browser.

export type Look = {
  g: "m" | "f";
  skin: string;
  hair: string;
  style: "short" | "bun" | "long" | "bald" | "turban" | "slick" | "braid" | "cap";
  beard?: "mustache" | "full" | "none";
  glasses?: boolean;
  outfit: string;
  outfit2: string;
  bindi?: boolean;
  jewelry?: boolean;
  dupatta?: string;
  turban?: string;
};

export type Fact = {
  id: string;
  tags: string[];
  say: string; // what the suspect would say (already the LIE for liars)
  time?: number[]; // 24h decimals, e.g. 21.25 = 9:15 PM
  clue?: string;
  lie?: boolean; // this statement is false (cover story / secret)
  slip?: boolean; // a truth that leaks only under pressure
  pressNeeded?: number; // pressure count required before a slip may surface
};

export type Suspect = {
  id: string;
  name: string;
  role: string;
  emoji: string;
  blurb: string;
  look: Look;
  voice: string;
  persona: string;
  kind: "innocent" | "secret" | "thief" | "helper";
  truth?: string; // what really happened (only given to guilty/secret characters)
  openers: string[];
  deflect: string[];
  pressed: string[];
  unknown: string[];
  suggested: string[];
  facts: Fact[];
};

export type Clue = { id: string; text: string; proof?: boolean };

export type Case = {
  id: number;
  title: string;
  occasion: string;
  venue: string;
  stolen: string;
  scene: string;
  when: string;
  timeLabel: string;
  timeHour: number;
  questionLimit: number;
  twist: string;
  thiefId: string;
  helperId?: string;
  suspects: Suspect[];
  clues: Clue[];
  hints: string[];
  explanation: string;
  helperMessage?: string;
};

export const CASES: Case[] = [
  /* ───────────────────────── CASE 1 ───────────────────────── */
  {
    id: 1,
    title: "The Missing Necklace",
    occasion: "Mehendi Night",
    venue: "Malhotra Haveli, Jaipur",
    stolen: "Dadi's 100-year-old polki “Rani Haar”",
    scene:
      "Mehendi night at the Malhotra Haveli. At 8:30 PM Dadi locked her priceless polki Rani Haar in the bride's almirah, second floor. At 9:15 PM the almirah stood open and the necklace was gone. The haveli is full of relatives, and one of them is lying to your face.",
    when: "Between 8:30 and 9:15 PM",
    timeLabel: "9 PM",
    timeHour: 21,
    questionLimit: 15,
    twist: "Only the thief lies.",
    thiefId: "pinky",
    clues: [
      { id: "c1a", text: "The Rani Haar was last seen in the bride's 2nd-floor almirah at 8:30 PM. The room was unlocked; its key hangs on a hook by the stairs." },
      { id: "c1b", text: "A fresh, sticky henna smudge was found on the almirah handle.", proof: true },
      { id: "c1c", text: "Gopal saw Pinky at the back staircase around 8:50 PM, asking for water with a straw, then heading upstairs.", proof: true },
      { id: "c1d", text: "The mehendi artist Sunita took a chai break from ~8:40 to ~9:10 PM, so nobody was watching who sat in the chair.", proof: true },
      { id: "c1e", text: "Chachaji was in the 2nd-floor corridor near the bride's room at ~8:45 PM, fetching his knee balm." },
      { id: "c1f", text: "Gopal carried a large bag of mithai boxes out of the kitchen around 9:00 PM." },
    ],
    hints: [
      "Physical evidence beats words. Look closely at what was left on the almirah.",
      "If Pinky's alibi were true, she could never have left her chair. Check the mehendi artist's break and who saw Pinky on the move.",
      "Whose hands were wet with henna tonight, and who has no henna at all?",
    ],
    explanation:
      "Pinky slipped away during Sunita's chai break (8:40-9:10), climbed the back stairs holding a glass with a straw because her hands were wet with henna, opened the almirah and left a henna smudge on the handle. Her “I never left the chair” alibi collapsed.",
    suspects: [
      {
        id: "chachaji",
        name: "Chachaji",
        role: "Bride's uncle, 62",
        emoji: "👴",
        blurb: "Booming voice, bad knees, and an opinion on everything.",
        look: { g: "m", skin: "#c58c5c", hair: "#d9d9d9", style: "bald", beard: "mustache", glasses: true, outfit: "#f2e3c2", outfit2: "#c9962b", jewelry: false },
        voice: "Grumpy, loud, affectionate. Says 'Arre beta', 'Hmph', 'in my time'. Complains about knees and sugar-free mithai.",
        persona: "A proud old uncle who loves the family and hates being suspected. He is honest to a fault.",
        kind: "innocent",
        openers: ["Arre beta.", "Hmph.", "Listen, beta.", "Haan haan.", "Dekho."],
        deflect: ["Arre, what nonsense is this, beta? I am a family man!", "Hmph! Ask me something sensible, beta."],
        pressed: ["Are you doubting ME? Chachaji? Haan?! I have nothing to hide, beta!", "Hmph. Say it to my face then: I did nothing. Ask anyone!"],
        unknown: ["Arre, that I don't know, beta. My knees hurt, my head is full of shaadi planning.", "No idea, beta. Ask someone younger, I notice only the mithai."],
        suggested: ["Did you notice anything on the almirah?", "Tell me about Pinky and the mehendi chair."],
        facts: [
          { id: "ch1", tags: ["where", "alibi", "kahan", "time", "doing", "corridor", "upstairs", "knee", "balm"], time: [20.5, 20.75, 21], say: "Me? I went up to the second-floor corridor around 8:45, to fetch my knee balm from my room. That is all, beta! Don't look at me like that.", clue: "c1e" },
          { id: "ch2", tags: ["almirah", "handle", "smudge", "mark", "found", "saw", "notice", "door", "open", "henna", "stain", "evidence", "physical", "see"], say: "When we opened the almirah, I noticed a brownish-orange smudge on the handle, fresh and sticky. Henna, I am sure. I have seen enough of it in my life.", clue: "c1b" },
          { id: "ch3", tags: ["necklace", "haar", "last", "key", "lock", "locked", "room", "bride", "dadi", "stolen", "gone"], say: "Dadi locked the Rani Haar in the almirah at 8:30. But the room door? Open, beta. The key hangs on a hook by the stairs, and who thought anything would happen at a family function?", clue: "c1a" },
          { id: "ch4", tags: ["pinky", "cousin", "mehendi", "artist", "sunita", "chair", "break", "chai", "saw", "see", "mehndi"], time: [20.67, 21], say: "Pinky? Glued to that mehendi chair since 8:15, shouting for everyone. Though that mehendi-wali girl Sunita went off for chai and khana at about 8:40 and came back only after nine. I noticed because Pinky was calling for her.", clue: "c1d" },
          { id: "ch5", tags: ["hands", "henna", "mehendi", "mehndi", "apply", "applied"], say: "Mehendi? Hah! That is for brides and ladies. I haven't applied one dot of it, ask anyone.", },
          { id: "ch6", tags: ["gopal", "caterer", "halwai", "kitchen"], say: "Gopal? Sensible man. Makes the best jalebi in Jaipur. Earlier he was fussing about hot water for me near the stairs." },
          { id: "ch7", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor"], say: "I don't accuse without proof, beta. But think: who could slip upstairs, unseen, during the mehendi? Someone nobody was watching." },
          { id: "ch8", tags: ["money", "debt", "loan", "paise", "cash", "afford"], say: "Money? I have my pension and my pride, beta. That is all I need." },
        ],
      },
      {
        id: "pinky",
        name: "Pinky",
        role: "Cousin sister, 24",
        emoji: "💃",
        blurb: "Instagram-famous (to her 900 followers). Dramatic and fast-talking.",
        look: { g: "f", skin: "#d9a074", hair: "#2a1a14", style: "long", outfit: "#e8368f", outfit2: "#f6c453", bindi: true, jewelry: true, dupatta: "#ff9f1c" },
        voice: "Gen-Z, dramatic. 'OMG', 'literally', 'babe', 'yaar', 'iconic'. Talks fast, uses emojis in spirit but not literally.",
        persona: "Charming, a little vain, uses humour and drama to dodge. Gets defensive and chatty when cornered.",
        kind: "thief",
        truth:
          "You took the Rani Haar. You slipped away from the mehendi chair when Sunita the artist went for chai (8:40-9:10), went up the back stairs holding a glass with a straw from Gopal (your hands were wet with henna), opened the almirah with a henna-stained hand and took the necklace. You need money for an influencer course and a Dubai trip. You were NOT in the chair the whole time.",
        openers: ["OMG.", "Okay literally.", "Babe.", "Yaar.", "Wait, what?"],
        deflect: ["Excuse me?! I'm the BRIDE'S COUSIN, I would literally never. Next question, please!", "Haha, ok detective. Not my vibe. Ask something else?"],
        pressed: ["Wow. Wow! You think I did it? I'm literally sitting here with henna all over, babe!", "That's SO offensive, yaar. Ask anyone, I never left that chair!"],
        unknown: ["Honestly, no idea, babe. I was so busy with my henna design.", "I didn't notice that, yaar. Too much going on!"],
        suggested: ["Are you sure you never left the chair?", "Did you ask anyone for water?"],
        facts: [
          { id: "pk1", tags: ["where", "alibi", "kahan", "time", "doing", "chair", "mehendi", "mehndi", "sat", "stay", "left", "leave", "move", "hands"], time: [20.25, 20.5, 20.75, 21, 21.25, 21.5], lie: true, say: "I was on the mehendi chair from 8:15 till like 9:30, babe. Both hands covered in henna, I literally couldn't scratch my nose! Ask Sunita didi." },
          { id: "pk2", tags: ["phone", "instagram", "reel", "story", "post", "hold", "hands", "henna"], lie: true, say: "My hands were totally stuck! I couldn't even hold my phone, I had to ask Riya to post my story." },
          { id: "pk3", tags: ["artist", "sunita", "break", "chai", "mehendiwali", "mehendi-wali", "alone", "witness", "saw", "see"], time: [20.67, 21], lie: true, say: "Sunita didi? She was there... mostly. Okay maybe she went for chai for like two minutes? I wasn't counting, I was busy being a masterpiece." },
          { id: "pk4", tags: ["necklace", "haar", "dadi", "jewellery", "jewelry", "stolen", "gone", "almirah", "room", "upstairs", "bride", "key"], lie: true, say: "Such a tragedy! That haar is literally iconic. I never even went near that room, I was downstairs the whole time!" },
          { id: "pk5", tags: ["smudge", "handle", "henna", "stain", "mark", "evidence", "almirah"], lie: true, say: "A smudge? Babe, everyone's been touching everything. Half the haveli has mehendi on it tonight!" },
          { id: "pk6", tags: ["chachaji", "uncle", "corridor", "knee", "upstairs"], lie: true, say: "Chachaji was upstairs near the room around then, I'm just saying. Suspicious much? Not that I'd ever say that." },
          { id: "pk7", tags: ["gopal", "caterer", "halwai", "kitchen", "bag", "boxes"], say: "Gopal bhaiya? He was running around with huge bags and boxes, ask HIM where they were going!" },
          { id: "pk8", tags: ["money", "debt", "loan", "paise", "cash", "dubai", "trip", "course", "afford", "need"], say: "Money? Why would I need money? Okay, my Dubai trip savings are fine, thank you very much. Papa's paying for my influencer course anyway." },
          { id: "pk9", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor"], say: "If you ask me, someone with access upstairs. Like, who goes to the second floor during a mehendi? Chachaji, hello?" },
          { id: "pk11", lie: true, tags: ["water", "stairs", "back", "kitchen", "thirsty", "drink", "straw", "glass", "dupatta"], say: "Water? Riya brought me some, babe. I never moved from that chair, I swear on my follower count!" },
          { id: "pk10", slip: true, pressNeeded: 2, tags: ["water", "stairs", "back", "kitchen", "thirsty", "drink", "straw", "glass", "dupatta", "left", "leave", "chair", "moved", "left the chair", "gopal"], clue: "c1c", say: "Oh. Um, ya, I came down once, to the back stairs, for water. I couldn't hold a glass, so Gopal bhaiya gave me a straw. Two minutes, that's it!" },
        ],
      },
      {
        id: "gopal",
        name: "Gopal",
        role: "Caterer (Halwai)",
        emoji: "👨‍🍳",
        blurb: "Humble and hard-working. His jalebis are legendary.",
        look: { g: "m", skin: "#b9784a", hair: "#2a1a14", style: "cap", beard: "mustache", outfit: "#f4f0e6", outfit2: "#ff9f1c" },
        voice: "Humble, polite, hurried. Says 'ji', 'sahab', 'madam ji'. Always thinking of food and quantity.",
        persona: "A hard-working halwai worried about his reputation. Honest and nervous about being blamed.",
        kind: "innocent",
        openers: ["Ji sahab.", "Dekhiye ji.", "Haan ji.", "Sach bolun toh.", "Sahab."],
        deflect: ["Ji? I only know besan and ghee, sahab!", "Sahab, kitchen ke bahar ki baat mujhe nahi pata."],
        pressed: ["Sahab, I have fed this family for twenty years, never a thing missing!", "Ji, please, ask anyone. My hands only fry jalebi!"],
        unknown: ["Ji, I don't know about that, sahab. Kitchen mein busy tha.", "Nahi ji, I didn't see that."],
        suggested: ["What was in the bag you carried at 9?", "Did Pinky come to the kitchen?"],
        facts: [
          { id: "gp1", tags: ["where", "alibi", "kahan", "time", "doing", "kitchen", "bag", "box", "boxes", "carry", "carried", "car", "mithai"], time: [20, 20.5, 21], say: "I was in the kitchen tent frying jalebis from 8. At about 9:00 I carried two big mithai boxes out to the car, for Dadi's pooja tomorrow. That's why I had the big bag. The helpers will tell you.", clue: "c1f" },
          { id: "gp2", tags: ["pinky", "water", "straw", "stairs", "back", "saw", "see", "glass", "drink", "thirsty", "left", "chair", "mehendi", "dupatta"], time: [20.75, 20.83, 21], say: "Pinky didi? Haan ji! Around 8:50 she came to the back stairs by my kitchen, said her throat was dry. Wet mehendi on both hands, shining, so she couldn't hold a glass. I gave her a straw. She went up the back staircase toward the family rooms with it.", clue: "c1c" },
          { id: "gp3", tags: ["necklace", "haar", "stolen", "gone", "almirah", "room", "upstairs", "dadi"], say: "Ji, I know nothing about any necklace. My hands only know besan and ghee, sahab." },
          { id: "gp4", tags: ["chachaji", "uncle", "knee", "corridor", "balm", "hot", "water"], say: "Chachaji was grumbling about his knee near the stairs earlier, around 8:45, asking for hot water." },
          { id: "gp5", tags: ["hands", "henna", "mehendi", "mehndi", "smudge", "handle"], say: "The only henna I saw tonight was on the ladies at the mehendi corner, ji. Pinky didi's was freshest, still wet." },
          { id: "gp6", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting"], say: "Sahab, who am I to say? But someone who walks the back stairs with a straw and wet hands... is easy to remember." },
          { id: "gp7", tags: ["money", "debt", "loan", "paise", "cash", "payment"], say: "Money? The Malhotras pay me on time, ji. No problem at all." },
        ],
      },
    ],
  },

  /* ───────────────────────── CASE 2 ───────────────────────── */
  {
    id: 2,
    title: "The Vanishing Shagun Envelope",
    occasion: "Sangeet",
    venue: "Rangmahal Lawns, Udaipur",
    stolen: "Nanaji's ₹5,00,000 red shagun envelope",
    scene:
      "The sangeet is in full swing. At 9:30 PM Nanaji dropped his red shagun envelope with ₹5 lakh into the locked gift box beside the stage. At 10:15 PM the box is open and empty. It wasn't forced. Four people had a reason to be near it. One of them also has a secret that looks guilty, but isn't the crime.",
    when: "Between 9:30 and 10:15 PM",
    timeLabel: "10 PM",
    timeHour: 22,
    questionLimit: 12,
    twist: "One innocent guest hides a small secret that makes them look guilty.",
    thiefId: "vicky",
    clues: [
      { id: "c2a", text: "The gift box was NOT forced. It was opened with its key, and the only key was in the groom's sherwani jacket pocket." },
      { id: "c2b", text: "At ~9:55 PM the groom handed his jacket (with the key) to Vicky before running to the dance floor.", proof: true },
      { id: "c2c", text: "Rocky's footage of the dance floor from 10:00 to 10:10 PM shows the groom and friends, but Vicky is not in a single frame.", proof: true },
      { id: "c2d", text: "Kamla Bua saw Vicky in the lobby near 10:05 PM, whispering angrily on the phone about 'paisa' and a 'deadline'.", proof: true },
      { id: "c2e", text: "DJ Bunty's console was empty from about 10:00 to 10:10 PM while a pre-loaded playlist ran." },
      { id: "c2f", text: "Nobody touched the gift box between 9:30 and ~9:58 PM per Rocky's camera; it was found open after 10:12." },
      { id: "c2g", text: "Vicky has money trouble: he's into betting apps and owes people." },
    ],
    hints: [
      "The box wasn't forced. Who could have a key?",
      "Find out who handled the groom's jacket, then check that person's alibi against Rocky's camera.",
      "Bunty's missing minutes are a red herring: his secret is much smaller than a theft.",
    ],
    explanation:
      "Vicky took the groom's jacket at 9:55 (the gift-box key was in its pocket), slipped out of the dance floor, took a heated call in the lobby about his betting debts, opened the box and pocketed the envelope. Rocky's footage proves he never danced where he claimed. DJ Bunty was only hiding a double-booked wedding gig.",
    suspects: [
      {
        id: "kamla",
        name: "Kamla Bua",
        role: "Groom's aunt, 58",
        emoji: "👵",
        blurb: "Knows every rishta in Rajasthan and every secret in the family.",
        look: { g: "f", skin: "#c58c5c", hair: "#5a5a5a", style: "bun", glasses: true, outfit: "#7b2cbf", outfit2: "#f6c453", bindi: true, jewelry: true, dupatta: "#e8368f" },
        voice: "Gossipy, motherly, dramatic. 'Hai Ram', 'arre beta', 'tauba'. Loves to tell what she saw and what she thinks.",
        persona: "The family news channel. Observant and talkative. Always honest, but sometimes dramatic in her suspicions.",
        kind: "innocent",
        openers: ["Hai Ram.", "Arre beta.", "Tauba tauba.", "Sun na.", "Dekh beta."],
        deflect: ["Hai Ram! You think I'd steal from my own family?!", "Tauba! Ask me something sensible, beta!"],
        pressed: ["Hai Ram, MEIN?! I've kept this family's secrets for 30 years, beta, not stolen from it!", "Tauba tauba! Ask anyone, I only gossip, I never steal!"],
        unknown: ["Arre, that I didn't see, beta. Too many people, too much noise.", "Hai Ram, I don't know that, beta."],
        suggested: ["How was the box opened?", "Did you see Vicky anywhere?"],
        facts: [
          { id: "kb1", tags: ["where", "alibi", "kahan", "time", "doing", "gift", "table", "box", "aarti", "thali", "lobby", "nimbu"], time: [21.5, 22, 22.17, 22.25], say: "I was minding the aarti thali near the gift table from 9:30. At about 10:03 I stepped to the lobby for nimbu paani, five minutes only. When I came back at 10:15, the box was open and the envelope gone. Hai Ram!" },
          { id: "kb2", tags: ["key", "lock", "locked", "broken", "force", "forced", "opened", "open", "how", "box", "gift"], say: "No one broke it, beta. The box was opened with the key, and that key lives in the dulha's jacket pocket. I saw the Sharma people put it there myself.", clue: "c2a" },
          { id: "kb3", tags: ["vicky", "lobby", "phone", "call", "saw", "see", "outside", "friend", "groom", "angry", "seen"], time: [22, 22.08, 22.17], say: "Vicky? When I went to the lobby around 10:05 I saw him on the phone, whispering angrily, something about 'paisa' and 'deadline'. I thought, these kids and their apps!", clue: "c2d" },
          { id: "kb4", tags: ["dj", "bunty", "console", "music", "song", "playlist", "missing", "empty"], say: "That DJ boy was missing for some time! I wanted 'Mehndi Laga Ke' and nobody was at the console. A playlist was just running by itself.", clue: "c2e" },
          { id: "kb5", tags: ["rocky", "photographer", "videographer", "camera", "video", "footage"], say: "Rocky? Always hiding behind that camera. Good boy, but arrogant about his 'frames'." },
          { id: "kb6", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting"], say: "I think that DJ is up to something, beta, I really do. But a mother's gut can also be wrong. Check who had the key." },
          { id: "kb7", tags: ["money", "debt", "loan", "paise", "cash", "betting", "app"], say: "Money? Nanaji put five lakh in that envelope! Who would not want it? But kids these days owe money to apps, beta. Hai Ram." },
        ],
      },
      {
        id: "bunty",
        name: "DJ Bunty",
        role: "Wedding DJ, 28",
        emoji: "🎧",
        blurb: "Flashy, loud, 'Oye hoye'. Claims he never leaves the console.",
        look: { g: "m", skin: "#b9784a", hair: "#111111", style: "slick", beard: "none", glasses: true, outfit: "#111827", outfit2: "#22d3ee", jewelry: true },
        voice: "Hyper, flashy, 'bro', 'bhai', 'oye hoye', 'drop the beat', mixes DJ slang.",
        persona: "A showman hiding a small professional secret. Lies about it at first, and confesses if pressed.",
        kind: "secret",
        truth: "You left the console from about 10:00 to 10:10 to take a call from another wedding party, because you double-booked yourself tonight. You pre-loaded a 10-minute playlist. You are NOT the thief, but you're embarrassed and don't want the Sharmas to find out.",
        openers: ["Oye hoye.", "Bro.", "Bhai.", "Listen.", "Okay okay."],
        deflect: ["Bro, I'm just here for the beats! Ask something else!", "Haha bhai, chill. I only handle sound, not steal!"],
        pressed: ["Bhai, mujhpe shak?! I've done 400 weddings without a single complaint!", "Bro, seriously? Ask anyone about my professionalism!"],
        unknown: ["Bro, I don't know that, I was busy with the mixing.", "No idea, bhai, my eyes are on the speakers."],
        suggested: ["Did you leave the console at any time?", "What was playing at 10?"],
        facts: [
          { id: "bn1", tags: ["where", "alibi", "kahan", "time", "doing", "console", "left", "leave", "away", "stay", "10", "break"], time: [21.5, 22, 22.17, 22.25], lie: true, say: "Bhai, I was glued to the console all night. Never left, not even for chai! A DJ never abandons his decks, bro." },
          { id: "bn2", tags: ["music", "song", "playlist", "tamma", "dance", "group", "friends", "floor", "start", "started", "10"], time: [22], say: "At 10:00 sharp the 'Tamma Tamma' group dance started. All the groom's friends were pulled onto the floor, bro." },
          { id: "bn3", tags: ["vicky", "friend", "groom", "friends", "dancing", "floor", "saw", "see"], say: "Vicky? Always the loudest on the floor at the start of any set. Tonight I was too busy with the decks to keep track of who exactly was where." },
          { id: "bn4", tags: ["gift", "box", "table", "key", "envelope", "shagun", "near", "stage"], say: "Gift table? Not my zone, bro. It's on the other side of the stage. I didn't see anyone go near it." },
          { id: "bn5", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting"], say: "Honestly? The people on that floor had no reason to... hmm. Maybe Rocky, always wandering with his camera? Just a guess, bro." },
          { id: "bn6", tags: ["money", "debt", "loan", "paise", "cash", "paid"], say: "Money? Bro, I'm paid in advance. Don't need an envelope." },
          { id: "bn7", slip: true, pressNeeded: 1, tags: ["left", "leave", "away", "console", "call", "phone", "break", "empty", "missing", "10", "stay", "alone", "truth", "playlist", "double"], clue: "c2e", say: "Okay okay, fine! At 10 I stepped out for ten minutes. A call from another wedding party, I double-booked, bro! Don't tell the Sharmas! I'd loaded a ten-minute playlist." },
        ],
      },
      {
        id: "rocky",
        name: "Rocky",
        role: "Wedding photographer",
        emoji: "📸",
        blurb: "Artsy and a little arrogant. His camera never blinks.",
        look: { g: "m", skin: "#c58c5c", hair: "#2b1b12", style: "short", beard: "full", glasses: false, outfit: "#1f2937", outfit2: "#9ca3af" },
        voice: "Artsy, a bit arrogant. 'Frames', 'golden hour', 'candid', 'composition'. Precise about times.",
        persona: "Proud of his camera. Honest and precise. Reports what the footage shows.",
        kind: "innocent",
        openers: ["Honestly.", "Listen.", "Look.", "To be precise.", "Fun fact."],
        deflect: ["I capture, I don't steal. Ask about the footage instead.", "Not my department. Ask me about the frames."],
        pressed: ["I've shot 200 weddings, and not once been accused. Check the footage yourself.", "Accuse the footage, not me. My camera has no motive."],
        unknown: ["That was out of frame, so no idea.", "Can't say, it wasn't in my lens."],
        suggested: ["What does your footage show at 10 PM?", "Did you see who handled the jacket?"],
        facts: [
          { id: "rk1", tags: ["where", "alibi", "kahan", "time", "doing", "camera", "platform", "stage", "battery", "left"], time: [21.5, 22, 22.17, 22.2], say: "I was on the stage-left platform with my camera from 9:30. I stepped away only at 10:12 to change a battery." },
          { id: "rk2", tags: ["footage", "video", "camera", "record", "recorded", "frame", "frames", "vicky", "dance", "floor", "saw", "see", "10", "clip", "shot"], time: [22, 22.08, 22.17], say: "My footage from 10:00 to 10:10 is all dance floor: groom, his friends, cousins. Funny thing: Vicky bhai, who is first on the floor at every function, isn't in a single frame.", clue: "c2c" },
          { id: "rk3", tags: ["jacket", "groom", "sherwani", "key", "hand", "handed", "gave", "hold", "held", "give", "dulha"], time: [21.9, 21.92, 22], say: "At 9:55 I have the groom handing his jacket to Vicky, laughing 'hold this, bhai', then running for the floor.", clue: "c2b" },
          { id: "rk4", tags: ["box", "gift", "lock", "shagun", "envelope", "locked", "table", "touch", "touched", "near", "opened", "open"], time: [21.5, 22, 22.2], say: "I framed the gift table every few minutes. From 9:30 to about 9:58 nobody touched the box. After 10:12 it was open.", clue: "c2f" },
          { id: "rk5", tags: ["dj", "bunty", "console", "music", "empty", "missing", "away", "playlist"], time: [22], say: "DJ Bunty's console is right next to my platform. Around 10:00 his seat was empty for a bit, with a playlist running.", clue: "c2e" },
          { id: "rk6", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting"], say: "I don't guess. I check footage. Watch who isn't where they claim to be." },
          { id: "rk7", tags: ["money", "debt", "loan", "paise", "cash"], say: "Money? I'm paid by the package, nothing to do with the envelope." },
        ],
      },
      {
        id: "vicky",
        name: "Vicky",
        role: "Groom's best friend, 26",
        emoji: "🧢",
        blurb: "College buddy of the groom. Chill, charming and loud.",
        look: { g: "m", skin: "#d9a074", hair: "#1a1a1a", style: "short", beard: "mustache", glasses: false, outfit: "#2563eb", outfit2: "#f6c453" },
        voice: "Cool bro. 'Bro', 'bhai', 'scene', 'chill', 'no worries'. Laughs things off, then gets defensive.",
        persona: "Confident, smooth talker. Lies casually and tries to turn suspicion onto the DJ. Slips when pressed.",
        kind: "thief",
        truth:
          "The groom gave you his jacket at 9:55 with the gift-box key in the pocket. You skipped the dance floor, took an angry call in the lobby with a lender about your betting-app debts, opened the box with the key at about 10:08 and took the envelope. You were NOT on the dance floor at 10:00.",
        openers: ["Bro.", "Bhai.", "Haha.", "Dekh.", "Chill bro."],
        deflect: ["Bro, seriously? I'm the groom's best friend, why would I?", "Haha, nice try detective. Next question?"],
        pressed: ["Bro, I can't believe you're asking me this. I'm the one who's been helping all night!", "Chill, bhai! Ask anyone, I was dancing, I was everywhere!"],
        unknown: ["No idea, bro. Too busy dancing.", "I didn't notice that, bhai."],
        suggested: ["Who held the groom's jacket?", "Why wasn't Rocky's footage showing you?"],
        facts: [
          { id: "vk1", tags: ["where", "alibi", "kahan", "time", "doing", "dance", "floor", "dancing", "front", "friends", "tamma", "10", "stay"], time: [21.9, 22, 22.08, 22.17], lie: true, say: "Bro, I was on the dance floor from 9:55 till the whole box thing, front row for Tamma Tamma, on the groom's shoulders. Everyone saw me!" },
          { id: "vk2", tags: ["lobby", "phone", "call", "outside", "stepped", "angry", "seen", "saw", "see"], time: [22, 22.08, 22.17], lie: true, say: "Lobby? Nope, never went. Okay maybe I stepped out for a sec to charge my phone... no wait, I didn't." },
          { id: "vk3", tags: ["footage", "video", "camera", "rocky", "frame", "frames", "record", "clip", "shot", "photographer"], lie: true, say: "Rocky's camera? He was shooting the stage and the couple. I was probably behind the crowd, bro. Doesn't mean anything." },
          { id: "vk4", tags: ["money", "debt", "loan", "paise", "cash", "bet", "betting", "app", "ipl", "owe", "afford", "need"], lie: true, say: "Money? Bro, I'm good! Everyone keeps asking about money tonight, it's weird." },
          { id: "vk5", tags: ["gift", "box", "key", "envelope", "shagun", "lock", "opened", "open", "forced", "table"], say: "The gift box? I didn't go near it, bro. Wasn't even my job." },
          { id: "vk6", tags: ["dj", "bunty", "console", "music", "empty", "missing", "away", "playlist", "suspect", "suspicious", "think", "guess", "thief", "chor", "strange"], say: "That DJ guy bailed on his console for like ten minutes, bro. Super sketchy, if you ask me." },
          { id: "vk10", lie: true, tags: ["jacket", "groom", "sherwani", "key", "hand", "handed", "gave", "hold", "held", "give", "dulha"], say: "Jacket? Bro, the groom was throwing stuff everywhere, no idea who held what. Why, what's the scene?" },
          { id: "vk7", slip: true, pressNeeded: 1, tags: ["jacket", "groom", "sherwani", "key", "hand", "handed", "gave", "hold", "held", "give", "dulha"], clue: "c2b", say: "Okay, ya, the groom handed me his jacket around 9:55, I just held it like a hanger boy. It's not a crime, bro!" },
          { id: "vk8", slip: true, pressNeeded: 2, tags: ["lobby", "phone", "call", "outside", "stepped", "angry", "seen", "saw", "bua", "where", "time"], clue: "c2d", say: "Fine, I took one call in the lobby, my cousin from Delhi. Super boring, bro. Was it ten minutes? Maybe a bit more." },
          { id: "vk9", slip: true, pressNeeded: 3, tags: ["money", "debt", "loan", "paise", "cash", "bet", "betting", "app", "ipl", "owe"], clue: "c2g", say: "Okay okay, I might have a small IPL betting thing going, nothing serious! A few people to pay back, that's all." },
        ],
      },
    ],
  },

  /* ───────────────────────── CASE 3 ───────────────────────── */
  {
    id: 3,
    title: "The Lost Wedding Ring",
    occasion: "Baraat",
    venue: "Shree Ram Marriage Garden, Jaipur",
    stolen: "The groom's ₹12 lakh solitaire wedding ring",
    scene:
      "The baraat is dancing toward the gate. At 6:45 PM the groom's solitaire ring box was tucked into the horse's saddle pouch. At 7:25 PM, at the milni, the pouch is open and the box is empty. This time the thief has a partner. Two people are lying, and they are covering for each other.",
    when: "Between 6:45 and 7:25 PM",
    timeLabel: "7 PM",
    timeHour: 19,
    questionLimit: 10,
    twist: "The thief has a helper, so two suspects lie and cover for each other.",
    thiefId: "kunal",
    helperId: "raju",
    clues: [
      { id: "c3a", text: "At the 7:25 PM milni the ring box was found open and empty in the horse's saddle pouch." },
      { id: "c3b", text: "Fufaji says nobody ever handed him a ring box. He carried only his own gift box.", proof: true },
      { id: "c3c", text: "The dhol started at ~7:05 PM, fifteen minutes before schedule, and everyone crowded around the dancing, leaving the horse unattended." },
      { id: "c3d", text: "Kapoor Aunty saw Kunal pressing folded notes into the dhol-wala's hand at ~7:00 PM.", proof: true },
      { id: "c3e", text: "Kapoor Aunty saw Kunal alone at the horse's saddle pouch at ~7:08 PM while everyone watched the dhol dance.", proof: true },
      { id: "c3f", text: "Fufaji carried a similar velvet box (a gift for the bride's father), easy to confuse with the ring box." },
      { id: "c3g", text: "Kunal's startup collapsed and he owes lenders a lot of money." },
      { id: "c3k", text: "Kunal says he handed the ring box to Fufaji at 7:00 PM because the horse was spooked." },
    ],
    hints: [
      "Two people are lying and covering for each other. Look for contradictions between their stories and the honest witnesses.",
      "The dhol started early. Who benefited from everyone looking the other way?",
      "Kunal says he gave the box to Fufaji. Ask Fufaji.",
    ],
    explanation:
      "Kunal, drowning in debt, paid Raju to start the dhol fifteen minutes early. While the crowd danced, Kunal took the ring from the saddle pouch, then framed Fufaji by claiming he'd handed him the box. Raju covered for him with a false schedule. Fufaji's denial and Kapoor Aunty's sightings exposed them.",
    helperMessage: "Raju helped, but he's not the mastermind. Who paid him, who took the ring, and whose story falls apart?",
    suspects: [
      {
        id: "pandit",
        name: "Pandit Shastri",
        role: "Family priest, 66",
        emoji: "🪔",
        blurb: "Calm and exact. Lives by the muhurat, never lies.",
        look: { g: "m", skin: "#c58c5c", hair: "#e5e5e5", style: "bald", beard: "full", glasses: false, outfit: "#ffffff", outfit2: "#ff9f1c", turban: "#ff9f1c" },
        voice: "Calm, precise, old-fashioned. 'Vatsa', 'Shubham', 'as per muhurat', 'by the grace of Ram'.",
        persona: "A priest who respects time and truth. He was at the gate with the pooja thali and noticed the schedule.",
        kind: "innocent",
        openers: ["Vatsa.", "Shubham.", "As per the muhurat.", "By Ram's grace.", "Listen, child."],
        deflect: ["Vatsa, I seek only blessings, not theft. Ask what is useful.", "Ram Ram. Ask something sensible, child."],
        pressed: ["Vatsa, forty years of pooja, and never once a stain on my name!", "Ram Ram! Doubt me if you must, but ask others and see."],
        unknown: ["That is beyond what I saw, vatsa.", "I do not know this, child. My eyes were on the muhurat."],
        suggested: ["When did the dhol start?", "Did you see the ring box?"],
        facts: [
          { id: "ps1", tags: ["where", "alibi", "kahan", "time", "doing", "gate", "thali", "samagri", "pooja", "milni"], time: [18.75, 19, 19.25, 19.42], say: "I stood at the gate with the pooja thali from 7:00, awaiting the milni at the muhurat of 7:30." },
          { id: "ps2", tags: ["dhol", "drum", "music", "started", "start", "early", "schedule", "time", "muhurat", "dance", "crowd", "band"], time: [19, 19.08, 19.33], say: "The dhol was scheduled for 7:20. But it began around 7:05, fifteen minutes early! The entire crowd rushed around the dancers, and the horse was left almost alone.", clue: "c3c" },
          { id: "ps3", tags: ["ring", "box", "found", "open", "empty", "pouch", "saddle", "horse", "milni", "stolen", "gone", "missing"], time: [19.42], say: "At the milni, 7:25, the groom's mother asked for the ring. The pouch was open and the velvet box empty. I was standing right there, vatsa.", clue: "c3a" },
          { id: "ps4", tags: ["kunal", "best", "man", "groom", "cousin", "friend", "saw", "see", "horse"], say: "Kunal? A lively boy. He was near the front when the dhol started. I cannot say more, vatsa." },
          { id: "ps5", tags: ["raju", "dhol", "dholi", "dhol-wala", "drummer", "told", "asked"], say: "The dhol-wala Raju started early, ahead of my schedule. I rebuked him. He just smiled and said he'd been asked to bring 'extra josh'." },
          { id: "ps6", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting"], say: "I cast no suspicion without proof, vatsa. But ask who gained from that early music." },
          { id: "ps7", tags: ["money", "debt", "loan", "paise", "cash", "dakshina"], say: "Dakshina is given openly, vatsa. Secret notes? I know nothing of them." },
        ],
      },
      {
        id: "fufaji",
        name: "Fufaji",
        role: "Bride's uncle (Fufa), 55",
        emoji: "🤵",
        blurb: "Pompous, fussy, forever adjusting his safa.",
        look: { g: "m", skin: "#c58c5c", hair: "#222222", style: "turban", beard: "mustache", glasses: true, outfit: "#7c3aed", outfit2: "#f6c453", turban: "#e8368f" },
        voice: "Pompous, fussy. 'Dekhiye', 'in my time', 'do you know who I am?', 'protocol'.",
        persona: "Proud and easily offended, but fundamentally honest. Hates being blamed.",
        kind: "innocent",
        openers: ["Dekhiye.", "Hmph.", "Do you know who I am?", "Protocol!", "Hmph."],
        deflect: ["Do you know who I am?! Ask something sensible!", "Dekhiye, I'm a respectable man. Next question!"],
        pressed: ["How DARE you? Fufaji of the bride's side, a thief?!", "Dekhiye, this is insulting! Ask anyone about my character!"],
        unknown: ["Dekhiye, that I did not notice. I was managing the gifts.", "No idea. In my time we did not gossip."],
        suggested: ["Did Kunal give you a ring box?", "What was in your velvet box?"],
        facts: [
          { id: "fj1", tags: ["where", "alibi", "kahan", "time", "doing", "gate", "gift", "carried", "carry", "box", "velvet"], time: [18.75, 19, 19.25], say: "I was near the gate from 6:50 with the gift box for the bride's father, a velvet one with a gold pen set. Very important protocol." , clue: "c3f" },
          { id: "fj2", tags: ["kunal", "gave", "give", "handed", "hand", "ring", "box", "keep", "safekeeping", "received", "got", "me", "told", "said"], time: [19], say: "Dekhiye, nobody handed me any ring box. Not Kunal, not anyone! I carried only my own gift box. If someone says otherwise, they are lying!", clue: "c3b" },
          { id: "fj3", tags: ["velvet", "similar", "box", "gift", "confuse", "pen", "gold"], say: "My velvet box is for the bride's father, a gold pen set. It looks similar to a ring box, I admit. But it never left my hands.", clue: "c3f" },
          { id: "fj4", tags: ["kunal", "money", "debt", "loan", "paise", "cash", "startup", "business", "lender", "afford", "need"], say: "Kunal? His startup collapsed last year, and lenders have been calling his father. Everyone in the family knows, though nobody says it.", clue: "c3g" },
          { id: "fj5", tags: ["dhol", "raju", "drum", "music", "early", "start", "started", "dance", "crowd"], say: "The dhol began before time, and absolutely in violation of protocol. Everyone ran to dance. I stayed at my post." },
          { id: "fj6", tags: ["horse", "ghodi", "pouch", "saddle", "ring", "stolen", "gone", "missing", "empty", "milni"], say: "Horse? I don't go near horses. Dust and hair, dekhiye. I only heard at the milni that the ring was missing." },
          { id: "fj7", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting", "saw", "see"], say: "Dekhiye, whoever blames me should look nearer to the groom's side. Kunal was very eager to ensure the ring was 'safe'." },
        ],
      },
      {
        id: "kapoor",
        name: "Kapoor Aunty",
        role: "Neighbour, 52",
        emoji: "🧐",
        blurb: "Sees everything from her balcony chair. Tells everyone.",
        look: { g: "f", skin: "#d9a074", hair: "#3a2a22", style: "bun", glasses: true, outfit: "#16a34a", outfit2: "#f6c453", bindi: true, jewelry: true, dupatta: "#f6c453" },
        voice: "Nosy neighbour. 'Haye haye', 'bhabhiji', 'maine toh dekha', 'sach bol rahi hoon'. Loves detailed gossip.",
        persona: "Has a chair by the road and watches every baraat. Honest, a little exaggerated, but her eyewitness details are accurate.",
        kind: "innocent",
        openers: ["Haye haye.", "Bhabhiji.", "Maine toh dekha.", "Sach bol rahi hoon.", "Suno suno."],
        deflect: ["Haye haye, mujhe kyun? I only watch from my chair!", "Arre, I'm just a neighbour! Ask something useful!"],
        pressed: ["Haye haye, me?! I only came for the dance and the laddoos!", "Bhabhiji, how can you ask me? I'm the only honest eye here!"],
        unknown: ["Haye, that I did not see. I was looking at the dresses!", "Nahi dekha, bhabhiji."],
        suggested: ["What did you see near the horse?", "Did anyone pay the dhol-wala?"],
        facts: [
          { id: "kp1", tags: ["where", "alibi", "kahan", "time", "doing", "chair", "road", "balcony", "watch", "watching"], time: [18.75, 19, 19.25], say: "I'm on my chair by the roadside from 6:45, with the best view of the horse and the dhol. I never moved for a second." },
          { id: "kp2", tags: ["kunal", "dhol", "dholi", "dhol-wala", "raju", "notes", "money", "paid", "pay", "gave", "give", "cash", "paise", "hand", "pressed", "folded", "saw", "see"], time: [18.9, 19, 19.08], say: "Maine toh dekha, around 7:00, Kunal pressing folded notes into the dhol-wala's hand and whispering. I thought it was a tip! Now I'm not so sure.", clue: "c3d" },
          { id: "kp3", tags: ["kunal", "horse", "ghodi", "pouch", "saddle", "ring", "box", "alone", "near", "saw", "see", "touch", "touched", "7:08", "dhol"], time: [19.08, 19.13, 19.17], say: "At 7:08 everyone was watching the dhol dance. Only Kunal was near the horse, alone, fiddling with the saddle pouch. I thought he was calming the horse!", clue: "c3e" },
          { id: "kp4", tags: ["dhol", "start", "started", "early", "schedule", "time", "raju", "music", "crowd"], time: [19, 19.08], say: "The dhol started well before time. I checked my watch, 7:05. And the whole crowd ran to the middle, leaving the horse alone.", clue: "c3c" },
          { id: "kp5", tags: ["fufaji", "fufa", "velvet", "box", "gift", "pen"], say: "Fufaji? He was fussing at the gate with a little velvet box. Very protocol-protocol, he doesn't even go near the horse." },
          { id: "kp6", tags: ["pandit", "shastri", "priest", "gate", "muhurat"], say: "Panditji was at the gate with his thali, shouting about the schedule being ruined." },
          { id: "kp7", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting"], say: "Haye haye, I'm not saying anyone did it. But the dhol-wala and a certain best man were very friendly for people who had just met." },
          { id: "kp8", tags: ["ring", "found", "open", "empty", "stolen", "gone", "missing", "milni"], say: "Haye haye, what a scene at the milni! The pouch open, the box empty! The groom's mother nearly fainted." },
        ],
      },
      {
        id: "raju",
        name: "Raju",
        role: "Dhol player, 34",
        emoji: "🥁",
        blurb: "Street-smart. Plays the loudest dhol in Jaipur.",
        look: { g: "m", skin: "#a8663a", hair: "#111111", style: "cap", beard: "mustache", glasses: false, outfit: "#dc2626", outfit2: "#fbbf24", turban: "#dc2626" },
        voice: "Street-smart, cheeky. 'Sahab', 'dhol bajta hai', 'josh', 'ji'. Talks fast and plays dumb.",
        persona: "The helper. Cheerfully lies to protect the deal he made, gets nervous when pressed.",
        kind: "helper",
        truth: "Kunal paid you ₹2,000 at about 7:00 to start the dhol fifteen minutes early so everyone would crowd around the dancing. You don't know exactly what Kunal did, but you know it was shady. You say you started at 7:20 per schedule, and that Kunal was guarding the box by the horse until then.",
        openers: ["Sahab.", "Ji.", "Arre.", "Dekho.", "Ji sahab."],
        deflect: ["Sahab, I'm just a dholi, I play, I go home!", "Ji, mera kaam dhol bajana hai, baaki mujhe kuch nahi pata."],
        pressed: ["Sahab, hum garib log hain, but chor nahi hain!", "Arre, why target the dholi always? I just play!"],
        unknown: ["Sahab, I was busy playing, I don't know that.", "Nahi ji, dhol ki awaaz mein kuch sunai nahi diya."],
        suggested: ["When exactly did you start playing?", "Did Kunal give you anything?"],
        facts: [
          { id: "rj1", tags: ["where", "alibi", "kahan", "time", "doing", "dhol", "start", "started", "schedule", "early", "play", "played", "music", "drum"], time: [19, 19.08, 19.33], lie: true, say: "Sahab, I started the dhol at 7:20, exactly as per Panditji's schedule. Not a minute early, I swear on my dhol!" },
          { id: "rj2", tags: ["kunal", "best", "man", "talk", "spoke", "friend", "know", "met", "together"], lie: true, say: "Kunal bhaiya? Never spoke to me, sahab, except 'play loud'. I'm just the dholi." },
          { id: "rj3", tags: ["horse", "ghodi", "pouch", "saddle", "ring", "box", "guard", "guarded", "safe", "near"], time: [19, 19.17, 19.33], lie: true, say: "Kunal bhaiya was by the horse the whole time guarding that box till 7:20, sahab. I saw him with my own eyes." },
          { id: "rj4", tags: ["notes", "money", "paid", "pay", "cash", "paise", "gave", "give", "tip", "folded", "hand", "rupees"], lie: true, say: "Notes? Sahab, mera paisa meri mehnat ka hai. Nobody gave me any extra, I swear." },
          { id: "rj5", tags: ["ring", "stolen", "gone", "missing", "empty", "milni", "found"], say: "Ring? I heard at the milni, sahab. I was packing my dhol, I know nothing." },
          { id: "rj6", tags: ["suspect", "suspicious", "think", "guess", "thief", "chor", "strange", "acting", "saw", "see", "fufaji", "pandit"], say: "Sahab, maybe Fufaji? He was carrying a velvet box around like it was gold. Just saying." },
          { id: "rj7", slip: true, pressNeeded: 2, tags: ["start", "started", "early", "schedule", "time", "7:05", "dhol", "asked", "told", "josh"], clue: "c3c", say: "Arre, okay, bhaiya just asked me to start a little early for 'josh', sahab. That's all! What's wrong with some extra josh?" },
          { id: "rj8", slip: true, pressNeeded: 3, tags: ["notes", "money", "paid", "pay", "cash", "paise", "gave", "give", "tip", "folded", "hand", "rupees", "kunal"], clue: "c3d", say: "He gave me two thousand for the 'extra josh', sahab! Kunal bhaiya said just start early and keep everyone dancing. That's it!" },
        ],
      },
      {
        id: "kunal",
        name: "Kunal",
        role: "Groom's cousin & best man, 29",
        emoji: "🕶️",
        blurb: "Charming, quick with a joke, always one step ahead.",
        look: { g: "m", skin: "#d9a074", hair: "#1a1a1a", style: "slick", beard: "none", glasses: false, outfit: "#0f766e", outfit2: "#f6c453" },
        voice: "Charming, jokey, confident. 'Bro', 'bhai', 'chill', 'trust me'. Switches to defensive humour under pressure.",
        persona: "A charming con artist in a sherwani. Lies smoothly, frames others, never confesses.",
        kind: "thief",
        truth:
          "You are drowning in debt after your startup collapsed. You paid Raju the dholi ₹2,000 at ~7:00 to start the dhol 15 minutes early. At ~7:08, with everyone watching the dance, you took the ring from the saddle pouch. You framed Fufaji by claiming you gave him the box at 7:00.",
        openers: ["Bro.", "Bhai.", "Chill.", "Listen.", "Haha."],
        deflect: ["Bro, I'm the BEST MAN. Why would I steal my own cousin's ring?", "Haha, nice try, detective. Next?"],
        pressed: ["Bhai, seriously? I'm the one who's been stressed all evening about the ring!", "Come on, bro. I carried the ring from the start; that's the exact reason I'd never take it!"],
        unknown: ["Bro, no clue. I was busy with the groom.", "Didn't notice, bhai."],
        suggested: ["Who did you give the ring box to?", "Did you pay the dhol-wala?"],
        facts: [
          { id: "kn1", tags: ["where", "alibi", "kahan", "time", "doing", "ring", "box", "horse", "gave", "give", "handed", "keep", "safekeeping", "fufaji"], time: [18.75, 19, 19.08], lie: true, say: "Bro, I was with the groom at the front dancing at 7:00 sharp. I handed the ring box to Fufaji for safekeeping because the horse was getting spooked. After that I wasn't near the horse.", clue: "c3k" },
          { id: "kn2", tags: ["dhol", "raju", "dholi", "dhol-wala", "drum", "music", "start", "started", "early", "pay", "paid", "notes", "money", "cash", "gave", "tip", "paise"], lie: true, say: "Dhol guys? I just let them do their thing, bro. No idea who started when. Pay? Not me, ask the family." },
          { id: "kn3", tags: ["horse", "ghodi", "pouch", "saddle", "near", "alone", "touch", "touched", "saw", "see"], lie: true, say: "Horse? Bro, I was dancing at the front. I never went near the saddle pouch after handing Fufaji the box!" },
          { id: "kn4", tags: ["money", "debt", "loan", "paise", "cash", "startup", "business", "lender", "afford", "need", "owe"], lie: true, say: "Money? Bro, my startup is doing great. Okay, it's 'pivoting', but it's fine!" },
          { id: "kn5", tags: ["fufaji", "fufa", "velvet", "box", "gift", "suspect", "suspicious", "think", "guess", "thief", "chor", "strange"], say: "Honestly? Fufaji had a velvet box too. Maybe he mixed them up, or worse. I'm not accusing, bro, just saying." },
          { id: "kn6", tags: ["ring", "stolen", "gone", "missing", "empty", "milni", "found", "open"], say: "Bro, I'm gutted about the ring. I was the one who kept reminding everyone to be careful!" },
          { id: "kn7", slip: true, pressNeeded: 2, tags: ["horse", "ghodi", "pouch", "saddle", "near", "alone", "touch", "touched", "saw", "see", "7:08", "calm", "calming"], clue: "c3e", say: "Fine, I did go near the horse at like 7:08, just to calm it down! Doesn't mean anything, bhai." },
          { id: "kn8", slip: true, pressNeeded: 3, tags: ["dhol", "raju", "dholi", "pay", "paid", "notes", "money", "cash", "gave", "tip", "paise", "start", "early"], clue: "c3d", say: "Okay, I gave the dholi a tip, a couple of thousand for 'josh'! It's a baraat, everyone tips, bro!" },
        ],
      },
    ],
  },
];

export function getCase(id: number): Case | undefined {
  return CASES.find((c) => c.id === id);
}

/** What the browser is allowed to know about a case. No facts, no thief, no proof flags. */
export function publicCase(c: Case) {
  return {
    id: c.id,
    title: c.title,
    occasion: c.occasion,
    venue: c.venue,
    stolen: c.stolen,
    scene: c.scene,
    when: c.when,
    timeLabel: c.timeLabel,
    questionLimit: c.questionLimit,
    twist: c.twist,
    suspects: c.suspects.map((s) => ({
      id: s.id, name: s.name, role: s.role, emoji: s.emoji, blurb: s.blurb, look: s.look, suggested: s.suggested,
    })),
  };
}
export type PublicCase = ReturnType<typeof publicCase>;
