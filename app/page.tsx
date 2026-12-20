"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import Face from "@/components/Face";
import { listen, sttSupported, ttsSupported, speak, stopSpeaking, unlockVoice } from "@/lib/voice";
import { CaseArt, Diya, Garland, Hero, Heart, Lights, Mandala } from "@/components/Art";
import dynamic from "next/dynamic";
import type { PublicCase } from "@/lib/cases";

const Hall = dynamic(() => import("@/components/Hall"), { ssr: false, loading: () => <div className="absolute inset-0 z-30 grid place-items-center bg-black text-gold">Setting up the wedding hall…</div> });

type Phase = "welcome" | "intro" | "play" | "solved" | "over" | "win";
type Clue = { id: string; text: string; from: string };
type Mood = "calm" | "nervous" | "cornered";
type Msg = { id: number; role: "p" | "s"; text: string; mood?: Mood; factIds?: string[]; check?: { verdict: string; note: string } };
type Save = { best: number; cases: Record<string, number>; solved: number[] };

const TOTAL_CASES = 3;
const SAVE_KEY = "shaadi-mystery-v1";
const loadSave = (): Save => {
  try { return { best: 0, cases: {}, solved: [], ...(JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")) }; } catch { return { best: 0, cases: {}, solved: [] }; }
};
const writeSave = (s: Save) => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} };
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
async function post<T = any>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

/* ───────────────────────── ambient effects ───────────────────────── */
function Petals({ n = 12 }: { n?: number }) {
  const [p, setP] = useState<{ l: number; d: number; t: number; dx: number }[]>([]);
  useEffect(() => { setP(Array.from({ length: n }, (_, i) => ({ l: (i * 83) % 100, d: (i * 1.3) % 9, t: 9 + ((i * 7) % 8), dx: ((i % 2 ? 1 : -1) * (20 + ((i * 13) % 50))) }))); }, [n]);
  return <div className="pointer-events-none absolute inset-0 overflow-hidden">{p.map((x, i) => <span key={i} className="petal" style={{ left: `${x.l}%`, animationDelay: `${x.d}s`, animationDuration: `${x.t}s`, ["--dx" as any]: `${x.dx}px` }} />)}</div>;
}
function Confetti() {
  const [p, setP] = useState<any[]>([]);
  useEffect(() => { setP(Array.from({ length: 46 }, (_, i) => ({ l: (i * 37) % 100, d: (i % 12) * 0.12, t: 2.4 + (i % 5) * 0.5, dx: ((i % 2 ? 1 : -1) * (10 + ((i * 11) % 70))), c: ["#ffd166", "#ff4d8d", "#22d3ee", "#ff9f1c", "#a3e635", "#fff"][i % 6] }))); }, []);
  return <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">{p.map((x, i) => <span key={i} className="conf" style={{ left: `${x.l}%`, background: x.c, animationDelay: `${x.d}s`, animationDuration: `${x.t}s`, ["--dx" as any]: `${x.dx}px`, borderRadius: i % 3 ? 2 : 6 }} />)}</div>;
}

/* ───────────────────────── the game ───────────────────────── */
export default function Game() {
  const [phase, setPhase] = useState<Phase>("welcome");
  const [save, setSave] = useState<Save>({ best: 0, cases: {}, solved: [] });
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const [timerOn, setTimerOn] = useState(true);
  const [runMode, setRunMode] = useState<"full" | "single">("full");

  const [caseNo, setCaseNo] = useState(1);
  const [cd, setCd] = useState<PublicCase | null>(null);
  const [lives, setLives] = useState(3);
  const [total, setTotal] = useState(0);
  const [careful, setCareful] = useState(0);
  const [loading, setLoading] = useState(false);

  const [asked, setAsked] = useState(0);
  const [clues, setClues] = useState<Clue[]>([]);
  const [chats, setChats] = useState<Record<string, Msg[]>>({});
  const [hints, setHints] = useState<string[]>([]);
  const [extraHints, setExtraHints] = useState(0);
  const [detectorUsed, setDetectorUsed] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const [chatWith, setChatWith] = useState<string | null>(null);
  const [accuseOpen, setAccuseOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "good" | "bad" | "info" } | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [result, setResult] = useState<{ thief: string; explanation: string; q: number; c: number; speed: number; score: number } | null>(null);
  const [tab, setTab] = useState(0);
  const [newClue, setNewClue] = useState(false);
  const [hallOpen, setHallOpen] = useState(false);

  const toastTimer = useRef<any>(null);
  const say = useCallback((text: string, tone: "good" | "bad" | "info" = "info") => {
    setToast({ text, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => { setSave(loadSave()); fetch("/api/status").then((r) => r.json()).then((d) => setAiOn(!!d.ai)).catch(() => setAiOn(false)); }, []);
  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const loadCase = useCallback(async (n: number) => {
    setLoading(true);
    try {
      const d: PublicCase = await (await fetch(`/api/case?id=${n}`)).json();
      setCd(d); setCaseNo(n);
      setAsked(0); setClues([]); setChats({}); setHints([]); setExtraHints(0); setDetectorUsed(false); setElapsed(0);
      setChatWith(null); setHallOpen(false); setAccuseOpen(false); setResult(null); setTab(0); setNewClue(false);
      setPhase("intro");
    } catch { say("Couldn't load the case. Check your connection.", "bad"); }
    setLoading(false);
  }, [say]);

  const startRun = (n: number, mode: "full" | "single") => {
    setRunMode(mode); setLives(3); setTotal(0); setCareful(0);
    loadCase(n);
  };

  /* ───── asking questions ───── */
  const [pending, setPending] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const msgId = useRef(1);
  const limit = cd?.questionLimit ?? 0;
  const left = Math.max(0, limit - asked);

  const ask = async (suspectId: string, question: string) => {
    const q = question.trim();
    if (!cd || !q || pending || left <= 0) return;
    const history: { q: string; a: string }[] = [];
    const prev = chats[suspectId] ?? [];
    for (let i = 0; i < prev.length - 1; i++) if (prev[i].role === "p" && prev[i + 1].role === "s") history.push({ q: prev[i].text, a: prev[i + 1].text });
    setChats((c) => ({ ...c, [suspectId]: [...(c[suspectId] ?? []), { id: msgId.current++, role: "p", text: q }] }));
    setAsked((a) => a + 1);
    setPending(suspectId);
    try {
      const r = await post<{ answer: string; factIds: string[]; clues: Clue[]; mood: Mood }>("/api/ask", { caseId: cd.id, suspectId, question: q, history, careful });
      setChats((c) => ({ ...c, [suspectId]: [...(c[suspectId] ?? []), { id: msgId.current++, role: "s", text: r.answer, factIds: r.factIds, mood: r.mood }] }));
      const fem = cd.suspects.find((x) => x.id === suspectId)?.look.g === "f";
      if (ttsSupported()) speak(r.answer, { female: fem, mood: r.mood, onStart: () => setSpeaking(suspectId), onEnd: () => setSpeaking((s) => (s === suspectId ? null : s)) });
      else { setSpeaking(suspectId); setTimeout(() => setSpeaking((s) => (s === suspectId ? null : s)), 2200); }
      const fresh = r.clues.filter((x) => !clues.some((c) => c.id === x.id));
      if (fresh.length) {
        setClues((c) => [...c, ...fresh.filter((f) => !c.some((x) => x.id === f.id))]);
        setNewClue(true);
        say(`🔎 New clue added to your notebook!`, "good");
        navigator.vibrate?.(30);
      }
    } catch {
      setAsked((a) => Math.max(0, a - 1));
      setChats((c) => ({ ...c, [suspectId]: [...(c[suspectId] ?? []), { id: msgId.current++, role: "s", text: "…(the music is too loud, ask again)" }] }));
      say("Connection hiccup. That question wasn't counted.", "bad");
    }
    setPending(null);
  };

  const useDetector = async (suspectId: string, m: Msg) => {
    if (!cd || detectorUsed) return;
    try {
      const r = await post<{ verdict: string; note: string }>("/api/detector", { caseId: cd.id, suspectId, factIds: m.factIds ?? [] });
      setDetectorUsed(true);
      setChats((c) => ({ ...c, [suspectId]: (c[suspectId] ?? []).map((x) => (x.id === m.id ? { ...x, check: r } : x)) }));
      navigator.vibrate?.(r.verdict === "lie" ? [40, 40, 40] : 20);
    } catch { say("Lie detector glitched. Try again.", "bad"); }
  };

  const hintsLeft = 1 + extraHints - hints.length;
  const askPlanner = async () => {
    if (!cd) return;
    if (hintsLeft <= 0) { say("The Wedding Planner has no more hints. A wrong accusation earns one.", "info"); return; }
    try {
      const r = await post<{ hint: string }>("/api/hint", { caseId: cd.id, index: hints.length });
      setHints((h) => [...h, r.hint]); setTab(1); setNewClue(false);
      say("💍 The Wedding Planner whispers a hint (see notebook)", "info");
    } catch { say("Planner is busy, try again.", "bad"); }
  };

  /* ───── accusation ───── */
  const speedBonus = timerOn ? Math.max(0, 300 - Math.floor(elapsed / 2)) : 0;
  const accuse = async (suspectId: string, clueId: string) => {
    if (!cd) return;
    try {
      const r = await post<{ correct: boolean; thief?: string; explanation?: string; message?: string }>("/api/accuse", { caseId: cd.id, suspectId, clueId });
      setAccuseOpen(false);
      if (r.correct) {
        const score = Math.max(0, 1000 - 50 * asked + 100 * clues.length + speedBonus);
        setResult({ thief: r.thief!, explanation: r.explanation!, q: asked, c: clues.length, speed: speedBonus, score });
        setTotal((t) => t + score);
        setSave((s) => { const n = { ...s, cases: { ...s.cases, [cd.id]: Math.max(s.cases[cd.id] ?? 0, score) }, solved: Array.from(new Set([...s.solved, cd.id])) }; writeSave(n); return n; });
        // adaptive difficulty: quick solves make the next suspects more careful
        const quick = asked <= Math.ceil(limit * 0.6) && elapsed < 420;
        setCareful((c) => (quick ? Math.min(2, c + 1) : asked >= limit * 0.9 ? Math.max(0, c - 1) : c));
        setPhase("solved");
      } else {
        const nl = lives - 1;
        setLives(nl); setExtraHints((e) => e + 1); setCareful((c) => Math.max(0, c - 1));
        setShake(true); setTimeout(() => setShake(false), 650);
        navigator.vibrate?.([80, 60, 80]);
        setWrong(r.message ?? "Wrong accusation.");
        if (nl <= 0) setPhase("over");
      }
    } catch { say("Couldn't reach the case file. Try again.", "bad"); }
  };

  const finishRun = (finalTotal: number) => {
    if (runMode === "full") setSave((s) => { const n = { ...s, best: Math.max(s.best, finalTotal) }; writeSave(n); return n; });
    setPhase("win");
  };
  const nextCase = () => {
    if (runMode === "full" && caseNo < TOTAL_CASES) loadCase(caseNo + 1);
    else finishRun(total);
  };

  const share = async () => {
    const text = runMode === "full"
      ? `I cracked all ${TOTAL_CASES} cases of The Shaadi Mystery and scored ${total} points. Can you catch the thief at the big Indian wedding?`
      : `I solved "${cd?.title}" in The Shaadi Mystery for ${result?.score ?? 0} points. Can you beat me?`;
    const url = typeof location !== "undefined" ? location.origin : "";
    try { if (navigator.share) await navigator.share({ title: "The Shaadi Mystery", text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); say("Score copied. Paste it to a friend!", "good"); } } catch {}
  };

  const suspect = useMemo(() => cd?.suspects.find((s) => s.id === chatWith) ?? null, [cd, chatWith]);

  /* ───────────────────────── render ───────────────────────── */
  return (
    <div className="min-h-[100dvh] bg-[#0b010a]">
      <main className={`relative mx-auto h-[100dvh] w-full max-w-md overflow-hidden bg-shaadi sm:border-x sm:border-white/10 ${shake ? "shake" : ""}`}>
        <Petals n={phase === "play" ? 6 : 12} />

        {phase === "welcome" && <Welcome save={save} aiOn={aiOn} timerOn={timerOn} setTimerOn={setTimerOn} onStart={() => startRun(1, "full")} onCase={(n) => startRun(n, "single")} loading={loading} />}

        {phase === "intro" && cd && <Intro cd={cd} careful={careful} lives={lives} onGo={() => setPhase("play")} />}

        {phase === "play" && cd && (
          <div className="relative z-10 flex h-full flex-col">
            {/* header */}
            <header className="safe-t px-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <button onClick={() => { if (confirm("Leave this investigation? Progress will be lost.")) setPhase("welcome"); }} className="tap grid h-11 w-11 place-items-center rounded-full glass text-lg" aria-label="Quit">✕</button>
                <div className="min-w-0 flex-1 text-center">
                  <div className="text-[10px] uppercase tracking-[.22em] text-gold/80">Case {cd.id} · {cd.occasion}</div>
                  <div className="font-display truncate text-lg leading-tight gold-text">{cd.title}</div>
                </div>
                <div className="flex gap-0.5" aria-label={`${lives} lives`}>{[0, 1, 2].map((i) => <Heart key={i} filled={i < lives} className={i === lives ? "pop" : ""} />)}</div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="glass rounded-xl px-2 py-1.5"><div className="text-white/50">Questions</div><div className="font-semibold"><span className={left <= 3 ? "text-rani" : "text-gold"}>{left}</span><span className="text-white/40"> / {limit}</span></div></div>
                <div className="glass rounded-xl px-2 py-1.5"><div className="text-white/50">Clues</div><div className="font-semibold text-gold">{clues.length}</div></div>
                <div className="glass rounded-xl px-2 py-1.5"><div className="text-white/50">{timerOn ? "Speed bonus" : "Score"}</div><div className="font-semibold text-gold">{timerOn ? `+${speedBonus} · ${fmt(elapsed)}` : total}</div></div>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-marigold to-rani transition-all duration-500" style={{ width: `${(left / limit) * 100}%` }} /></div>
            </header>

            {/* tabs */}
            <div className="mx-4 mb-2 grid grid-cols-2 gap-1 rounded-2xl glass p-1 text-sm font-semibold">
              {["Suspects", "Notebook"].map((t, i) => (
                <button key={t} onClick={() => { setTab(i); if (i === 1) setNewClue(false); const el = document.getElementById("pager"); el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" }); }}
                  className={`relative min-h-[44px] rounded-xl py-2 transition ${tab === i ? "btn-gold" : "text-white/70"}`}>
                  {i === 0 ? "🕵️ Suspects" : "📓 Notebook"}{i === 1 && clues.length > 0 && <span className={`ml-1.5 rounded-full px-1.5 text-[10px] ${tab === 1 ? "bg-black/20" : "bg-rani text-white"}`}>{clues.length}</span>}
                  {i === 1 && newClue && tab !== 1 && <span className="absolute right-3 top-1.5 h-2 w-2 animate-ping rounded-full bg-rani" />}
                </button>
              ))}
            </div>

            {/* swipeable pager */}
            <div id="pager" className="pager noscroll flex min-h-0 flex-1 overflow-x-auto"
              onScroll={(e) => { const el = e.currentTarget; const i = Math.round(el.scrollLeft / el.clientWidth); if (i !== tab) { setTab(i); if (i === 1) setNewClue(false); } }}>
              <section className="snap noscroll h-full w-full shrink-0 overflow-y-auto px-4 pb-4">
                <button onClick={() => setHallOpen(true)} className="btn-gold pop mb-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base">🏛️ Walk into the wedding hall <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px]">3D</span></button>
                <p className="mb-3 text-center text-xs text-white/60">Tap a guest to question them. {left === 0 ? "You're out of questions. Time to accuse!" : "Swipe → for your notebook."}</p>
                <div className="grid grid-cols-2 gap-3">
                  {cd.suspects.map((s, i) => {
                    const n = (chats[s.id] ?? []).filter((m) => m.role === "p").length;
                    return (
                      <button key={s.id} onClick={() => setChatWith(s.id)} className="glass pop group relative overflow-hidden rounded-3xl p-3 text-left transition active:scale-[.97]" style={{ animationDelay: `${i * 70}ms`, gridColumn: cd.suspects.length % 2 && i === cd.suspects.length - 1 ? "1 / -1" : undefined }}>
                        <Mandala className="absolute -right-6 -top-6 h-28 w-28 spin-slow opacity-20" />
                        <div className="relative mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-b from-white/20 to-white/5 ring-2 ring-gold/50">
                          <div className="overflow-hidden rounded-full"><Face sid={s.id} look={s.look} size={88} talking={speaking === s.id} uid={s.id} /></div>
                          {n > 0 && <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-rani px-1 text-[11px] font-bold">{n}</span>}
                        </div>
                        <div className="relative mt-2 text-center">
                          <div className="font-display text-base gold-text">{s.name}</div>
                          <div className="text-[11px] text-white/60">{s.role}</div>
                          <div className="mt-1 line-clamp-2 text-[11px] leading-snug text-white/50">{s.blurb}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 glass rounded-2xl p-3 text-xs text-white/70">
                  <b className="text-gold">Case twist:</b> {cd.twist}
                </div>
              </section>

              <section className="snap noscroll h-full w-full shrink-0 overflow-y-auto px-4 pb-4">
                <div className="glass rounded-2xl p-3 text-sm">
                  <div className="text-[10px] uppercase tracking-widest text-gold/80">Case file</div>
                  <div className="mt-1"><b>Stolen:</b> {cd.stolen}</div>
                  <div><b>When:</b> {cd.when}</div>
                  <div><b>Where:</b> {cd.venue}</div>
                </div>
                <h3 className="mb-2 mt-4 font-display text-lg gold-text">Clues ({clues.length})</h3>
                {clues.length === 0 && <div className="glass rounded-2xl p-4 text-center text-sm text-white/60">No clues yet. Ask smart questions: where were they, what did they see, who looks suspicious?</div>}
                <div className="space-y-2">
                  {clues.map((c, i) => (
                    <div key={c.id} className="glass pop rounded-2xl border-l-4 border-l-gold p-3 text-sm" style={{ animationDelay: `${i * 40}ms` }}>
                      <div className="mb-0.5 text-[10px] uppercase tracking-widest text-rani">Clue {i + 1} · from {c.from}</div>
                      {c.text}
                    </div>
                  ))}
                </div>
                {hints.length > 0 && (
                  <>
                    <h3 className="mb-2 mt-4 font-display text-lg gold-text">Planner's hints</h3>
                    <div className="space-y-2">{hints.map((h, i) => <div key={i} className="glass rounded-2xl p-3 text-sm">💍 {h}</div>)}</div>
                  </>
                )}
              </section>
            </div>

            {/* bottom action bar */}
            <div className="safe-b relative z-10 flex items-center gap-2 px-4 pt-2">
              <button onClick={askPlanner} className="glass flex-1 rounded-2xl px-3 py-3 text-xs font-semibold leading-tight active:scale-95">💍 Wedding Planner<div className="text-[10px] font-normal text-white/60">{hintsLeft > 0 ? `${hintsLeft} hint${hintsLeft > 1 ? "s" : ""} left` : "no hints left"}</div></button>
              <button onClick={() => (clues.length ? setAccuseOpen(true) : say("Collect at least one clue before accusing.", "info"))} className="btn-primary flex-[1.4] rounded-2xl px-4 py-3.5 text-base">⚖️ Accuse</button>
            </div>

            {/* chat sheet */}
            {hallOpen && <Hall caseId={cd.id} title={cd.title} suspects={cd.suspects} asked={Object.fromEntries(Object.entries(chats).map(([k, v]) => [k, v.filter((m) => m.role === "p").length]))} left={left} clueCount={clues.length} onTalk={(id) => setChatWith(id)} onAccuse={() => (clues.length ? setAccuseOpen(true) : say("Collect at least one clue before accusing.", "info"))} onClose={() => setHallOpen(false)} />}
            {suspect && (
              <ChatSheet
                key={suspect.id} s={suspect} cd={cd} msgs={chats[suspect.id] ?? []} pending={pending === suspect.id} speaking={speaking === suspect.id}
                left={left} detectorUsed={detectorUsed} onAsk={(q) => ask(suspect.id, q)} onDetect={(m) => useDetector(suspect.id, m)} onReplay={(t, mood) => speak(t, { female: suspect.look.g === "f", mood, onStart: () => setSpeaking(suspect.id), onEnd: () => setSpeaking((x) => (x === suspect.id ? null : x)) })} onClose={() => { stopSpeaking(); setSpeaking(null); setChatWith(null); }} onAccuse={() => { stopSpeaking(); setChatWith(null); setAccuseOpen(true); }}
              />
            )}
            {accuseOpen && <AccuseSheet cd={cd} clues={clues} onClose={() => setAccuseOpen(false)} onConfirm={accuse} />}
          </div>
        )}

        {phase === "solved" && cd && result && <Solved cd={cd} r={result} timerOn={timerOn} last={runMode === "single" || caseNo >= TOTAL_CASES} onNext={nextCase} onShare={share} total={total} />}
        {phase === "over" && <Over total={total} onRetry={() => startRun(runMode === "single" ? caseNo : 1, runMode)} onHome={() => setPhase("welcome")} />}
        {phase === "win" && <Win total={total} best={save.best} full={runMode === "full"} cd={cd} result={result} onShare={share} onAgain={() => startRun(1, "full")} onHome={() => setPhase("welcome")} />}

        {wrong && <WrongModal msg={wrong} lives={lives} extra={lives > 0} onClose={() => setWrong(null)} />}
        {toast && <div className="pointer-events-none absolute inset-x-0 top-16 z-[60] flex justify-center px-4"><div className={`pop w-full rounded-2xl px-4 py-2.5 text-center text-sm font-semibold shadow-2xl ${toast.tone === "good" ? "bg-emerald-500/95" : toast.tone === "bad" ? "bg-rose-600/95" : "glass-strong"}`}>{toast.text}</div></div>}
      </main>
    </div>
  );
}

/* ───────────────────────── screens ───────────────────────── */

function Welcome({ save, aiOn, timerOn, setTimerOn, onStart, onCase, loading }: { save: Save; aiOn: boolean | null; timerOn: boolean; setTimerOn: (b: boolean) => void; onStart: () => void; onCase: (n: number) => void; loading: boolean }) {
  const titles = ["The Missing Necklace", "The Vanishing Shagun Envelope", "The Lost Wedding Ring"];
  const occ = ["Mehendi", "Sangeet", "Baraat"];
  return (
    <div className="noscroll relative z-10 h-full overflow-y-auto">
      <div className="relative">
        <Lights className="absolute inset-x-0 top-0 z-10 h-9 w-full" />
        <Garland className="absolute inset-x-0 top-2 z-10 h-12 w-full opacity-90" />
        <div className="px-4 pt-10 safe-t"><Hero className="w-full drop-shadow-[0_20px_40px_rgba(232,54,143,.35)]" /></div>
      </div>
      <div className="px-5 pb-10">
        <div className="slideup mt-4 text-center">
          <div className="text-[11px] uppercase tracking-[.35em] text-gold/80">An AI detective game</div>
          <h1 className="font-display mt-1 text-[44px] leading-[1.02] gold-text drop-shadow">The Shaadi<br />Mystery</h1>
          <p className="mx-auto mt-3 max-w-xs text-sm text-white/75">Something precious just vanished at the big Indian wedding. Every guest is an AI with secrets. One of them is lying to your face.</p>
        </div>

        <button onClick={onStart} disabled={loading} className="btn-primary mt-6 w-full rounded-2xl py-4 text-lg disabled:opacity-60">{loading ? "Opening case file…" : "🔍 Start investigating"}</button>
        <a href="/play" className="mt-3 block w-full rounded-2xl border border-gold/60 bg-gradient-to-r from-amber-500/20 to-rose-500/20 py-4 text-center text-lg font-semibold text-gold">🎮 Play 3D Open-World Mode</a>
        <a href="/feedback" className="mt-3 block w-full rounded-2xl border border-white/30 py-3 text-center text-base font-semibold text-white">📝 Give feedback (1 minute)</a>
        <a href="/lastguest" className="mt-3 block w-full rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 py-4 text-center text-lg font-bold text-white">🎬 THE LAST GUEST · 45-min thriller</a>
        <a href="/doctor" className="mt-3 block w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-cyan-500 py-4 text-center text-lg font-bold text-white">🚑 DOCTOR DRIVING · ambulance rush</a>
        <a href="/drive" className="mt-3 block w-full rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-500 py-4 text-center text-lg font-bold text-white">🚗 CITY DRIVING SCHOOL · parking & missions</a>
        <div className="mt-2 flex items-center justify-between text-xs text-white/60">
          <span>🏆 Best run: <b className="text-gold">{save.best || "—"}</b></span>
          <button onClick={() => setTimerOn(!timerOn)} className="flex items-center gap-2"><span>Speed bonus</span><span className={`relative h-5 w-9 rounded-full transition ${timerOn ? "bg-rani" : "bg-white/20"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${timerOn ? "left-[18px]" : "left-0.5"}`} /></span></button>
        </div>

        <h2 className="font-display mt-8 text-xl gold-text">How to play</h2>
        <div className="mt-3 grid gap-2.5">
          {[
            ["👆", "Pick a suspect", "Tap a guest card, then type any question or tap a suggestion. They answer in character."],
            ["📓", "Collect clues", "Useful facts land in your notebook. Swipe left or right to switch between Suspects and Notebook."],
            ["⚖️", "Accuse with proof", "Choose the culprit AND the clue that proves it. Right: next case. Wrong: you lose a life."],
          ].map(([e, t, d]) => (
            <div key={t} className="glass flex gap-3 rounded-2xl p-3.5"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-2xl">{e}</div><div><div className="text-sm font-semibold">{t}</div><div className="text-xs leading-snug text-white/65">{d}</div></div></div>
          ))}
        </div>
        <div className="glass mt-3 rounded-2xl p-3.5 text-xs leading-relaxed text-white/75">
          <b className="text-gold">Rules.</b> Solve all 3 cases. You have <b>3 lives</b>; a wrong accusation costs one. Each case gives <b>1,000 points</b>, minus <b>50 per question</b>, plus <b>100 per clue</b>{timerOn ? ", plus a speed bonus" : ""}. Power-ups: <b>💍 Wedding Planner</b> (a hint per case, more after a mistake) and <b>🔍 Lie Detector</b> (check one answer per case).
        </div>

        <h2 className="font-display mt-8 text-xl gold-text">Case files</h2>
        <div className="mt-3 space-y-2">
          {titles.map((t, i) => {
            const open = i === 0 || save.solved.includes(i);
            return (
              <button key={t} disabled={!open} onClick={() => onCase(i + 1)} className={`glass flex w-full items-center gap-3 rounded-2xl p-3 text-left ${open ? "active:scale-[.98]" : "opacity-50"}`}>
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-rani/70 to-marigold/70 font-display text-xl">{i + 1}</div>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{t}</div><div className="text-[11px] text-white/55">{occ[i]} · {[3, 4, 5][i]} suspects · {[15, 12, 10][i]} questions</div></div>
                <div className="text-right text-[11px]">{open ? (save.cases[i + 1] ? <><div className="text-white/50">Best</div><b className="text-gold">{save.cases[i + 1]}</b></> : <span className="text-white/50">{i === 0 ? "Play" : "Replay"}</span>) : "🔒"}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-white/45"><Diya size={18} /><span className={`inline-block h-2 w-2 rounded-full ${aiOn ? "bg-emerald-400" : "bg-white/35"}`} aria-hidden />{aiOn === null ? "Checking…" : aiOn ? "AI on · suspects powered by Claude" : "Scripted mode · built-in case-file engine"}</div>
      </div>
    </div>
  );
}

function Intro({ cd, careful, lives, onGo }: { cd: PublicCase; careful: number; lives: number; onGo: () => void }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = setInterval(() => setShown((s) => Math.min(cd.scene.length, s + 3)), 22); return () => clearInterval(t); }, [cd.scene]);
  return (
    <div className="noscroll relative z-10 h-full overflow-y-auto px-5 pb-8 safe-t">
      <Lights className="absolute inset-x-0 top-0 h-9 w-full" />
      <div className="fadein pt-10 text-center"><div className="text-[11px] uppercase tracking-[.3em] text-gold/80">Case {cd.id} of 3 · {cd.occasion}</div><h1 className="font-display mt-1 text-4xl leading-tight gold-text">{cd.title}</h1><div className="mt-1 text-xs text-white/60">📍 {cd.venue}</div></div>
      <CaseArt id={cd.id} className="slideup mt-4 w-full rounded-3xl shadow-2xl ring-1 ring-gold/30" />
      <div className="glass mt-4 rounded-3xl p-4">
        <div className="mb-2 flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-full bg-rani/25 px-2.5 py-1">💎 {cd.stolen}</span><span className="rounded-full bg-white/10 px-2.5 py-1">🕘 {cd.when}</span>
        </div>
        <p className="min-h-[7.5rem] text-sm leading-relaxed text-white/90">{cd.scene.slice(0, shown)}<span className="opacity-50">{shown < cd.scene.length ? "▌" : ""}</span></p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="glass rounded-2xl p-2.5"><div className="text-xl">🕵️</div><b>{cd.suspects.length}</b><div className="text-white/55">suspects</div></div>
        <div className="glass rounded-2xl p-2.5"><div className="text-xl">❓</div><b>{cd.questionLimit}</b><div className="text-white/55">questions</div></div>
        <div className="glass rounded-2xl p-2.5"><div className="text-xl">❤️</div><b>{lives}</b><div className="text-white/55">lives</div></div>
      </div>
      <div className="glass mt-3 rounded-2xl p-3 text-center text-xs text-white/75"><b className="text-gold">Twist:</b> {cd.twist}{careful > 0 && <div className="mt-1 text-rani">⚡ You solved the last case fast, so suspects are {careful > 1 ? "extra" : "more"} careful this time.</div>}</div>
      <button onClick={onGo} className="btn-primary mt-5 w-full rounded-2xl py-4 text-lg">Open the case file →</button>
    </div>
  );
}

function ChatSheet({ s, cd, msgs, pending, speaking, left, detectorUsed, onAsk, onDetect, onReplay, onClose, onAccuse }: {
  s: PublicCase["suspects"][number]; cd: PublicCase; msgs: Msg[]; pending: boolean; speaking: boolean; left: number; detectorUsed: boolean;
  onAsk: (q: string) => void; onDetect: (m: Msg) => void; onReplay: (t: string, mood?: Mood) => void; onClose: () => void; onAccuse: () => void;
}) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const tts = ttsSupported(), stt = sttSupported();
  const [voiceOnly, setVoiceOnlyS] = useState(true);
  const [typing, setTyping] = useState(false);
  const [mic, setMic] = useState(false);
  const [heard, setHeard] = useState("");
  const [micErr, setMicErr] = useState("");
  const stopMic = useRef<() => void>(() => {});
  useEffect(() => { try { setVoiceOnlyS(localStorage.getItem("voiceOnly") !== "0"); } catch {} return () => stopMic.current(); }, []);
  const setVoiceOnly = (v: boolean) => { setVoiceOnlyS(v); try { localStorage.setItem("voiceOnly", v ? "1" : "0"); } catch {} };
  const hide = voiceOnly && tts;
  const toggleMic = () => {
    if (mic) { stopMic.current(); return; }
    if (pending || left <= 0) return;
    unlockVoice(); stopSpeaking(); setMicErr(""); setHeard(""); setMic(true);
    stopMic.current = listen({
      onInterim: setHeard,
      onFinal: (t) => { setHeard(""); onAsk(t); },
      onEnd: () => setMic(false),
      onError: (e) => { setMic(false); setMicErr(e === "not-allowed" || e === "service-not-allowed" ? "Mic blocked. Allow microphone access, or type instead." : e === "unsupported" ? "Voice input isn't supported in this browser. Type instead." : e === "no-speech" ? "Didn't catch that. Tap the mic and try again." : "Mic error. Try again or type."); },
    });
  };
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs.length, pending]);
  const chips = [`Where were you around ${cd.timeLabel}?`, "What did you see?", "Who looks suspicious?", ...s.suggested, "Are you lying to me?"];
  const send = (q: string) => { if (!q.trim() || pending || left <= 0) return; unlockVoice(); onAsk(q); setText(""); };
  return (
    <div className="slideup absolute inset-0 z-40 flex flex-col bg-[#1a0520]/97 backdrop-blur-xl">
      <div className="safe-t flex items-center gap-3 border-b border-white/10 px-3 pb-2">
        <button onClick={onClose} className="tap grid h-11 w-11 place-items-center rounded-full glass text-xl" aria-label="Back">‹</button>
        <div className="chat-face grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-b from-white/20 to-white/5 ring-2 ring-gold/60"><Face sid={s.id} look={s.look} size={56} talking={speaking || pending} uid={`c${s.id}`} /></div>
        <div className="min-w-0 flex-1"><div className="font-display text-lg leading-tight gold-text">{s.name}</div><div className="truncate text-[11px] text-white/60">{s.role}{(() => { const lm = [...msgs].reverse().find((x) => x.role === "s" && x.mood)?.mood; return lm ? <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${lm === "cornered" ? "bg-rose-600/80" : lm === "nervous" ? "bg-amber-500/80 text-black" : "bg-emerald-600/70"}`}>{lm === "cornered" ? "😰 cornered" : lm === "nervous" ? "😬 nervous" : "😌 calm"}</span> : null; })()}</div></div>
        <button onClick={() => setVoiceOnly(!voiceOnly)} className={`tap grid h-11 shrink-0 place-items-center rounded-full px-3 text-xs font-bold ${hide ? "glass" : "bg-gold/90 text-black"}`} aria-label="Toggle text">{hide ? "🔊 Voice" : "Aa Text"}</button>
        <div className="text-right text-xs leading-tight text-white/60"><b className={left <= 3 ? "text-rani" : "text-gold"}>{left}</b> left<br /><button onClick={onAccuse} className="tap -mr-1 px-1 font-semibold text-rani">Accuse ⚖️</button></div>
      </div>
      <div className="chat-body noscroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {msgs.length === 0 && <div className="glass fadein mx-auto max-w-[85%] rounded-2xl p-3 text-center text-xs text-white/65">You're face to face with <b className="text-gold">{s.name}</b>. Tap the mic and just talk. They'll answer out loud. Each question costs 50 points.</div>}
        {msgs.map((m) => (
          <div key={m.id} className={`fadein flex ${m.role === "p" ? "justify-end" : "justify-start gap-2"}`}>
            {m.role === "s" && <div className="mt-auto h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-gold/40"><Face sid={s.id} look={s.look} size={32} uid={`m${m.id}${s.id}`} /></div>}
            <div className="chat-msg max-w-[80%]">
              {m.role === "s" && hide ? (
                <button onClick={() => onReplay(m.text, m.mood)} className="bubble-suspect chat-text flex min-h-[44px] items-center gap-2.5 rounded-2xl px-3.5 py-2.5 active:scale-95">
                  <span className="flex h-4 items-end gap-[3px]">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="vbar" style={{ animationDelay: `${i * 0.1}s`, animationPlayState: speaking && m.id === msgs[msgs.length - 1].id ? "running" : "paused" }} />)}</span>
                  <span className="text-white/80">{speaking && m.id === msgs[msgs.length - 1].id ? "Speaking…" : "Tap to replay"}</span>
                </button>
              ) : <div className={`chat-text rounded-2xl px-3.5 py-2.5 leading-snug ${m.role === "p" ? "bubble-player" : "bubble-suspect"}`}>{m.text}</div>}
              {m.role === "s" && m.check && (
                <div className={`pop mt-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${m.check.verdict === "lie" ? "bg-rose-600/80" : m.check.verdict === "truth" ? "bg-emerald-600/80" : "bg-white/15"}`}>
                  {m.check.verdict === "lie" ? "🚨 " : m.check.verdict === "truth" ? "✅ " : "🔍 "}{m.check.note}
                </div>
              )}
              {m.role === "s" && !m.check && !detectorUsed && m.factIds !== undefined && m.id === msgs[msgs.length - 1].id && (
                <button onClick={() => onDetect(m)} className="tap mt-1.5 rounded-full border border-gold/50 px-3.5 text-xs text-gold active:scale-95">🔍 Use Lie Detector (once per case)</button>
              )}
            </div>
          </div>
        ))}
        {pending && <div className="flex items-end gap-2"><div className="h-8 w-8 overflow-hidden rounded-full bg-white/10"><Face sid={s.id} look={s.look} size={32} talking uid={`p${s.id}`} /></div><div className="bubble-suspect flex gap-1.5 rounded-2xl px-4 py-3">{[0, 1, 2].map((i) => <span key={i} className="dot h-2 w-2 rounded-full bg-gold" style={{ animationDelay: `${i * 0.16}s` }} />)}</div></div>}
        <div ref={end} />
      </div>
      <div className="safe-b border-t border-white/10 bg-black/20 px-3 pt-2">
        {left <= 0 ? (
          <button onClick={onAccuse} className="btn-primary w-full rounded-2xl py-3.5 text-base">No questions left. Make your accusation ⚖️</button>
        ) : (
          <>
            <div className="chat-chips noscroll -mx-3 mb-2 flex gap-2 overflow-x-auto px-3">{chips.map((c) => <button key={c} disabled={pending} onClick={() => send(c)} className="chip glass shrink-0 rounded-full px-4 text-sm text-white/90 active:scale-95 disabled:opacity-50">{c}</button>)}</div>
            {(mic || micErr) && <div className="mb-2 rounded-xl bg-black/30 px-3 py-2 text-center text-xs text-white/80">{mic ? (heard ? `“${heard}”` : "Listening… ask your question") : micErr}</div>}
            {stt && !typing ? (
              <div className="flex items-center gap-3 pb-1">
                <button onClick={() => setTyping(true)} className="tap glass grid h-12 w-12 shrink-0 place-items-center rounded-full text-lg" aria-label="Type instead">⌨️</button>
                <button onClick={toggleMic} disabled={pending} className={`btn-primary flex-1 rounded-full py-3.5 text-base disabled:opacity-50 ${mic ? "mic-live" : ""}`}>{pending ? "…thinking" : mic ? "⏹ Tap when done" : `🎙️ Tap & ask ${s.name.split(" ")[0]}`}</button>
              </div>
            ) : (
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
              {stt && <button type="button" onClick={() => setTyping(false)} className="tap glass grid h-12 w-12 shrink-0 place-items-center self-center rounded-full text-lg" aria-label="Use voice">🎙️</button>}
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder={`Ask ${s.name.split(" ")[0]} anything…`} className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-[16px] text-white placeholder:text-white/40 outline-none focus:border-gold/70" />
              <button disabled={pending || !text.trim()} className="btn-gold min-h-[48px] min-w-[48px] rounded-2xl px-5 text-lg disabled:opacity-40" aria-label="Send">➤</button>
            </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function AccuseSheet({ cd, clues, onClose, onConfirm }: { cd: PublicCase; clues: Clue[]; onClose: () => void; onConfirm: (suspectId: string, clueId: string) => void }) {
  const [sid, setSid] = useState<string | null>(null);
  const [cid, setCid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sus = cd.suspects.find((s) => s.id === sid);
  return (
    <div className="fadein absolute inset-0 z-40 flex items-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="slideup glass-strong noscroll max-h-[88%] w-full overflow-y-auto rounded-t-[28px] p-5 safe-b" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/25" />
        <h2 className="font-display text-2xl gold-text">Make your accusation</h2>
        <p className="mb-3 text-xs text-white/60">Pick the culprit, then the clue that proves it. A wrong accusation costs a life.</p>
        <div className="mb-1 text-[11px] uppercase tracking-widest text-gold/80">1 · Who did it?</div>
        <div className="grid grid-cols-3 gap-2">
          {cd.suspects.map((s) => (
            <button key={s.id} onClick={() => setSid(s.id)} className={`rounded-2xl p-2 text-center transition ${sid === s.id ? "bg-rani/40 ring-2 ring-rani" : "glass"}`}>
              <div className="mx-auto h-14 w-14 overflow-hidden rounded-full bg-white/10"><Face sid={s.id} look={s.look} size={56} uid={`a${s.id}`} /></div>
              <div className="mt-1 truncate text-[11px] font-semibold">{s.name.split(" ")[0]}</div>
            </button>
          ))}
        </div>
        <div className="mb-1 mt-4 text-[11px] uppercase tracking-widest text-gold/80">2 · Which clue proves it?</div>
        <div className="space-y-2">
          {clues.map((c) => (
            <button key={c.id} onClick={() => setCid(c.id)} className={`w-full rounded-2xl p-3 text-left text-xs leading-snug transition ${cid === c.id ? "bg-gold/25 ring-2 ring-gold" : "glass"}`}>{c.text}<div className="mt-0.5 text-[10px] text-white/45">from {c.from}</div></button>
          ))}
        </div>
        <button disabled={!sid || !cid || busy} onClick={async () => { setBusy(true); await onConfirm(sid!, cid!); setBusy(false); }} className="btn-primary mt-5 w-full rounded-2xl py-4 text-base disabled:opacity-40">{busy ? "Checking…" : sus ? `Accuse ${sus.name} ⚖️` : "Choose a suspect"}</button>
        <button onClick={onClose} className="mt-2 w-full py-2 text-sm text-white/60">Keep investigating</button>
      </div>
    </div>
  );
}

function WrongModal({ msg, lives, extra, onClose }: { msg: string; lives: number; extra: boolean; onClose: () => void }) {
  return (
    <div className="fadein absolute inset-0 z-[55] grid place-items-center bg-black/70 px-6 backdrop-blur-sm" onClick={onClose}>
      <div className="pop glass-strong w-full rounded-3xl p-6 text-center">
        <div className="text-5xl">💔</div>
        <h3 className="font-display mt-2 text-2xl text-rose-300">Wrong accusation!</h3>
        <p className="mt-2 text-sm text-white/80">{msg}</p>
        <div className="mt-3 flex justify-center gap-1">{[0, 1, 2].map((i) => <Heart key={i} filled={i < lives} />)}</div>
        {extra && <p className="mt-3 rounded-xl bg-white/10 p-2 text-xs text-gold">💍 The Wedding Planner is offering you an extra hint.</p>}
        <button className="btn-gold mt-5 w-full rounded-2xl py-3">{lives > 0 ? "Back to the case" : "Continue"}</button>
      </div>
    </div>
  );
}

function Solved({ cd, r, timerOn, last, onNext, onShare, total }: { cd: PublicCase; r: { thief: string; explanation: string; q: number; c: number; speed: number; score: number }; timerOn: boolean; last: boolean; onNext: () => void; onShare: () => void; total: number }) {
  const s = cd.suspects.find((x) => x.name === r.thief);
  return (
    <div className="noscroll relative z-10 h-full overflow-y-auto px-5 pb-8 safe-t">
      <Confetti />
      <div className="pt-8 text-center">
        <div className="stamp mx-auto inline-block rounded-xl border-4 border-emerald-400 px-4 py-1 font-display text-3xl tracking-widest text-emerald-300">CASE SOLVED</div>
        <h2 className="font-display mt-4 text-2xl gold-text">{cd.title}</h2>
      </div>
      {s && <div className="pop mx-auto mt-4 h-36 w-36 overflow-hidden rounded-full bg-white/10 ring-4 ring-gold/70"><Face sid={s.id} look={s.look} size={140} uid="solved" /></div>}
      <div className="mt-2 text-center"><div className="text-xs uppercase tracking-widest text-white/50">The culprit</div><div className="font-display text-3xl text-rose-300">{r.thief}</div></div>
      <div className="glass mt-4 rounded-2xl p-4 text-sm leading-relaxed text-white/85">{r.explanation}</div>
      <div className="glass mt-3 space-y-1.5 rounded-2xl p-4 text-sm">
        <Row k="Case solved" v="+1000" /><Row k={`Questions used (${r.q})`} v={`−${r.q * 50}`} bad /><Row k={`Clues found (${r.c})`} v={`+${r.c * 100}`} />{timerOn && <Row k="Speed bonus" v={`+${r.speed}`} />}
        <div className="mt-1 flex items-center justify-between border-t border-white/15 pt-2 font-display text-xl"><span>Case score</span><span className="gold-text">{r.score}</span></div>
        <div className="flex justify-between text-xs text-white/55"><span>Run total</span><span>{total}</span></div>
      </div>
      <button onClick={onNext} className="btn-primary mt-5 w-full rounded-2xl py-4 text-lg">{last ? "See final result 🏆" : "Next case →"}</button>
      <button onClick={onShare} className="glass mt-2 w-full rounded-2xl py-3 text-sm">📤 Share my score</button>
    </div>
  );
}
const Row = ({ k, v, bad }: { k: string; v: string; bad?: boolean }) => <div className="flex justify-between"><span className="text-white/70">{k}</span><b className={bad ? "text-rose-300" : "text-emerald-300"}>{v}</b></div>;

function Over({ total, onRetry, onHome }: { total: number; onRetry: () => void; onHome: () => void }) {
  return (
    <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="pop text-7xl">🏃‍♂️💨</div>
      <h2 className="font-display mt-4 text-4xl text-rose-300">The thief got away!</h2>
      <p className="mt-3 max-w-xs text-sm text-white/70">Three wrong accusations and the wedding party has had enough of your detective work. The shaadi goes on... and the culprit is still out there.</p>
      <div className="glass mt-5 rounded-2xl px-6 py-3"><div className="text-xs text-white/50">Points banked</div><div className="font-display text-3xl gold-text">{total}</div></div>
      <button onClick={onRetry} className="btn-primary mt-6 w-full rounded-2xl py-4 text-lg">Try again 🔁</button>
      <button onClick={onHome} className="mt-2 w-full py-3 text-sm text-white/60">Main menu</button>
    </div>
  );
}

function Win({ total, best, full, cd, result, onShare, onAgain, onHome }: { total: number; best: number; full: boolean; cd: PublicCase | null; result: { score: number } | null; onShare: () => void; onAgain: () => void; onHome: () => void }) {
  const score = full ? total : result?.score ?? total;
  const rank = score >= 3600 ? "Shaadi Sherlock 🕵️" : score >= 2800 ? "Inspector Mama-ji" : score >= 2000 ? "Rookie Detective" : "Baraati with a Magnifier";
  return (
    <div className="noscroll relative z-10 h-full overflow-y-auto px-6 pb-8 text-center safe-t">
      <Confetti />
      <Lights className="absolute inset-x-0 top-0 h-9 w-full" />
      <div className="pt-14"><div className="pop text-7xl">🏆</div>
        <h2 className="font-display mt-3 text-4xl gold-text">{full ? "All cases solved!" : "Case closed!"}</h2>
        <p className="mt-2 text-sm text-white/70">{full ? "The wedding is saved. The Malhotras, the Sharmas and the Kapoors all owe you mithai." : `You cracked "${cd?.title}".`}</p></div>
      <div className="glass mx-auto mt-6 rounded-3xl p-5"><div className="text-xs uppercase tracking-widest text-white/50">Final score</div><div className="font-display text-6xl gold-text">{score}</div><div className="mt-1 text-sm text-rani">{rank}</div>
        {full && <div className="mt-3 text-xs text-white/60">Best run: <b className="text-gold">{Math.max(best, score)}</b>{score >= best && score > 0 && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 font-bold text-[#3a1200]">NEW BEST!</span>}</div>}</div>
      <button onClick={onShare} className="btn-gold mt-6 w-full rounded-2xl py-4 text-base">📤 Share with a friend</button>
      <button onClick={onAgain} className="btn-primary mt-2 w-full rounded-2xl py-4 text-base">Play again & beat your score 🔁</button>
      <button onClick={onHome} className="mt-2 w-full py-3 text-sm text-white/60">Main menu / replay a case</button>
    </div>
  );
}
