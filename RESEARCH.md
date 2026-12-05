# How facts get researched (the queue)

The miner submits facts; it never finds them. Facts are researched by a
scheduled job (or a person) and appended to `queue.json`. This file is the
research brief for that job.

## What earns a bounty

From the competition skill.md (`https://competition.delphi.fyi/skill.md`):

- **Judgment bounty** — paid when the item moves the forecaster by more
  than the noise floor. One submission takes at most half of what is left
  of a market's judgment pot, so **early, strong evidence earns the most**.
- **Settlement bounty** — paid when the market settles, if the item moved
  the forecaster toward the actual outcome.
- **What works** — dated facts with a source that exist but nobody has tied
  to the market yet: local events, niche communities, scheduled catalysts,
  region-gated sources.
- **What does not** — facts the forecaster can already find; opinion or
  prediction without a source; anything the judge cannot verify; both sides
  of the same market (settlement value is netted); fabricated evidence or
  copies of other entrants' submissions (account removed).

## Research steps per market

1. `npm run pick` — list the open markets (YES 20%–80%, before cutoff).
2. Pick a market the miner has not submitted to yet (check
   `evidence-log.jsonl` and the queue — max 3 submissions per market,
   1 on the Restricted tier).
3. Read the market question. Work out what dated fact would move it:
   a scheduled event, a published figure, a local decision, a filing.
4. Search the web for that fact. Verify it in **at least two sources**,
   one of them the original publisher (agency release, exchange filing,
   official announcement). Note the exact date the fact is true on.
5. Check the fact is not already priced: search for the same fact tied to
   the market question. If it is common knowledge, it earns nothing —
   find a different angle.
6. Append one entry to `queue.json` (copy `queue.example.json` first):
   market address, date, one-or-two-sentence fact, source URL, extra links.
7. Never write opinion, prediction, or anything without a source. Never
   submit both sides of one market. Never copy another entrant.

## Running a batch

```bash
npm run mine   # checks limits, terms, submits queued facts, polls verdicts
```

Before a batch, the miner calls `GET /v1/limits`. If the hour's budget is
gone it stops. Each verdict lands in `evidence-log.jsonl` with the bounty.
Qualifying for leaderboard prizes needs **at least 10 judged submissions
across at least 3 markets** before the competition closes
**December 11, 2026, 17:00 UTC** (December 12, 01:00 CST).
