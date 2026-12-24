// Independent claim-support review for retained eval results.
// Uses a different model family (Qwen on Groq) from the synthesis model (gpt-oss)
// and does not share the pipeline's prompts. Writes tests/eval/results/<mode>.review.json.
//
// Usage: REVIEW_LLM_API_KEY=<key> node scripts/review-eval.mjs [--mode quick|deep|both]
//        [--model qwen/qwen3.8-27b] [--pause 8000]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'tests', 'eval', 'results');
const API_KEY = process.env.REVIEW_LLM_API_KEY || '';
const BASE_URL = process.env.REVIEW_LLM_BASE_URL || 'https://api.groq.com/openai/v1';
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(name);
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback;
};
const modeArg = arg('--mode', 'both');
const model = arg('--model', 'qwen/qwen3.8-27b');
const pauseMs = Number(arg('--pause', '8000')) || 0;

const SYSTEM = `You are an independent factual reviewer. For each claim, decide whether the provided source excerpt(s) directly support it.
A claim is supported only if the excerpt itself states or directly entails the claim. A faithful paraphrase of an explicit statement is supported.
Numbers, prices, dates, percentages, currencies and countries must appear in the cited excerpt to count as supported.
Statements that are reasonable outside inferences, predictions, or generalisations go beyond the excerpt and are NOT supported.
Return strict JSON only: {"reviews":[{"id":"<claim id>","supported":true,"reason":"one short sentence"}]}
Return exactly one review per claim id provided.`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseJson(text) {
  let t = text.trim();
  if (t.startsWith('```')) t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(t.slice(start, end + 1)); } catch { return null; }
}

async function callModel(messages, attempt = 0) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0,
      max_tokens: 1200,
      response_format: { type: 'json_object' },
    }),
  });
  if (res.status === 429 && attempt < 3) {
    const retry = res.headers.get('retry-after');
    const reset = res.headers.get('x-ratelimit-reset-tokens');
    const parse = (v) => {
      if (!v) return null;
      const m = /^(\d+(?:\.\d+)?)\s*(ms|s|m)$/i.exec(v.trim());
      if (!m) return /^\d+$/.test(v.trim()) ? Number(v) * 1000 : null;
      return m[2].toLowerCase() === 'm' ? Number(m[1]) * 60000 : m[2].toLowerCase() === 'ms' ? Number(m[1]) : Number(m[1]) * 1000;
    };
    const wait = Math.min(Math.max(parse(retry) ?? parse(reset) ?? 4000, 1000) + 500, 20000);
    await sleep(wait);
    return callModel(messages, attempt + 1);
  }
  if (!res.ok) throw new Error(`review provider ${res.status}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? '';
}

async function reviewFile(mode) {
  const file = path.join(outDir, `${mode}.json`);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const claims = [];
  for (const run of data.results) {
    if (!run.ok) continue;
    const byId = new Map(run.evidence.map((e) => [e.citationId, e]));
    for (let i = 0; i < (run.claims || []).length; i += 1) {
      const claim = run.claims[i];
      claims.push({
        id: `${run.row}:${i}`,
        row: run.row,
        text: claim.text,
        sources: claim.citationIds.map((id) => {
          const src = byId.get(id);
          return { citationId: id, url: src?.url, excerpt: src?.excerpt };
        }),
      });
    }
  }
  console.log(`${mode}: reviewing ${claims.length} claims with ${model}`);
  const reviews = {};
  const BATCH = 2;
  for (let start = 0; start < claims.length; start += BATCH) {
    const batch = claims.slice(start, start + BATCH);
    const payload = batch.map((c) => ({ id: c.id, claim: c.text, sources: c.sources }));
    let parsed = null;
    for (let tries = 0; tries < 2 && !parsed; tries += 1) {
      const raw = await callModel([
        { role: 'system', content: SYSTEM },
        { role: 'user', content: `Review these claims:\n${JSON.stringify(payload)}\n\nReturn the JSON now.` },
      ]);
      parsed = parseJson(raw);
    }
    if (!parsed || !Array.isArray(parsed.reviews)) {
      for (const c of batch) reviews[c.id] = { supported: false, reason: 'reviewer returned no verdict' };
    } else {
      for (const r of parsed.reviews) {
        if (r && typeof r.id === 'string') {
          reviews[r.id] = { supported: r.supported === true, reason: String(r.reason || '').slice(0, 240) };
        }
      }
      for (const c of batch) {
        if (!reviews[c.id]) reviews[c.id] = { supported: false, reason: 'reviewer omitted this claim' };
      }
    }
    const done = Math.min(start + BATCH, claims.length);
    if (done % 10 === 0 || done === claims.length) console.log(`  ${done}/${claims.length}`);
    if (done < claims.length) await sleep(pauseMs);
  }
  const supported = claims.filter((c) => reviews[c.id]?.supported).length;
  const rate = claims.length ? supported / claims.length : 0;
  const out = {
    generatedAt: new Date().toISOString(),
    mode,
    reviewerModel: model,
    synthesisModel: 'openai/gpt-oss-120b (pipeline)',
    claimCount: claims.length,
    supportedCount: supported,
    supportRate: rate,
    claims: claims.map((c) => ({ ...c, review: reviews[c.id] })),
  };
  fs.writeFileSync(path.join(outDir, `${mode}.review.json`), JSON.stringify(out, null, 2));
  console.log(`${mode}: ${supported}/${claims.length} claims independently supported (${(rate * 100).toFixed(1)}%)`);
  const rejected = out.claims.filter((c) => !c.review.supported);
  if (rejected.length) {
    console.log('Rejected claims (sample):');
    for (const c of rejected.slice(0, 8)) console.log(`  - row ${c.row}: "${c.text.slice(0, 110)}" — ${c.review.reason}`);
  }
  return out;
}

async function main() {
  if (!API_KEY) {
    console.error('REVIEW_LLM_API_KEY is required');
    process.exit(2);
  }
  const modes = modeArg === 'both' ? ['quick', 'deep'] : [modeArg];
  for (const mode of modes) await reviewFile(mode);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
