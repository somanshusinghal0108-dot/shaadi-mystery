import { NextResponse } from "next/server";
import { getCase } from "@/lib/cases";

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const c = getCase(Number(body?.caseId));
  if (!c) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const i = Math.max(0, Math.min(c.hints.length - 1, Number(body?.index) || 0));
  return NextResponse.json({ hint: c.hints[i] });
}
