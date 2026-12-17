"use client";
// Browser voice: speechSynthesis for the suspects' replies, SpeechRecognition for the player's questions.

export const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const sttSupported = () => typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

let voices: SpeechSynthesisVoice[] = [];
const loadVoices = () => { if (ttsSupported()) voices = window.speechSynthesis.getVoices(); };
if (typeof window !== "undefined" && ttsSupported()) { loadVoices(); window.speechSynthesis.onvoiceschanged = loadVoices; }

const FEMALE = /veena|heera|neerja|kalpana|swara|priya|aditi|raveena|samantha|karen|moira|tessa|zira|susan|fiona|female|google.*(hindi|india)/i;
const MALE = /rishi|ravi|prabhat|hemant|madhur|daniel|alex|fred|aaron|male/i;

function pickVoice(female: boolean) {
  if (!voices.length) loadVoices();
  const inLang = voices.filter((v) => /en[-_]IN|hi[-_]IN/i.test(v.lang));
  const pool = inLang.length ? inLang : voices.filter((v) => /^en/i.test(v.lang));
  const want = female ? FEMALE : MALE;
  return pool.find((v) => want.test(v.name)) ?? pool.find((v) => !(female ? MALE : FEMALE).test(v.name)) ?? pool[0] ?? null;
}

/** Warm up speech on a user tap so iOS/Safari lets us speak after the network reply arrives. */
export function unlockVoice() {
  if (!ttsSupported()) return;
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; window.speechSynthesis.speak(u); } catch {}
}

export function stopSpeaking() { if (ttsSupported()) window.speechSynthesis.cancel(); }

export function speak(text: string, o: { female: boolean; mood?: "calm" | "nervous" | "cornered"; onStart?: () => void; onEnd?: () => void }) {
  if (!ttsSupported()) { o.onEnd?.(); return; }
  const clean = text.replace(/\*[^*]*\*/g, " ").replace(/\p{Extended_Pictographic}/gu, "").replace(/\s+/g, " ").trim();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  const v = pickVoice(o.female);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-IN";
  const m = o.mood === "cornered" ? { p: 0.12, r: 0.22 } : o.mood === "nervous" ? { p: 0.06, r: 0.1 } : { p: 0, r: 0 };
  u.pitch = (o.female ? 1.12 : 0.88) + m.p; u.rate = 1.02 + m.r;
  let ended = false; const end = () => { if (!ended) { ended = true; o.onEnd?.(); } };
  u.onstart = () => o.onStart?.(); u.onend = end; u.onerror = end;
  window.speechSynthesis.speak(u);
  // Chrome sometimes stalls long utterances: nudge it.
  const keep = setInterval(() => { if (ended || !window.speechSynthesis.speaking) clearInterval(keep); else { window.speechSynthesis.pause(); window.speechSynthesis.resume(); } }, 10000);
}

export function listen(o: { onInterim: (t: string) => void; onFinal: (t: string) => void; onEnd: () => void; onError: (e: string) => void }) {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) { o.onError("unsupported"); return () => {}; }
  const r = new SR(); r.lang = "en-IN"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let final = "";
  r.onresult = (e: any) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) final += t; else interim += t; }
    o.onInterim((final + interim).trim());
  };
  r.onerror = (e: any) => o.onError(e.error || "error");
  r.onend = () => { o.onEnd(); if (final.trim()) o.onFinal(final.trim()); };
  try { r.start(); } catch { o.onError("start"); }
  return () => { try { r.stop(); } catch {} };
}
