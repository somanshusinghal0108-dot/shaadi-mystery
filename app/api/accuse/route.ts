import { NextResponse } from "next/server";
import { getCase } from "@/lib/cases";

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const c = getCase(Number(body?.caseId));
  const accused = c?.suspects.find((s) => s.id === body?.suspectId);
  if (!c || !accused) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const clue = c.clues.find((x) => x.id === body?.clueId);

  // The accusation is judged by code only. The AI never decides it.
  if (accused.id === c.thiefId) {
    if (clue?.proof) {
      return NextResponse.json({ correct: true, thief: accused.name, explanation: c.explanation });
    }
    return NextResponse.json({ correct: false, message: `Your gut is on the right person, but that clue doesn't prove it. Find evidence that actually ties ${accused.name.split(" ")[0]} to the crime.` });
  }
  if (c.helperId && accused.id === c.helperId) {
    return NextResponse.json({ correct: false, message: c.helperMessage ?? "That person helped, but isn't the main culprit." });
  }
  return NextResponse.json({ correct: false, message: `${accused.name} is innocent of the theft. Re-read your notebook for what doesn't add up.` });
}
