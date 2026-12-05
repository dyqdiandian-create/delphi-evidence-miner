// Dry-run helper: list the picked markets without submitting anything.
// Run: npm run pick
import 'dotenv/config';
import { fetchMarkets, pickMarkets } from './markets.js';

const SITE_URL = process.env.COMPETITION_SITE_URL || 'https://competition.delphi.fyi';

const markets = await fetchMarkets(SITE_URL);
const picked = pickMarkets(markets);
console.log(`${markets.length} competition markets listed, ${picked.length} picked (open, before cutoff, YES 20%-80%):`);
for (const m of picked) {
  console.log(`- ${(m.odds.yes * 100).toFixed(0)}% YES  ${m.address}  ${m.question}  (cutoff ${m.evidenceCutoffAt})`);
}
