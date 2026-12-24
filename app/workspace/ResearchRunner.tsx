'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ResearchInputs } from './ResearchForm';
import type { EvidenceItem } from '@/lib/evidence';

interface ResearchRunnerProps {
  inputs: ResearchInputs | null;
  sample?: boolean;
  onCancel?: () => void;
  onEvidence?: (evidence: EvidenceItem[]) => void;
  onRunningChange?: (running: boolean) => void;
}

type Report = { recommendation: string; uncertainties: string[]; sample?: boolean };
type Stage = 'idle' | 'requesting' | 'complete' | 'error';

const STAGE_COPY: Record<Stage, string> = {
  idle: 'ready',
  requesting: 'researching',
  complete: 'report ready',
  error: 'interrupted',
};

const STAGE_LABELS: Record<string, string> = {
  planning: 'planning research lanes',
  searching: 'searching sources',
  synthesizing: 'synthesizing cited claims',
  reviewing: 'reviewing claims against excerpts',
};

const QUICK_ORDER = ['searching', 'synthesizing', 'reviewing'];
const DEEP_ORDER = ['planning', 'searching', 'synthesizing', 'reviewing'];

interface StreamPayload {
  stage?: string;
  evidence?: EvidenceItem[];
  error?: string;
  complete?: boolean;
  recommendation?: unknown;
  uncertainties?: unknown;
  sample?: unknown;
}

function parseReport(body: StreamPayload): Report {
  if (
    body.complete !== true ||
    typeof body.recommendation !== 'string' ||
    !Array.isArray(body.evidence) ||
    !Array.isArray(body.uncertainties) ||
    !body.uncertainties.every((item: unknown) => typeof item === 'string')
  ) {
    throw new Error('Research did not return a complete report.');
  }
  return {
    recommendation: body.recommendation,
    uncertainties: body.uncertainties,
    sample: body.sample === true,
  };
}

