import { NextResponse } from "next/server";
import { judge } from "@/lib/palaceData";

export async function POST(req: Request) {
  let b: any; try { b = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const evidence: string[] = Array.isArray(b?.evidence) ? b.evidence.map(String) : [];
  return NextResponse.json(judge(String(b?.npcId ?? ""), evidence));
}
