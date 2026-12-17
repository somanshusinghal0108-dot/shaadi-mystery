import { NextResponse } from "next/server";
import { LINKS } from "@/lib/palaceData";

export async function POST(req: Request) {
  let b: any; try { b = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const a = String(b?.a ?? ""), c = String(b?.b ?? "");
  const have: string[] = Array.isArray(b?.have) ? b.have.map(String) : [];
  const l = LINKS.find((x) => (x.a === a && x.b === c) || (x.a === c && x.b === a));
  if (!l || !l.need.every((n) => have.includes(n))) return NextResponse.json({ ok: false, text: "Nothing you have found connects these two. Keep investigating." });
  return NextResponse.json({ ok: true, kind: l.kind, text: l.text });
}
