import { runResearch, type ResearchResult } from './research';
import type { CiteRegistry } from './citations';
import type { ResearchInputs } from '../app/workspace/ResearchForm';

export type DeepResearchResult = ResearchResult;

export async function deepResearch(
  inputs: ResearchInputs,
  cite?: CiteRegistry,
): Promise<DeepResearchResult> {
  return runResearch({ ...inputs, mode: 'deep' }, cite);
}
