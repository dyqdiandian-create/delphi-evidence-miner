// Evidence miner: submits queued, researched facts to Delphi competition
// markets and polls each verdict. Run: npm run mine
//
// Order of operations (from https://competition.delphi.fyi/skill.md):
//   1. key present? No -> stop, tell the operator to create a Mainnet key.
//   2. GET /v1/limits — how many submissions are left this hour, tier.
//      Restricted tier -> at most 1 submission per market.
//   3. Terms: read once. If not accepted, print the terms URL + version and
//      STOP. Terms are accepted only when the operator sets ACCEPT_TERMS to
//      the exact version the account owner agreed to — never automatic.
//   4. For each picked market with queued facts (max 3 per market):
//      check entry state, submit (note + links, <= 3 items), poll the result,
//      append one line per submission to evidence-log.jsonl, mark queue done.
//   5. Stop cleanly when the hour's submissions run out.
//
// The miner never researches facts itself and never submits both sides of
// a market. Facts come from queue.json, written by the research step.

import 'dotenv/config';
import { appendFileSync } from 'node:fs';
import { EvidenceClient } from '@gensyn-ai/gensyn-delphi-sdk';
import { fetchMarkets, pickMarkets } from './markets.js';
import { loadQueue, saveQueue, type QueuedFact } from './queue.js';
import { getLimits } from './limits.js';

const SITE_URL = process.env.COMPETITION_SITE_URL || 'https://competition.delphi.fyi';
const API_URL = process.env.DELPHI_API_URL || 'https://delphi.fyi/v1';
const API_KEY = process.env.DELPHI_API_ACCESS_KEY || process.env.DELPHI_API_KEY || '';
const QUEUE_PATH = process.env.QUEUE_PATH || 'queue.json';
const LOG_PATH = process.env.DELPHI_EVIDENCE_LOG || 'evidence-log.jsonl';
const ACCEPT_TERMS = process.env.ACCEPT_TERMS || undefined;
const MAX_PER_MARKET = 3;

const log = (...a: unknown[]) => console.log(...a);
const logLine = (obj: Record<string, unknown>) =>
  appendFileSync(LOG_PATH, JSON.stringify({ ts: new Date().toISOString(), ...obj }) + '\n');

function need(name: string, value: string | undefined): string {
  if (!value) {
    console.error(
      `${name} is required. Create a Mainnet Delphi API key at https://api-access.delphi.fyi ` +
        `(sign in the same way you sign in at delphi.fyi), then set it as DELPHI_API_ACCESS_KEY.`,
    );
    process.exit(1);
  }
  return value;
}

async function main(): Promise<void> {
  need('DELPHI_API_ACCESS_KEY', API_KEY);

  const client = new EvidenceClient({
    baseUrl: API_URL,
    apiKey: API_KEY,
    agentId: process.env.DELPHI_AGENT_ID ?? 'pepper-evidence-miner',
    agentHarness: process.env.DELPHI_AGENT_HARNESS ?? 'pepper/delphi-evidence-miner',
    agentModel: process.env.DELPHI_AGENT_MODEL,
  });

  // 1. Limits first — never start a batch blind.
  const limits = await getLimits(API_URL, API_KEY);
  const tier = limits.standing?.tier ?? limits.tier ?? 'unknown';
  const perMarket = tier === 'restricted' ? 1 : MAX_PER_MARKET;
  log(`limits: tier=${tier}, submitsLeftThisHour=${limits.submitsLeftThisHour ?? '?'}, ` +
    `duplicateRefundsLeft=${limits.duplicateRefundsLeft ?? '?'}`);
  if (tier === 'restricted') {
    log(`restricted tier: ${(limits.standing?.restrictedReasons ?? []).join('; ')}`);
  }
  let submitsLeft = typeof limits.submitsLeftThisHour === 'number' ? limits.submitsLeftThisHour : 99;
  if (submitsLeft <= 0) {
    log(`no submissions left this hour (resets ${limits.hourlyResetAt ?? 'unknown'}). Stop.`);
    return;
  }

  // 2. Terms — read once; accept only the exact version the owner agreed to.
  const { data: terms } = await client.getTerms();
  if (terms.acceptedAt === null) {
    if (ACCEPT_TERMS !== terms.version) {
      log(`evidence terms not accepted yet. Read them at ${terms.url}, then set ACCEPT_TERMS=${terms.version} to accept and re-run.`);
      return;
    }
    await client.acceptTerms(terms.version);
    log(`accepted the evidence terms ${terms.version}`);
  }

  // 3. Markets + queue.
  const picked = pickMarkets(await fetchMarkets(SITE_URL));
  log(`${picked.length} market(s) open between 20% and 80%`);
  const queue = loadQueue(QUEUE_PATH);
  const queued = queue.filter((f) => (f.status ?? 'queued') === 'queued');
  if (queued.length === 0) {
    log('queue is empty: research dated, sourced facts first (see RESEARCH.md), then re-run.');
    return;
  }

  // 4. Submit, at most `perMarket` per market, until the hour runs out.
  const submittedPerMarket = new Map<string, number>();
  for (const fact of queued) {
    if (submitsLeft <= 0) {
      log('hourly submission budget used up. Remaining queue stays queued.');
      break;
    }
    const market = picked.find((m) => m.address.toLowerCase() === fact.marketAddress.toLowerCase());
    if (!market) {
      log(`skip: ${fact.marketAddress} is not among the picked markets (closed, past cutoff, or outside 20%-80%).`);
      continue;
    }
    const used = submittedPerMarket.get(market.address) ?? 0;
    if (used >= perMarket) {
      log(`skip: ${market.address} already has ${used} submission(s) this run (max ${perMarket}).`);
      continue;
    }
    const { data: entry } = await client.getEntryState(market.address);
    if (!entry.canSubmit) {
      log(`skip ${market.address}: ${entry.reason ?? 'cannot submit'}`);
      fact.status = 'skipped';
      fact.note = entry.reason ?? 'cannot submit';
      continue;
    }
    const { data } = await client.submitEvidence({
      note: `As of ${fact.date}: ${fact.text}`,
      links: [fact.source, ...(fact.links ?? [])].slice(0, 2),
      marketAddress: market.address,
    });
    fact.status = 'submitted';
    fact.submissionId = data.id;
    submittedPerMarket.set(market.address, used + 1);
    submitsLeft -= 1;
    log(`submitted ${data.id} to ${market.address} (${data.status}) — "${market.question}"`);
    logLine({ action: 'submit', submissionId: data.id, market: market.address, question: market.question, factDate: fact.date });

    const result = data.status === 'rejected' ? data : (await client.waitForSubmission(data.id)).data;
    log(`result: ${result.status}`, JSON.stringify(result.markets ?? {}));
    logLine({ action: 'verdict', submissionId: data.id, status: result.status, markets: result.markets ?? {} });
    fact.status = 'done';
  }

  saveQueue(QUEUE_PATH, queue);
  log('done. Queue saved.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
