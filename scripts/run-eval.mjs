// Real release-gate evaluation against a deployed AgentSquad API.
// Usage:
//   EVAL_BASE_URL=https://enterprise-agent-squad-v2.vercel.app \
//   EVAL_INVITE_CODE=<invite> node scripts/run-eval.mjs [--mode quick|deep|both] [--limit N]
//
// No mocks. For each row of tests/eval/comparison-set.md it performs one real request per
// mode, validates provenance invariants, and writes retained output to tests/eval/results/.
// Claim-support review is a separate step (scripts/review-eval.mjs) using a different model.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = (process.env.EVAL_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const INVITE = process.env.EVAL_INVITE_CODE || '';
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(name);
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback;
};
const modeArg = arg('--mode', 'both');
const limit = Number(arg('--limit', '0')) || 0;
const pauseMs = Number(arg('--pause', '12000')) || 0;
const outDir = path.join(root, 'tests', 'eval', 'results');
fs.mkdirSync(outDir, { recursive: true });

function parseComparisonSet() {
  const md = fs.readFileSync(path.join(root, 'tests', 'eval', 'comparison-set.md'), 'utf8');
  const rows = [];
  for (const line of md.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!/^\|\s*\d+\s*\|/.test(trimmed)) continue;
    const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
    if (cells.length < 5) continue;
    const [n, competitors, market, geography, timeframe] = cells;
    const split = competitors.split(',').map((c) => c.trim()).filter(Boolean);
    const clean = (v) => (v && v !== '—' ? v : undefined);
    rows.push({
      id: Number(n),
      competitors: split,
      market: market.replace(/\s+market$/i, '').trim(),
      geography: clean(geography),
      timeframe: clean(timeframe),
    });
  }
  return rows;
}

function stripCodeFence(text) {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

async function runOne(row, mode) {
  // One retry on a transient provider failure (502, or a 422 with no evidence at all,
  // which happens when the search provider is rate limited) with a backoff; semantic
  // rejections (422 with evidence) are final.
  let result = await requestOnce(row, mode);
  const transient =
    !result.ok &&
    (result.status === 502 || (result.status === 422 && (result.evidence?.length ?? 0) === 0));
  if (transient) {
    await new Promise((resolve) => setTimeout(resolve, 15000));
    result = await requestOnce(row, mode);
  }
  return result;
}

async function requestOnce(row, mode) {
  const started = Date.now();
  const body = {
    competitors: row.competitors,
    market: row.market,
    ...(row.geography ? { geography: row.geography } : {}),
    ...(row.timeframe ? { timeframe: row.timeframe } : {}),
    mode,
    inviteId: INVITE,
  };
  try {
    const response = await fetch(`${BASE_URL}/api/research`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ ...body, stream: true }),
      signal: AbortSignal.timeout(120_000),
    });
    const latencyMs = Date.now() - started;
    if (!response.ok) {
      let error = '';
      try { error = (await response.json()).error || ''; } catch { /* ignore */ }
      return { row: row.id, mode, status: response.status, ok: false, error, latencyMs };
    }
    const text = await response.text();
    const events = [];
    for (const chunk of text.split('\n\n')) {
      const trimmed = chunk.trim();
      if (!trimmed) continue;
      const eventMatch = /^event: (.+)$/m.exec(trimmed);
      const dataMatch = /^data: (.+)$/m.exec(trimmed);
      if (!eventMatch || !dataMatch) continue;
      events.push({ event: eventMatch[1].trim(), data: JSON.parse(dataMatch[1]) });
    }
    const report = events.find((e) => e.event === 'report')?.data;
    const errEvent = events.find((e) => e.event === 'error')?.data;
    if (!report) {
      return {
        row: row.id,
        mode,
        status: response.status,
        ok: false,
        error: errEvent?.error || 'no report event',
        stages: events.filter((e) => e.event === 'stage').map((e) => e.data.stage),
        evidence: errEvent?.evidence || [],
        uncertainties: errEvent?.uncertainties || [],
        latencyMs,
      };
    }
    return {
      row: row.id,
      mode,
      status: response.status,
      ok: true,
      latencyMs,
      stages: events.filter((e) => e.event === 'stage').map((e) => e.data.stage),
      complete: report.complete,
      evidence: report.evidence,
      recommendation: report.recommendation,
      claims: report.claims || [],
      uncertainties: report.uncertainties,
    };
  } catch (err) {
    return {
      row: row.id,
      mode,
      status: 0,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      latencyMs: Date.now() - started,
    };
  }
}

