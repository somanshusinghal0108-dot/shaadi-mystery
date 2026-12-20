import { NextResponse } from "next/server";
import { getCase } from "@/lib/cases";
import { askClaude, buildSystemPrompt, countPressure, engineAnswer, findClues, guardAnswer, isOffTopic, retrieve } from "@/lib/engine";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const c = getCase(Number(body?.caseId));
  const s = c?.suspects.find((x) => x.id === body?.suspectId);
  const question = String(body?.question ?? "").trim().slice(0, 300);
  if (!c || !s || !question) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const history: { q: string; a: string }[] = (Array.isArray(body.history) ? body.history : [])
    .slice(-6)
    .map((h: any) => ({ q: String(h?.q ?? "").slice(0, 300), a: String(h?.a ?? "").slice(0, 600) }));
  const careful = Math.max(0, Math.min(2, Number(body?.careful) || 0));
  const press = countPressure(history, question);

  // 1) Retrieval: only facts THIS suspect knows that match the question
  const names = c.suspects.filter((x) => x.id !== s.id).flatMap((x) => x.name.toLowerCase().split(/\s+/));
  const hits = retrieve(s, question, press, careful, names);
  const offTopic = isOffTopic(question, hits, names);
  const promptFacts = offTopic ? [] : hits.slice(0, 4).map((h) => h.fact);
  const alibi = s.facts.find((f) => f.tags.includes("alibi") && !f.slip);
  if (!offTopic && alibi && !promptFacts.includes(alibi)) promptFacts.push(alibi);

  // 2) AI answer (Claude) with graceful fallback to the case-file engine
  let answer = "";
  let usedIds: string[] = [];
  let mode: "ai" | "engine" = "engine";
  const ai = await askClaude({ system: buildSystemPrompt(c, s, promptFacts, careful, offTopic), history, question });
  if (ai) {
    answer = ai.answer;
    usedIds = offTopic ? [] : ai.used.filter((id) => promptFacts.some((f) => f.id === id));
    mode = "ai";
  } else {
    const e = engineAnswer(s, question, press, careful, names);
    answer = e.answer;
    usedIds = e.used.map((f) => f.id);
  }

  // 3) Safety check, done by code
  const g = guardAnswer(c, s, answer);
  if (!g.ok) usedIds = [];
  answer = g.answer;

  // 4) Clue finder
  const used = s.facts.filter((f) => usedIds.includes(f.id));
  const clues = findClues(c, used, answer).map((cl) => ({ ...cl, from: s.name }));

  // 5) Mood: derived from pressure and whether they just told a lie or slipped. Drives the voice and the face.
  const usedLie = used.some((f) => f.lie), usedSlip = used.some((f) => f.slip);
  const stress = press + (usedLie ? 1 : 0) + (usedSlip ? 2 : 0);
  const mood: "calm" | "nervous" | "cornered" = usedSlip || stress >= 3 ? "cornered" : stress >= 1 ? "nervous" : "calm";

  return NextResponse.json({ answer, factIds: usedIds, clues, mode, mood });
}