export function ResearchRunner({
  inputs,
  sample = false,
  onCancel,
  onEvidence,
  onRunningChange,
}: ResearchRunnerProps) {
  const [stage, setStage] = useState<Stage>('idle');
  const [activeStage, setActiveStage] = useState('searching');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const controllerRef = useRef<AbortController | null>(null);
  const evidenceCallback = useRef(onEvidence);
  evidenceCallback.current = onEvidence;
  const runningCallback = useRef(onRunningChange);
  runningCallback.current = onRunningChange;

  useEffect(() => {
    setReport(null);
    setError('');
    evidenceCallback.current?.([]);
    if (!inputs) {
      setStage('idle');
      runningCallback.current?.(false);
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    const order = inputs.mode === 'deep' ? DEEP_ORDER : QUICK_ORDER;
    setActiveStage(order[0]);
    setStage('requesting');
    runningCallback.current?.(true);

    const nativeDeadline =
      typeof AbortSignal.any === 'function' && typeof AbortSignal.timeout === 'function';
    const signal = nativeDeadline
      ? AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)])
      : controller.signal;
    const timer = nativeDeadline
      ? undefined
      : setTimeout(
          () => controller.abort(new DOMException('Timed out', 'TimeoutError')),
          60_000
        );

    void (async () => {
      try {
        const response = await fetch('/api/research', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({ ...inputs, sample, stream: true }),
          signal,
        });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          let message = 'Research request failed.';
          try {
            const body = await response.json();
            if (typeof body?.error === 'string') message = body.error;
          } catch {
            // Non-JSON error body.
          }
          throw new Error(message);
        }

        const contentType = response.headers.get('content-type') || '';
        let finalReport: Report | null = null;

        if (contentType.includes('text/event-stream') && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          const handleEvent = (event: string, data: StreamPayload) => {
            if (event === 'stage' && typeof data.stage === 'string') {
              setActiveStage(data.stage);
            } else if (event === 'evidence' && Array.isArray(data.evidence)) {
              evidenceCallback.current?.(data.evidence);
            } else if (event === 'report') {
              finalReport = parseReport(data);
              evidenceCallback.current?.(data.evidence ?? []);
              setReport(finalReport);
              setStage('complete');
            } else if (event === 'error') {
              throw new Error(
                typeof data.error === 'string' ? data.error : 'Research request failed.'
              );
            }
          };

          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let boundary = buffer.indexOf('\n\n');
            while (boundary !== -1) {
              const chunk = buffer.slice(0, boundary);
              buffer = buffer.slice(boundary + 2);
              let event = 'message';
              let dataText = '';
              for (const line of chunk.split('\n')) {
                if (line.startsWith('event:')) event = line.slice(6).trim();
                else if (line.startsWith('data:')) dataText += line.slice(5).trim();
              }
              if (dataText) handleEvent(event, JSON.parse(dataText) as StreamPayload);
              boundary = buffer.indexOf('\n\n');
            }
          }

          if (controller.signal.aborted) return;
          if (!finalReport) throw new Error('Research did not return a complete report.');
        } else {
          const body = (await response.json()) as StreamPayload;
          if (controller.signal.aborted) return;
          finalReport = parseReport(body);
          setReport(finalReport);
          evidenceCallback.current?.(body.evidence ?? []);
          setStage('complete');
        }
      } catch (err) {
        if (controller.signal.aborted && controller.signal.reason?.name !== 'TimeoutError') {
          return;
        }
        setError(
          signal.reason?.name === 'TimeoutError'
            ? 'Research timed out. Please try again.'
            : err instanceof Error
              ? err.message
              : 'Research request failed.'
        );
        setStage('error');
      } finally {
        clearTimeout(timer);
        runningCallback.current?.(false);
      }
    })();

    return () => {
      controller.abort();
      clearTimeout(timer);
      runningCallback.current?.(false);
    };
  }, [inputs, sample]);

  function cancel() {
    controllerRef.current?.abort();
    setStage('idle');
    setReport(null);
    setError('');
    evidenceCallback.current?.([]);
    runningCallback.current?.(false);
    onCancel?.();
  }

  const stageOrder = inputs?.mode === 'deep' ? DEEP_ORDER : QUICK_ORDER;
  const activeIndex = Math.max(0, stageOrder.indexOf(activeStage));

  return (
    <section aria-label="Research status" aria-busy={stage === 'requesting'} className="space-y-5">
      <div className="flex items-center justify-between gap-3 border-b border-[#65f292]/15 pb-3">
        <h2 className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/70">
          Research status
        </h2>
        <span
          role="status"
          data-testid="research-stage"
          data-stage={stage}
          data-active-stage={stage === 'requesting' ? activeStage : undefined}
          className={`inline-flex items-center gap-2 rounded-[4px] border px-2.5 py-1 font-mono-ui text-[10.5px] uppercase tracking-[0.1em] ${
            stage === 'complete'
              ? 'border-[#65f292]/50 bg-[#65f292]/10 text-[#98feb8]'
              : stage === 'error'
                ? 'border-[#ff9b94]/50 bg-[#ff9b94]/10 text-[#ffb0aa]'
                : stage === 'requesting'
                  ? 'border-[#ffdea6]/50 bg-[#ffdea6]/10 text-[#ffdea6]'
                  : 'border-[#65f292]/20 bg-[#050c0d] text-[#6b8176]'
          }`}
        >
          {stage === 'requesting' && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
          {STAGE_COPY[stage]}
        </span>
      </div>

      {stage === 'idle' && (
        <div className="rounded-[8px] border border-dashed border-[#65f292]/20 p-5">
          <p className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#65f292]/70">
            waiting for a brief
          </p>
          <p className="mt-2 max-w-[44ch] text-[13.5px] leading-relaxed text-[#82988b]">
            Fill in the brief on the left. The squad&apos;s output appears here with its
            uncertainties attached.
          </p>
        </div>
      )}

      {stage === 'requesting' && (
        <div className="space-y-4">
          <ol
            aria-label="Research pipeline stages"
            className="space-y-2 font-mono-ui text-[11px] uppercase tracking-[0.1em]"
          >
            {stageOrder.map((item, index) => {
              const done = index < activeIndex;
              const active = index === activeIndex;
              return (
                <li
                  key={item}
                  data-stage-item={item}
                  data-state={done ? 'done' : active ? 'active' : 'pending'}
                  className={
                    active
                      ? 'text-[#98feb8]'
                      : done
                        ? 'text-[#547165]'
                        : 'text-[#547165]/60'
                  }
                >
                  {done ? '✓' : active ? '›' : '·'} {STAGE_LABELS[item]}…
                </li>
              );
            })}
          </ol>
          <div className="h-[2px] w-full overflow-hidden bg-[#65f292]/10">
            <div className="h-full w-1/2 animate-pulse bg-[#65f292]" />
          </div>
          <Button
            type="button"
            onClick={cancel}
            variant="ghost"
            size="sm"
            className="rounded-[6px] border border-[#65f292]/25 font-mono-ui text-[11px] text-[#c8ffd9] hover:bg-[#65f292]/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel research
          </Button>
        </div>
      )}

      {stage === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-3 border border-[#ff9b94]/30 bg-[#7c2329]/20 p-4"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff9b94]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-mono-ui text-[11px] uppercase tracking-[0.1em] text-[#ff9b94]">
              request interrupted
            </p>
            <p className="text-[13.5px] font-medium text-[#ffd0cc]">{error}</p>
            <p className="text-[12px] text-[#b8a19e]">
              No report was produced. Adjust the brief or try again.
            </p>
          </div>
        </div>
      )}

      {report && (
        <article className="space-y-5">
          {report.sample && (
            <div className="border border-[#ffdea6]/30 bg-[#ffdea6]/[0.06] p-4">
              <p className="font-mono-ui text-[10.5px] uppercase tracking-[0.12em] text-[#ffdea6]">
                sample — not live research
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#c9b58c]">
                Illustrative response. No search provider was used and it contains no verified
                claims about real companies.
              </p>
            </div>
          )}
          <div>
            <h3 className="font-mono-ui text-[10.5px] uppercase tracking-[0.12em] text-[#65f292]">
              Recommendation
            </h3>
            <p className="mt-2 font-display text-[1.35rem] leading-snug text-[#e7ffed]">
              {report.recommendation}
            </p>
          </div>
          {report.uncertainties.length > 0 && (
            <div>
              <h3 className="font-mono-ui text-[10.5px] uppercase tracking-[0.12em] text-[#ffdea6]">
                Open questions
              </h3>
              <ul className="mt-2 space-y-2">
                {report.uncertainties.map((item, index) => (
                  <li
                    key={index}
                    className="flex gap-2.5 font-mono-ui text-[12px] leading-relaxed text-[#a7b7ad]"
                  >
                    <span className="text-[#ffdea6]" aria-hidden="true">
                      ›
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      )}
    </section>
  );
}
