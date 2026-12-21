export interface ModelOptions {
  model?: string;
}

export async function complete(
  prompt: string,
  options: ModelOptions = {},
): Promise<string> {
  // No model provider key is configured in this release. Return a deterministic
  // stub rather than fabricating analysis. A real provider is wired in via the
  // RESEARCH_MODEL and provider API key before live access is enabled.
  const model = options.model || process.env.RESEARCH_MODEL || 'stub';
  return `Stub model response (${model}) for: ${prompt.trim().slice(0, 80)}`;
}
