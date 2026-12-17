"use client";
import { useState } from "react";

export default function Feedback() {
  const [rating, setRating] = useState(0);
  const [fun, setFun] = useState("");
  const [confusing, setConfusing] = useState("");
  const [solved, setSolved] = useState("not-finished");
  const [device, setDevice] = useState("phone");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function send() {
    if (!rating) return;
    setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rating, fun, confusing, solved, device }) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  }

  const box = "w-full rounded-xl bg-white/10 p-3 text-white placeholder-white/40 outline-none";
  const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-amber-400 text-black" : "bg-white/10 text-white"}`;

  if (state === "done") return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center p-6 text-center text-white">
      <div className="text-5xl">🙏</div>
      <h1 className="mt-3 text-2xl font-bold">Thank you!</h1>
      <p className="mt-2 text-white/70">Your feedback was saved.</p>
      <a href="/" className="mt-6 rounded-2xl bg-rose-600 px-6 py-3 font-bold">Back to the game</a>
    </main>
  );

  return (
    <main className="mx-auto min-h-screen max-w-md space-y-5 p-6 text-white">
      <h1 className="text-2xl font-bold">Playtest feedback</h1>
      <p className="text-sm text-white/70">Takes 1 minute. No name or email needed.</p>
      <div>
        <div className="mb-2 font-semibold">How much did you enjoy it?</div>
        <div className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(n)} className={chip(rating === n)}>{n} ★</button>)}</div>
      </div>
      <div>
        <div className="mb-2 font-semibold">Did you catch the thief?</div>
        <div className="flex gap-2">{[["yes", "Yes"], ["no", "No"], ["not-finished", "Didn't finish"]].map(([v, l]) => <button key={v} onClick={() => setSolved(v)} className={chip(solved === v)}>{l}</button>)}</div>
      </div>
      <div>
        <div className="mb-2 font-semibold">Played on</div>
        <div className="flex gap-2">{[["phone", "Phone"], ["laptop", "Laptop"]].map(([v, l]) => <button key={v} onClick={() => setDevice(v)} className={chip(device === v)}>{l}</button>)}</div>
      </div>
      <div><div className="mb-2 font-semibold">What did you like?</div><textarea className={box} rows={3} maxLength={400} value={fun} onChange={(e) => setFun(e.target.value)} placeholder="e.g. talking to the suspects" /></div>
      <div><div className="mb-2 font-semibold">What was confusing or broken?</div><textarea className={box} rows={3} maxLength={400} value={confusing} onChange={(e) => setConfusing(e.target.value)} placeholder="e.g. I didn't know how to accuse" /></div>
      <button onClick={send} disabled={!rating || state === "sending"} className="w-full rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 py-4 text-lg font-bold disabled:opacity-40">{state === "sending" ? "Sending…" : "Send feedback"}</button>
      {state === "error" && <p className="text-center text-sm text-red-300">Could not send. Please try again.</p>}
    </main>
  );
}
