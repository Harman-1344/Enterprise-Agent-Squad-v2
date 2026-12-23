# AgentSquad v2 — AI Competitive Research

Cinematic, evidence-first competitive research workspace. Built with Next.js 14 (App Router), Three.js / react-three-fiber, Tailwind, and registry components (React Bits + Magic UI + shadcn).

- Live app: https://enterprise-agent-squad-v2.vercel.app
- Legacy Streamlit demo (preserved): https://enterprise-agent-squad.streamlit.app/

## What works

- **Landing experience** — CRT/FaultyTerminal hero, interactive 3D robot squad carousel (`public/models/RobotExpressive.glb`, CC0), pipeline terminal, metrics band, capabilities, limits.
- **Workspace** — brief form (competitors, market, geography, timeframe, Quick/Deep, optional invite code), native cancellation, labeled public sample, evidence ledger, Markdown export.
- **Research API** (`POST /api/research`)
  - `sample: true` returns a labeled static sample without calling any provider.
  - Live runs require an invite code, a configured persistent quota store, and a model provider; otherwise they fail closed (403/503) with a clear error.
  - Quick: bounded searches per competitor → synthesis → independent claim review.
  - Deep: planning → three distinct lanes (market / pricing / positioning) → synthesis → independent claim review.
  - Synthesis returns structured claims with citation IDs; citations not in the retrieved-source registry are removed; claims the reviewer does not find supported by the cited excerpt are omitted and listed under uncertainties. A report is marked `complete: true` only when at least one reviewed, cited claim survives.

## Environment variables

See `.env.example`. Live research needs **all** of:

| Variable | Purpose |
| --- | --- |
| `RESEARCH_LLM_API_KEY` (or `GROQ_API_KEY` / `OPENAI_API_KEY`) | OpenAI-compatible chat completions provider |
| `RESEARCH_LLM_BASE_URL` | Optional; defaults to Groq when `GROQ_API_KEY` is set, otherwise OpenAI |
| `RESEARCH_MODEL` | Model ID (e.g. `openai/gpt-oss-120b` on Groq) |
| `LANGSEARCH_API_KEY` | Web search (LangSearch) |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) | Atomic daily counters |
| `RESEARCH_INVITE_CODES` or `RESEARCH_INVITE_HASHES` | Revocable invite access |
| `RESEARCH_DAILY_LIMIT` | Credits per invite per UTC day (quick = 1, deep = 3) |
| `GLOBAL_SPEND_CEILING` | Global credits per UTC day across all invites |

Never commit real values; set them in Vercel project settings or `.env.local`.

## Commands

```bash
npm install
npm run dev        # local dev
npm test           # vitest suite
npx tsc --noEmit   # typecheck
npm run build      # production build
```

## Quality gate (not yet passed)

`tests/eval/` holds the comparison set and release gate: ≥10 real requests per mode, independent review of every factual claim for entailment and source provenance, ≥95% supported claims, zero unresolved citations or fabricated URLs. Quick and Deep are gated independently. The two real-run evaluations remain `test.todo` until provider credentials, store, and spend approval are in place.

## License notes

`public/models/RobotExpressive.glb` is CC0 1.0 (Tomás Laulhé; modifications Don McCurdy), from the three.js examples.
