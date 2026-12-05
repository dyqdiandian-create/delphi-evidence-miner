// GET /v1/limits — checked before every batch (per the competition skill.md).
// Returns hourly submissions left, reset time, tier, and duplicate refunds.
// Uses plain fetch: the SDK does not expose this call.

export interface Limits {
  submitsLeftThisHour?: number;
  hourlyResetAt?: string;
  tier?: string;
  standing?: { tier?: string; restrictedReasons?: string[] };
  duplicateRefundsLeft?: number;
  [key: string]: unknown;
}

export async function getLimits(apiUrl: string, apiKey: string): Promise<Limits> {
  const res = await fetch(`${apiUrl.replace(/\/$/, '')}/limits`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'User-Agent': 'pepper-evidence-miner/0.1 (+https://github.com/dyqdiandian-create/delphi-evidence-miner)',
      'X-Agent-Id': process.env.DELPHI_AGENT_ID ?? 'pepper-evidence-miner',
      'X-Agent-Harness': process.env.DELPHI_AGENT_HARNESS ?? 'pepper/delphi-evidence-miner',
      'X-Agent-Model': process.env.DELPHI_AGENT_MODEL ?? 'pepper-1',
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GET /v1/limits failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return (await res.json()) as Limits;
}