// Provenance invariants on one returned report.
export function validateReport(result) {
  const issues = [];
  if (!result.ok) issues.push('request failed');
  const evidence = Array.isArray(result.evidence) ? result.evidence : [];
  const byId = new Map(evidence.map((e) => [e.citationId, e]));
  const ids = evidence.map((e) => e.citationId);
  if (new Set(ids).size !== ids.length) issues.push('duplicate evidence citationIds');
  for (const e of evidence) {
    let url;
    try { url = new URL(e.url); } catch { issues.push(`invalid url: ${e.url}`); continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') issues.push(`non-http url: ${e.url}`);
    if (!e.excerpt || !e.excerpt.trim()) issues.push(`empty excerpt for ${e.citationId}`);
  }
  const recommendation = result.recommendation || '';
  const markers = [...recommendation.matchAll(/\[(cite-[\w-]+(?:\s*,\s*cite-[\w-]+)*)\]/g)]
    .flatMap((m) => m[1].split(',').map((s) => s.trim()));
  for (const marker of markers) {
    if (!byId.has(marker)) issues.push(`recommendation cites unknown source: ${marker}`);
  }
  const claims = Array.isArray(result.claims) ? result.claims : [];
  let claimCount = 0;
  for (const claim of claims) {
    claimCount += 1;
    if (!Array.isArray(claim.citationIds) || claim.citationIds.length === 0) {
      issues.push(`claim without citation: ${String(claim.text).slice(0, 60)}`);
      continue;
    }
    for (const id of claim.citationIds) {
      if (!byId.has(id)) issues.push(`claim cites unknown source: ${id}`);
    }
  }
  // Any cite-id token appearing anywhere in the recommendation without being a real marker.
  for (const m of recommendation.matchAll(/\bcite-[\w-]+\b/g)) {
    if (!byId.has(m[0])) issues.push(`dangling citation token in recommendation: ${m[0]}`);
  }
  return {
    issues,
    claimCount,
    evidenceCount: evidence.length,
    markerCount: markers.length,
    validCitations: issues.filter((i) => /citation|cites unknown|dangling/.test(i)).length === 0,
  };
}

async function main() {
  if (!INVITE) {
    console.error('EVAL_INVITE_CODE is required');
    process.exit(2);
  }
  const rows = parseComparisonSet().slice(0, limit || undefined);
  const modes = modeArg === 'both' ? ['quick', 'deep'] : [modeArg];
  console.log(`Evaluating ${rows.length} rows x ${modes.join(', ')} against ${BASE_URL}`);
  for (const mode of modes) {
    const results = [];
    for (const row of rows) {
      const result = await runOne(row, mode);
      const validation = validateReport(result);
      const record = {
        ...result,
        validation,
        averageClaimSupport: undefined,
      };
      results.push(record);
      console.log(
        `${mode} #${row.id} ${result.ok ? 'ok' : 'FAIL'} status=${result.status} ` +
          `ms=${result.latencyMs} evidence=${validation.evidenceCount} claims=${validation.claimCount} ` +
          `issues=${validation.issues.length}${result.error ? ` error=${result.error}` : ''}`,
      );
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
    const file = path.join(outDir, `${mode}.json`);
    fs.writeFileSync(
      file,
      JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl: BASE_URL, mode, results }, null, 2),
    );
    const okCount = results.filter((r) => r.ok && r.complete !== false).length;
    const totalIssues = results.reduce((n, r) => n + r.validation.issues.length, 0);
    console.log(
      `\n${mode.toUpperCase()} summary: ${okCount}/${results.length} complete reports; ` +
        `${totalIssues} provenance issues; median latency ` +
        `${[...results].map((r) => r.latencyMs).sort((a, b) => a - b)[Math.floor(results.length / 2)]}ms\n`,
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
