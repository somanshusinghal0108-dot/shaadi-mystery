"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Face from "@/components/Face";
import { CLUES, NPCS, QUESTIONS } from "@/lib/palacePublic";
import { listen, sttSupported, unlockVoice } from "@/lib/voice";

export type Mood = "calm" | "nervous" | "cornered";
export type Link = { a: string; b: string; kind: "proof" | "herring"; text: string };
export type Line = { who: "me" | "npc"; text: string; mood?: Mood };
export type Talk = { npcId: string; lines: Line[]; busy: boolean; mood: Mood; speaking: boolean; history: { q: string; intent: string }[] };
export type Notes = Record<string, { alibi?: string; motive?: string }>;

const moodChip = (m: Mood) => (m === "cornered" ? ["😰 Cornered", "bg-rose-600/90"] : m === "nervous" ? ["😬 Nervous", "bg-amber-500/90 text-black"] : ["😌 Calm", "bg-emerald-600/80"]);
export const clueById = (id: string) => CLUES.find((c) => c.id === id)!;

function Typed({ text, speed = 22 }: { text: string; speed?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); const t = setInterval(() => setN((x) => { if (x >= text.length) { clearInterval(t); return x; } return x + 1; }), speed); return () => clearInterval(t); }, [text, speed]);
  return <>{text.slice(0, n)}<span className="opacity-0">{text.slice(n)}</span></>;
}

