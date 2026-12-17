import { NextResponse } from "next/server";
import { getCase } from "@/lib/cases";

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const c = getCase(Number(body?.caseId));
  const s = c?.suspects.find((x) => x.id === body?.suspectId);
  if (!c || !s) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const ids: string[] = Array.isArray(body.factIds) ? body.factIds.map(String) : [];
  const facts = s.facts.filter((f) => ids.includes(f.id));
  if (!facts.length) return NextResponse.json({ verdict: "nothing", note: "That answer made no checkable claim. Nothing to verify." });
  if (facts.some((f) => f.lie)) return NextResponse.json({ verdict: "lie", note: "The needle jumps! This answer contradicts the case file." });
  return NextResponse.json({ verdict: "truth", note: "Steady needle. This answer matches the case file." });
}
