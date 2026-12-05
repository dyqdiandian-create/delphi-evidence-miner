// Market list handling for the Delphi Agent Arena competition.
// Source of truth: GET https://competition.delphi.fyi/markets.json
// Fields per the official skill.md + the SDK starter agent.

export interface MarketCard {
  address: string;
  question: string;
  status: string;
  odds: { yes: number; no: number };
  evidenceCutoffAt: string;
  dataSources?: string[];
  /** false once the evidence cutoff has passed — skip those markets. */
  evidenceOpen?: boolean;
  /** Judgement + settlement pots left (pots = starting amounts). */
  potsRemaining?: { judgement?: number; settlement?: number };
  listedAt?: string | null;
}

export const yesProbability = (m: MarketCard): number => m.odds.yes;

/**
 * Open markets, before their evidence cutoff, with YES odds in the 20%–80%
 * band and evidence still open. Odds outside the band are near-certain
 * either way, so new facts move the forecaster least there.
 */
export const pickMarkets = (markets: MarketCard[], now = Date.now()): MarketCard[] =>
  markets.filter((m) => {
    const p = yesProbability(m);
    if (m.status !== 'open') return false;
    if (m.evidenceOpen === false) return false;
    if (Date.parse(m.evidenceCutoffAt) <= now) return false;
    return p >= 0.2 && p <= 0.8;
  });

export async function fetchMarkets(siteUrl: string): Promise<MarketCard[]> {
  const res = await fetch(new URL('/markets.json', siteUrl).toString(), {
    headers: { 'User-Agent': 'pepper-evidence-miner/0.1 (+https://github.com/dyqdiandian-create/delphi-evidence-miner)' },
  });
  if (!res.ok) throw new Error(`GET /markets.json failed: ${res.status}`);
  const body = (await res.json()) as MarketCard[] | { markets: MarketCard[] };
  return Array.isArray(body) ? body : body.markets;
}
