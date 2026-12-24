export interface ModelOptions {
  model?: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class ModelUnavailableError extends Error {
  constructor() {
    super('Live research unavailable: no model provider is configured.');
    this.name = 'ModelUnavailableError';
  }
}

export class ModelRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ModelRequestError';
  }
}

const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';

function apiKey(): string {
  return (
    process.env.RESEARCH_LLM_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.OPENAI_API_KEY ||
    ''
  ).trim();
}

function baseUrl(): string {
  const explicit = process.env.RESEARCH_LLM_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  return process.env.GROQ_API_KEY ? DEFAULT_GROQ_BASE_URL : DEFAULT_OPENAI_BASE_URL;
}

/** True when an OpenAI-compatible model provider key is configured. */
export function isModelConfigured(): boolean {
  return apiKey().length > 0;
}

/**
 * Calls an OpenAI-compatible chat-completions endpoint.
 * Fails closed (throws ModelUnavailableError) when no provider key is set, so
 * no stub text can ever reach a research report.
 */
export async function chat(
  messages: ChatMessage[],
  options: ModelOptions = {},
): Promise<string> {
  const key = apiKey();
  if (!key) throw new ModelUnavailableError();

  const model = options.model || process.env.RESEARCH_MODEL || 'openai/gpt-oss-120b';
  const timeoutMs = options.timeoutMs ?? 30_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const external = options.signal;
  const onAbort = () => controller.abort();
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener('abort', onAbort, { once: true });
  }

  try {
    const response = await fetch(`${baseUrl()}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 1200,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = '';
      try {
        const body = await response.json();
        detail = typeof body?.error?.message === 'string' ? body.error.message.slice(0, 200) : '';
      } catch {
        // Ignore unreadable error body.
      }
      throw new ModelRequestError(
        `Model provider returned ${response.status}${detail ? `: ${detail}` : ''}`,
      );
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim().length === 0) {
      throw new ModelRequestError('Model provider returned an empty response.');
    }
    return content.trim();
  } catch (err) {
    if (external?.aborted) {
      const aborted = new Error('Request aborted');
      aborted.name = 'AbortError';
      throw aborted;
    }
    if (err instanceof ModelUnavailableError || err instanceof ModelRequestError) throw err;
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new ModelRequestError('Model provider timed out.');
    }
    throw new ModelRequestError('Model provider request failed.');
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', onAbort);
  }
}

export async function complete(
  prompt: string,
  options: ModelOptions = {},
): Promise<string> {
  const messages: ChatMessage[] = [];
  if (options.system) messages.push({ role: 'system', content: options.system });
  messages.push({ role: 'user', content: prompt });
  return chat(messages, options);
}
