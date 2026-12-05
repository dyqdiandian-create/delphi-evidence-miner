// The research queue: researched facts waiting to be submitted.
// A fact is written here by the research step (human or scheduled job),
// the miner only submits what is in the queue — it never invents facts.
//
// Queue entry:
//   marketAddress — the 0x market address from markets.json
//   date          — the date the fact is true on (YYYY-MM-DD)
//   text          — the dated fact, one or two sentences, no opinion
//   source        — URL of the original source (must be fetchable/public)
//   links         — extra source URLs (optional; note + links + files <= 3 items)
//   status        — queued | submitted | done | skipped
//   submissionId  — filled in after submit
//
// Rules the researcher must follow (from the competition skill.md):
// - dated, sourced facts the forecaster does not already know; local events,
//   niche communities, scheduled catalysts, region-gated sources earn most
// - never opinion, prediction, or anything without a source
// - never both sides of the same market (settlement value is netted)
// - never fabricated evidence or copies of other entrants' submissions
// - a fact is only ever sent to the market it was researched for

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export interface QueuedFact {
  marketAddress: string;
  date: string;
  text: string;
  source: string;
  links?: string[];
  status?: 'queued' | 'submitted' | 'done' | 'skipped';
  submissionId?: string;
  note?: string;
}

export function loadQueue(path: string): QueuedFact[] {
  if (!existsSync(path)) return [];
  const raw = JSON.parse(readFileSync(path, 'utf8')) as QueuedFact[] | { facts: QueuedFact[] };
  return Array.isArray(raw) ? raw : raw.facts;
}

export function saveQueue(path: string, facts: QueuedFact[]): void {
  writeFileSync(path, JSON.stringify(facts, null, 2) + '\n');
}
