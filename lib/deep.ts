import { runResearch, type ResearchResult, type ResearchRunOptions } from './research';
import type { CiteRegistry } from './citations';
import type { ResearchInputs } from '../app/workspace/ResearchForm';

export type DeepResearchResult = ResearchResult;

export async function deepResearch(
  inputs: ResearchInputs,
  cite?: CiteRegistry,
  options?: ResearchRunOptions,
): Promise<DeepResearchResult> {
  return runResearch({ ...inputs, mode: 'deep' }, cite, options);
}
