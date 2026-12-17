import { NextResponse } from "next/server";
import { CASES, getCase, publicCase } from "@/lib/cases";

export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ count: CASES.length, cases: CASES.map((c) => ({ id: c.id, title: c.title, occasion: c.occasion })) });
  const c = getCase(id);
  if (!c) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(publicCase(c));
}
