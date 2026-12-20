import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const maxDuration = 20;

// Dispatcher AI: writes one patient emergency per call. Uses Claude when ANTHROPIC_API_KEY is set,
// otherwise returns { mode: "template" } and the client uses its built-in stories.
export async function POST(req: Request) {
  let b: any = {}; try { b = await req.json(); } catch {}
  const n = Math.max(0, Math.min(99, Number(b?.n) || 0));
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ mode: "template" });
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5", max_tokens: 260, ...(/haiku/i.test(process.env.ANTHROPIC_MODEL || "haiku") ? { thinking: { type: "disabled" } } : {}), // Claude 5 rejects temperature; thinking would eat the token cap
       
        system: "You are the dispatcher for a rainy-night Indian city ambulance. Invent ONE realistic, non-graphic medical emergency. Reply ONLY JSON: {\"name\":string (Indian first name),\"age\":number,\"issue\":string (max 6 words),\"radio\":string (dispatcher radio line, max 24 words, urgent, mentions the patient),\"thanks\":string (what the patient or family says after being saved, max 16 words)}. Rising urgency as case number grows. No gore.",
        messages: [{ role: "user", content: `Case number ${n + 1}. Make it different from typical ones.` }],
      }),
    });
    if (!res.ok) return NextResponse.json({ mode: "template" });
    const d = await res.json(); const m = String((Array.isArray(d?.content) ? d.content : []).filter((b: any) => b?.type === "text").map((b: any) => b.text).join("")).match(/\{[\s\S]*\}/);
    if (!m) return NextResponse.json({ mode: "template" });
    const p = JSON.parse(m[0]);
    const s = (v: any, l: number) => String(v ?? "").slice(0, l);
    if (!p.name || !p.radio) return NextResponse.json({ mode: "template" });
    return NextResponse.json({ mode: "ai", name: s(p.name, 20), age: Number(p.age) || 40, issue: s(p.issue, 50), radio: s(p.radio, 200), thanks: s(p.thanks, 120) });
  } catch { return NextResponse.json({ mode: "template" }); } finally { clearTimeout(t); }
}
