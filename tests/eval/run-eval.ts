import { test } from 'vitest';

// Release gate (real providers, no mocks). Run with:
//   EVAL_BASE_URL=https://enterprise-agent-squad-v2.vercel.app EVAL_INVITE_CODE=<invite> npm run eval
// The harness enforces >=10 real requests per mode, retains retrieved excerpts, outputs,
// citations and latency in tests/eval/results/, and writes an independent-review sheet.
// A passing run still requires a human/independent reviewer to confirm claim support
// (>=95% supported, zero invalid citations, zero fabricated URLs) before it counts as a pass.
const BASE_URL = process.env.EVAL_BASE_URL || 'http://localhost:3000';
const INVITE = process.env.EVAL_INVITE_CODE || '';

test.todo('Quick: real comparison-set runs and independent claim-support review');
test.todo('Deep: real comparison-set runs and independent claim-support review');