/* ───────── Dialogue ───────── */
export function Dialogue({ talk, susp, have, onAsk, onClose }: { talk: Talk; susp: number; have: string[]; onAsk: (intent: string, text: string, presented?: string[]) => void; onClose: () => void }) {
  const npc = NPCS.find((n) => n.id === talk.npcId)!;
  const [pick, setPick] = useState(false);
  const [text, setText] = useState("");
  const [mic, setMic] = useState(false);
  const [heard, setHeard] = useState("");
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const last = [...talk.lines].reverse().find((l) => l.who === "npc");
  const [chip, cls] = moodChip(talk.mood);
  const send = (t: string) => { if (!t.trim() || talk.busy) return; unlockVoice(); onAsk("free", t.trim()); setText(""); };
  const toggleMic = () => {
    if (mic) { stop.current(); return; }
    unlockVoice(); setMic(true); setHeard("");
    stop.current = listen({ onInterim: setHeard, onFinal: (t) => { setHeard(""); send(t); }, onEnd: () => setMic(false), onError: () => setMic(false) });
  };
  return (
    <div className="absolute inset-x-0 bottom-0 z-40 p-3 sm:p-5" style={{ background: "linear-gradient(0deg,rgba(6,3,14,.95) 55%,rgba(6,3,14,0))" }}>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-b from-white/20 to-white/5 ring-2 ring-gold/70 sm:h-24 sm:w-24"><Face sid={npc.id} look={npc.look} size={96} talking={talk.speaking} uid={`d${npc.id}`} /></div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><span className="font-display text-xl gold-text">{npc.name}</span><span className="text-xs text-white/60">{npc.role}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${cls}`}>{chip}</span></div>
            <div className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/50"><span>Suspicion</span><div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, susp)}%`, background: susp > 60 ? "#ef4444" : susp > 30 ? "#f59e0b" : "#22c55e" }} /></div></div>
          </div>
          <button onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full glass-strong text-lg" aria-label="End conversation">✕</button>
        </div>
        <div className="glass-strong mt-3 min-h-[76px] rounded-2xl px-4 py-3 text-[15px] leading-snug text-white sm:text-base">
          {talk.busy ? <span className="text-white/60">{npc.name.split(" ")[0]} is thinking…</span> : last ? <Typed text={last.text} /> : <span className="text-white/70">{npc.blurb} Ask anything.</span>}
        </div>
        {pick ? (
          <div className="mt-3">
            <div className="mb-1 text-[11px] uppercase tracking-widest text-gold/80">Present evidence</div>
            <div className="flex flex-wrap gap-2">{have.length === 0 && <span className="text-sm text-white/60">You have no evidence yet.</span>}{have.map((id) => <button key={id} onClick={() => { setPick(false); onAsk("evidence", `Can you explain this: ${clueById(id).title}?`, [id]); }} className="glass rounded-full px-3 py-2 text-xs active:scale-95">{clueById(id).icon} {clueById(id).title}</button>)}<button onClick={() => setPick(false)} className="rounded-full px-3 py-2 text-xs text-white/60">Cancel</button></div>
          </div>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{QUESTIONS.map((q) => <button key={q.intent} disabled={talk.busy} onClick={() => (q.intent === "evidence" ? setPick(true) : onAsk(q.intent, q.text))} className="glass rounded-xl px-3 py-2.5 text-left text-[13px] text-white/90 transition active:scale-[.98] disabled:opacity-40">{q.intent === "evidence" ? "🔎 " : "💬 "}{q.text}</button>)}</div>
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="mt-2 flex gap-2">
              {sttSupported() && <button type="button" onClick={toggleMic} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${mic ? "bg-rose-500 mic-live" : "glass"}`} aria-label="Speak">🎙️</button>}
              <input value={mic ? heard : text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Ask your own question…" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 text-[15px] text-white outline-none placeholder:text-white/40 focus:border-gold/70" />
              <button disabled={talk.busy || !text.trim()} className="btn-gold rounded-xl px-4 disabled:opacity-40">➤</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── Crime board ───────── */
export function CrimeBoard({ have, susp, notes, links, onLink, onAccuse, onClose }: {
  have: string[]; susp: Record<string, number>; notes: Notes; links: Link[]; onLink: (a: string, b: string) => Promise<{ ok: boolean; text: string }>; onAccuse: (id: string) => Promise<string | null>; onClose: () => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [focus, setFocus] = useState<string>("meera");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pos, setPos] = useState<Record<string, [number, number]>>({});
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    const calc = () => { const b = board.current; if (!b) return; const p: Record<string, [number, number]> = {}; b.querySelectorAll<HTMLElement>("[data-node]").forEach((e) => { p[e.dataset.node!] = [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + 10]; }); setPos(p); };
    calc(); const ro = new ResizeObserver(calc); if (board.current) ro.observe(board.current); window.addEventListener("resize", calc); return () => { ro.disconnect(); window.removeEventListener("resize", calc); };
  }, [have.length, links.length]);
  const click = async (id: string) => {
    if (busy) return;
    if (NPCS.some((n) => n.id === id)) setFocus(id);
    if (!sel) { setSel(id); setMsg(null); return; }
    if (sel === id) { setSel(null); return; }
    const isN = (x: string) => NPCS.some((n) => n.id === x);
    if (!isN(sel) && !isN(id)) { setMsg({ ok: false, text: "Connect a suspect to a piece of evidence (or two suspects)." }); setSel(null); return; }
    setBusy(true); const r = await onLink(sel, id); setMsg(r); setSel(null); setBusy(false);
  };
  const npc = NPCS.find((n) => n.id === focus)!;
  const mine = links.filter((l) => l.a === focus || l.b === focus);
  const proofN = mine.filter((l) => l.kind === "proof").length;
  return (
    <div className="absolute inset-0 z-50 overflow-y-auto bg-[#0b0610]/95 backdrop-blur-md">
      <div className="mx-auto max-w-5xl p-3 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <div><div className="text-[10px] uppercase tracking-[.3em] text-gold/70">Case file</div><h2 className="font-display text-2xl gold-text">Crime Board</h2></div>
          <button onClick={onClose} className="glass-strong rounded-full px-4 py-2 text-sm">✕ Close (Tab)</button>
        </div>
        <p className="mb-3 text-xs text-white/60">Tap a suspect, then tap evidence (or another suspect) to connect them. Only links your evidence supports will hold.</p>
        <div ref={board} className="relative rounded-3xl border border-amber-900/50 p-3 sm:p-5" style={{ background: "radial-gradient(circle at 30% 20%,#6b4a2e,#3d2915 70%)", boxShadow: "inset 0 0 60px rgba(0,0,0,.6)" }}>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 5 }}>
            {links.map((l, i) => { const a = pos[l.a], b = pos[l.b]; if (!a || !b) return null; return <g key={i}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={l.kind === "proof" ? "#ef4444" : "#f5c542"} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={l.kind === "herring" ? "6 5" : undefined} /><circle cx={a[0]} cy={a[1]} r="4" fill="#fecaca" /><circle cx={b[0]} cy={b[1]} r="4" fill="#fecaca" /></g>; })}
          </svg>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {NPCS.map((n) => {
              const s = susp[n.id] ?? 0; const on = sel === n.id; const f = focus === n.id;
              return (
                <button key={n.id} data-node={n.id} onClick={() => click(n.id)} className={`relative rotate-[-1deg] rounded-md bg-[#f3ead8] p-2 pb-2 text-left text-[#2b1a10] shadow-lg transition even:rotate-[1.2deg] ${on ? "ring-4 ring-sky-400" : f ? "ring-2 ring-gold" : ""}`} style={{ zIndex: 2 }}>
                  <span className="absolute -top-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-red-600 shadow" />
                  <div className="mx-auto h-16 w-16 overflow-hidden rounded bg-[#2b1a10]/10"><Face sid={n.id} look={n.look} size={64} uid={`b${n.id}`} /></div>
                  <div className="mt-1 text-[12px] font-bold leading-tight">{n.name}</div><div className="text-[10px] leading-tight text-[#5a4030]">{n.role}</div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-black/15"><div className="h-full" style={{ width: `${Math.min(100, s)}%`, background: s > 60 ? "#dc2626" : s > 30 ? "#f59e0b" : "#16a34a" }} /></div>
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {have.length === 0 && <span className="text-sm text-white/60">No evidence collected yet. Explore the palace.</span>}
            {have.map((id) => { const c = clueById(id); const on = sel === id; return <button key={id} data-node={id} onClick={() => click(id)} className={`rounded-md bg-[#fff7c2] px-3 py-2 text-left text-[12px] font-semibold text-[#3a2a10] shadow ${on ? "ring-4 ring-sky-400" : ""}`} style={{ zIndex: 2, position: "relative" }}>{c.icon} {c.title}</button>; })}
          </div>
        </div>
        {msg && <div className={`pop mt-3 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-600/80" : "bg-rose-700/80"}`}>{msg.ok ? "🔗 " : "❌ "}{msg.text}</div>}
        <div className="glass mt-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-display text-xl gold-text">{npc.name}</div><div className="text-xs text-white/60">{npc.role} · {npc.blurb}</div></div>
            <button disabled={busy} onClick={async () => { setBusy(true); const r = await onAccuse(focus); setBusy(false); if (r) setMsg({ ok: false, text: r }); }} className="btn-primary rounded-xl px-5 py-3 text-sm disabled:opacity-50">⚖️ Accuse {npc.name.split(" ")[0]}</button></div>
          <div className="mt-3 grid gap-2 text-[13px] sm:grid-cols-2">
            <div className="rounded-xl bg-white/5 p-3"><b className="text-gold">Alibi</b><div className="text-white/80">{notes[focus]?.alibi ?? "Not learned yet. Ask about their whereabouts."}</div></div>
            <div className="rounded-xl bg-white/5 p-3"><b className="text-gold">Possible motive</b><div className="text-white/80">{notes[focus]?.motive ?? "Unknown. Keep talking to them."}</div></div>
          </div>
          <div className="mt-3 text-[13px]"><b className="text-gold">Connections ({mine.length})</b> <span className="text-white/50">· {proofN} incriminating</span>
            {mine.length === 0 ? <div className="text-white/50">None yet.</div> : mine.map((l, i) => <div key={i} className={`mt-1 rounded-lg px-3 py-1.5 ${l.kind === "proof" ? "bg-rose-900/50" : "bg-amber-900/40"}`}>{l.kind === "proof" ? "🔴" : "🟡"} {l.text}</div>)}</div>
        </div>
      </div>
    </div>
  );
}

/* ───────── Endings ───────── */
export const ENDINGS = {
  good: { tag: "GOOD ENDING", title: "THE JEWELLER'S GAME", color: "from-emerald-500 to-teal-600", text: "You lay out the prints, the loafer tracks and his own phone. Harish Sethi's polished smile finally cracks. The necklace was sewn into the lining of his jewellery case. Aarohi cries as it is placed back around her neck. But one question lingers as the baraat sets off: who was 'M.K.'?" },
  secret: { tag: "SECRET ENDING", title: "THE MASTERMIND", color: "from-fuchsia-500 to-amber-500", text: "Everyone suspected the nervous waiter, the gambling brother, the jeweller. Nobody suspected the woman holding the clipboard. Meera Kapoor planned every minute of the night: Sethi took the necklace, she took the ₹50 lakh, the back door was her idea, and her SUV was waiting at the gate. She announced the theft herself. Only you saw through her." },
  wrong: { tag: "WRONG ACCUSATION", title: "THE REAL THIEF WALKS", color: "from-rose-600 to-red-800", text: "You were wrong. While the room turned on an innocent guest, the real thief slipped through the back gate with the necklace and the cash. The wedding is ruined. By dawn the case is cold." },
} as const;

export function Ending({ kind, name, stats, onAgain }: { kind: keyof typeof ENDINGS; name: string; stats: { clues: number; total: number; time: string }; onAgain: () => void }) {
  const e = ENDINGS[kind];
  return (
    <div className="absolute inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/90 p-5 backdrop-blur-md">
      <div className="fadein mx-auto max-w-lg text-center">
        <div className={`mx-auto inline-block rounded-full bg-gradient-to-r ${e.color} px-4 py-1 text-[11px] font-bold tracking-[.3em]`}>{e.tag}</div>
        <h1 className="font-display mt-4 text-4xl gold-text sm:text-5xl">{e.title}</h1>
        {kind === "wrong" && <div className="mt-2 text-sm text-white/60">You accused {name}.</div>}
        <p className="mt-4 text-[15px] leading-relaxed text-white/85">{e.text}</p>
        <div className="mt-5 grid grid-cols-3 gap-2 text-xs"><div className="glass rounded-xl p-3"><div className="text-xl font-bold text-gold">{stats.clues}/{stats.total}</div>Evidence</div><div className="glass rounded-xl p-3"><div className="text-xl font-bold text-gold">{stats.time}</div>Time</div><div className="glass rounded-xl p-3"><div className="text-xl font-bold text-gold">{kind === "secret" ? "S" : kind === "good" ? "A" : "F"}</div>Rank</div></div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center"><button onClick={onAgain} className="btn-primary rounded-2xl px-6 py-3.5">▶ Play again</button><a href="/" className="glass-strong rounded-2xl px-6 py-3.5">Back to menu</a></div>
        {kind !== "secret" && <p className="mt-4 text-[11px] text-white/45">Hint: there is a third ending. Someone nobody initially suspected…</p>}
      </div>
    </div>
  );
}
