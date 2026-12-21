import { search } from './search';
import { complete } from './model';
import { registerEvidence, matchCitation, EvidenceItem } from './citations';
import { ResearchInputs } from '../app/workspace/ResearchForm';

export interface DeepResearchResult {
  stages: string[];
  evidence: EvidenceItem[];
  recommendation: string;
  uncertainties: string[];
  complete: true;
}

const LANES = ['market', 'pricing', 'positioning'] as const;

export async function deepResearch(
  inputs: ResearchInputs,
): Promise<DeepResearchResult> {
  const stages: string[] = [];
  const emit = (stage: string) => stages.push(stage);
  const uncertainties: string[] = [];

  emit('planning');

  // Bounded, independent analyst lanes run concurrently.
  const laneResults = await Promise.all(
    LANES.map((lane) => researchLane(lane, inputs)),
  );

  emit('searching');

  const evidence: EvidenceItem[] = [];
  for (const result of laneResults) evidence.push(...result);
  registerEvidence(evidence);

  emit('synthesizing');

  const raw = await complete(
    `Synthesize a competitive recommendation for ${inputs.competitors.join(
      ', ',
    )} in the ${inputs.market} market based on the gathered evidence.`,
  );

  // Claim review: drop any citation to a source that was never registered
  // (an unsupported claim), and record it as an uncertainty.
  const recommendation = stripUnsupportedCitations(raw, uncertainties);

  emit('complete');

  return {
    stages,
    evidence,
    recommendation,
    uncertainties,
    complete: true,
  };
}

async function researchLane(
  lane: string,
  inputs: ResearchInputs,
): Promise<EvidenceItem[]> {
  const queries = [
    `${inputs.competitors.join(', ')} ${lane} ${inputs.market}`,
    `${inputs.competitors.join(', ')} ${inputs.market} ${lane}`,
  ];
  const results = await search(queries);
  return results.map((r, i) => ({
    claim: r.snippet,
    citationId: `cite-${lane}-${i}`,
    excerpt: r.snippet,
    url: r.url,
  }));
}

function stripUnsupportedCitations(
  text: string,
  uncertainties: string[],
): string {
  return text.replace(/cite-\w+/g, (m) => {
    if (matchCitation(m)) {
      return m;
    }
    uncertainties.push(`unsupported citation: ${m}`);
    return '';
  });
}
