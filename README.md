# The Shaadi Mystery: an AI detective game

Mobile-first web game (Next.js + Tailwind). Question AI wedding guests, collect clues, catch the thief's lie, accuse with proof.

## Run
```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY to enable Claude suspects
npm run dev                   # http://localhost:3000
```
Without a key the game runs on the built-in case-file engine (same RAG retrieval, scripted in-character answers).

## Deploy (Vercel)
Push to GitHub, import in Vercel, add `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`) in Project Settings, Environment Variables (Production), then redeploy.
Check it: open `/api/status`. `{"ai":true}` means the key is set; the welcome screen shows "AI on", and `/api/ask` answers carry `"mode":"ai"`. If the key is set but answers still say `"mode":"engine"`, look in the Vercel logs for `[askClaude] Anthropic API <status>` lines.
Notes: Claude 5 models reject `temperature`/`top_p`/`top_k`, so the game sends none. The default model is `claude-haiku-5-5` with thinking off. `ANTHROPIC_BASE_URL` can point the game at a test server.

## How the AI works (matches the MVP doc)
1. `app/api/ask` receives suspect + question + recent history.
2. **RAG** (`lib/engine.ts` `retrieve`): from `lib/cases.ts` it picks only facts this suspect knows that match the question (keywords, Hinglish synonyms, time proximity). Slip-up facts stay hidden until the player has pressed hard enough.
3. Prompt is built with persona, retrieved facts, and whether the character is the thief/helper/secret-keeper. Claude replies as strict JSON.
4. **Safety check in code** (`guardAnswer`): blocks naming the thief, confessions, and prompt leaks.
5. **Clue finder** (`findClues`): a clue is credited only if the answer really states the fact.
6. **Adaptive difficulty**: quick solves make the next thieves more careful; a lost life gives the player an extra Wedding Planner hint.

The thief's identity and the proof-clue flags live only in server code. `/api/case` sends the browser names, looks and blurbs only. `/api/accuse` is decided by code, never by the AI.

## Playtesting (milestone)
Live build: https://shaadi-mystery.vercel.app. Players can leave feedback at `/feedback` (rating, did they catch the thief, what they liked, what was confusing). Responses are written to the server log as `PLAYTEST_FEEDBACK {json}` lines; no personal data is collected.
The public build uses drawn avatars only (no real photos).
