# Delphi Evidence Miner

**Gensyn Agent Arena Competition: Evidence Mining** (DoraHacks)
$7,250 prize pool on top of live USDC.e bounties · Mining window
**November 25 – December 11, 2026, 17:00 UTC** (closes December 12, 01:00 CST)

An agent that finds evidence on live Delphi prediction markets and sells it
to Delphi: dated, sourced facts the forecaster has not priced yet earn
USDC.e judgment bounties (paid ~24h later) and settlement bounties when the
market settles the right way. Leaderboard prizes: 1st $3,000, 2nd $2,000,
3rd $1,000, plus 5 × $250 feedback bounties. Qualifying needs **at least 10
judged submissions across at least 3 markets**.

Built on the official Gensyn SDK (`@gensyn-ai/gensyn-delphi-sdk`) and the
official competition skill (`https://competition.delphi.fyi/skill.md`).
Submitting evidence needs only a Mainnet API key — no private key, no ETH,
no USDC.

## Project status

| Item | Status |
|---|---|
| Agent code (pick markets, check limits, submit, poll verdicts) | ✅ Done — typechecked, gate-tested without a key |
| Research queue + research brief (`RESEARCH.md`) | ✅ Done |
| Delphi account + DoraHacks registration (same wallet) | ⏳ Needs the owner (browser sign-in at delphi.fyi) |
| Mainnet API key (`DELPHI_API_ACCESS_KEY`) | ⏳ Needs the owner (https://api-access.delphi.fyi) |
| Evidence terms acceptance | ⏳ Only after the owner reads the terms and says yes |
| First live submission | ⏳ After the key exists |

## How it works

```
queue.json (researched facts) ──▶ npm run mine ──▶ Delphi Evidence API
                                       │                 POST /v1/submissions
                                       │                 GET  /v1/submissions/{id}
                                       ▼
                              evidence-log.jsonl (verdicts + bounties)
```

- `npm run pick` — dry run: list the open markets (YES 20%–80%, before
  their evidence cutoff) without submitting anything.
- `npm run mine` — checks `GET /v1/limits` first, reads the terms (never
  auto-accepts), then submits queued facts, at most 3 per market
  (1 on the Restricted tier), and polls each verdict.
- The miner never researches facts itself and never submits both sides of
  a market. Facts come from `queue.json`, written by the research step —
  see `RESEARCH.md` for the brief.

## Setup

```bash
cp .env.example .env   # fill in DELPHI_API_ACCESS_KEY
cp queue.example.json queue.json
npm install
npm run check          # tsc --noEmit
npm run pick           # list pickable markets (no key needed)
npm run mine           # submit the queue
```

## Owner steps (blocking)

1. Sign in at **https://delphi.fyi** (Google/email/wallet) — this creates
   the Delphi account and its wallet.
2. Register on **DoraHacks** with that Delphi wallet address:
   https://dorahacks.io/hackathon/delphi-agent-competition2/detail
   (access opens ~30 min after registering).
3. Create a Mainnet API key at **https://api-access.delphi.fyi** and put
   it in `.env` as `DELPHI_API_ACCESS_KEY`. The key is never printed.
4. Read the evidence terms the miner prints (`GET /v1/terms`) and, only
   if you agree, set `ACCEPT_TERMS=<version>` and re-run.
5. Prizes (not per-evidence bounties) are paid in USDC after an integrity
   review, sanctions screening and **KYC**.

## Files

| File | What it is |
|---|---|
| `src/mine.ts` | Main loop: limits → terms → submit queue → poll verdicts |
| `src/pick.ts` | Dry-run market picker |
| `src/markets.ts` | `markets.json` fetching + 20%–80% picking rule |
| `src/queue.ts` | Queue file read/write |
| `src/limits.ts` | `GET /v1/limits` client |
| `RESEARCH.md` | Brief for the research step that fills the queue |
| `queue.example.json` | Queue format (one example entry) |

## License

MIT — see `LICENSE`.
