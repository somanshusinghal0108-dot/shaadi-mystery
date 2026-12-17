import { NextResponse } from "next/server";
import { engineReply, paraphrase } from "@/lib/palaceData";
import { NPCS, CLUES } from "@/lib/palacePublic";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function POST(req: Request) {
  let b: any; try { b = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const npc = NPCS.find((n) => n.id === b?.npcId);
  const question = String(b?.question ?? "").slice(0, 300);
  if (!npc || !question) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const intent = ["where", "who", "why", "evidence", "free"].includes(b?.intent) ? b.intent : "free";
  const valid = new Set(CLUES.map((c) => c.id));
  const presented: string[] = (Array.isArray(b?.presented) ? b.presented : []).filter((x: any) => valid.has(x)).slice(0, 3);
  const history = (Array.isArray(b?.history) ? b.history : []).slice(-8).map((h: any) => ({ q: String(h?.q ?? "").slice(0, 200), intent: h?.intent ?? "free" }));
  const r = engineReply(npc.id, intent, question, presented, history);
  if (!r) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const ai = await paraphrase(npc.id, npc.name, npc.role, r.line, r.mood, question);
  return NextResponse.json({ answer: ai ?? r.line, mood: r.mood, grants: r.grants, susp: r.susp, note: r.note ?? null, mode: ai ? "ai" : "engine" });
}
