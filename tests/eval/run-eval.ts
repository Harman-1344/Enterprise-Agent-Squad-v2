import { test } from 'vitest';

// The previous evaluator mocked every provider and compared excerpts to themselves.
// That proved neither factual support nor URL provenance. Do not report a quality pass.
// Release gate: run >=10 real requests per mode, retain retrieved excerpts and outputs,
// independently review every factual claim for entailment and source provenance,
// require >=95% supported claims, zero invalid citations/fabricated URLs, and record
// latency/cost. Deep is gated independently. Credentials and quotas are not ready.
test.todo('Quick: real comparison-set runs and independent claim-support review');
test.todo('Deep: real comparison-set runs and independent claim-support review');
