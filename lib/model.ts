export interface ModelOptions {
  model?: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Ask the provider for a strict JSON object response. */
  json?: boolean;
  /** Reasoning effort for reasoning models (e.g. gpt-oss on Groq). */
  reasoningEffort?: 'low' | 'medium' | 'high';
}

const EFFORTS = new Set(['low', 'medium', 'high']);

function defaultReasoningEffort(): 'low' | 'medium' | 'high' | undefined {
  const raw = (process.env.RESEARCH_REASONING_EFFORT || 'low').trim().toLowerCase();
  return EFFORTS.has(raw) ? (raw as 'low' | 'medium' | 'high') : 'low';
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
  if (process.env.GROQ_API_KEY) return DEFAULT_GROQ_BASE_URL;
  if (process.env.OPENAI_API_KEY) return DEFAULT_OPENAI_BASE_URL;
  return DEFAULT_GROQ_BASE_URL;
}

/** Groq-specific fields (`response_format`, `reasoning_effort`) apply only to Groq. */
function isGroq(): boolean {
  return /(^|\.)groq\.com/i.test(baseUrl());
}

/** Parses Retry-After (seconds) or Groq's x-ratelimit-reset-tokens (e.g. "2.5s") into ms. */
function retryDelayMs(response: Response, attempt: number): number {
  const parseDuration = (raw: string | null): number | null => {
    if (!raw) return null;
    const value = raw.trim();
    if (/^\d+(\.\d+)?$/.test(value)) return Number(value) * 1000;
    const match = /^(\d+(?:\.\d+)?)\s*(ms|s|m)$/i.exec(value);
    if (!match) return null;
    const n = Number(match[1]);
    return match[2].toLowerCase() === 'ms' ? n : match[2].toLowerCase() === 'm' ? n * 60_000 : n * 1000;
  };
  const derived =
    parseDuration(response.headers.get('retry-after')) ??
    parseDuration(response.headers.get('x-ratelimit-reset-tokens')) ??
    (attempt + 1) * 3000;
  return Math.max(500, Math.min(derived + 250, 20_000));
}

function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const aborted = new Error('Request aborted');
      aborted.name = 'AbortError';
      reject(aborted);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const aborted = new Error('Request aborted');
      aborted.name = 'AbortError';
      reject(aborted);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

const MAX_RATE_LIMIT_RETRIES = 2;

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

  const requestInit = (): RequestInit => ({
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
      ...(options.json && isGroq() ? { response_format: { type: 'json_object' } } : {}),
      ...(isGroq() && (options.reasoningEffort ?? defaultReasoningEffort())
        ? { reasoning_effort: options.reasoningEffort ?? defaultReasoningEffort() }
        : {}),
    }),
    signal: controller.signal,
  });

  try {
    let response: Response;
    for (let attempt = 0; ; attempt += 1) {
      response = await fetch(`${baseUrl()}/chat/completions`, requestInit());
      if (response.status !== 429 || attempt >= MAX_RATE_LIMIT_RETRIES) break;
      await abortableSleep(retryDelayMs(response, attempt), external);
    }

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
    const choice = payload?.choices?.[0];
    if (choice?.finish_reason === 'length') {
      throw new ModelRequestError('Model provider response was truncated.');
    }
    const content = choice?.message?.content;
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
