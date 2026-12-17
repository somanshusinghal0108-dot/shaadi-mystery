import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Playtest feedback. Each response is written to the server log as one JSON line (tag: PLAYTEST_FEEDBACK).
// No names, emails or other personal data are collected.
export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const rating = Math.round(Number(b?.rating));
  if (!(rating >= 1 && rating <= 5)) return NextResponse.json({ error: "rating required" }, { status: 400 });
  const clean = (v: unknown, n: number) => String(v ?? "").replace(/[\r\n]+/g, " ").slice(0, n);
  const entry = {
    t: new Date().toISOString(),
    rating,
    fun: clean(b?.fun, 400),
    confusing: clean(b?.confusing, 400),
    solved: ["yes", "no", "not-finished"].includes(b?.solved) ? b.solved : "not-finished",
    device: ["phone", "laptop"].includes(b?.device) ? b.device : "other",
  };
  console.log("PLAYTEST_FEEDBACK " + JSON.stringify(entry));
  return NextResponse.json({ ok: true });
}
