'use client';

import { useState } from 'react';
import { ArrowRight, Check, Copy, RotateCcw } from 'lucide-react';
import { Terminal, AnimatedSpan, TypingAnimation } from '@/components/ui/terminal';
import { NumberTicker } from '@/components/ui/number-ticker';

export function PipelineTerminal() {
  const [run, setRun] = useState(0);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
      <div>
        <p className="font-mono2 text-[11px] uppercase tracking-[0.14em] text-[#5eff88]">
          [ how the squad works ]
        </p>
        <h2 className="mt-4 font-grotesk text-[clamp(2.2rem,5vw,4.2rem)] font-medium leading-[0.95] tracking-[-0.04em] text-[#5eff88]">
          Research without
          <br />
          schedules, snapshots,
          <br />
          or silent guesses.
        </h2>
        <p className="mt-6 max-w-[44ch] text-[15px] leading-relaxed text-[#82988b]">
          Three agents work one evidence trail. Each stage passes its output to the next with
          sources attached; nothing reaches your brief unless a citation supports it.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { n: '01', title: 'Collect', copy: 'Targeted searches keep dated excerpts and URLs.' },
            { n: '02', title: 'Compare', copy: 'Claims grouped by competitor, units preserved.' },
            { n: '03', title: 'Verify', copy: 'Sources checked before anything is exported.' },
          ].map((step) => (
            <div key={step.n} className="rounded-[10px] border border-[#5eff88]/15 bg-[#050c0d] p-4">
              <span className="font-mono2 text-[10.5px] text-[#547165]">{step.n}</span>
              <h3 className="mt-2 font-grotesk text-[18px] font-medium text-[#c8ffd9]">{step.title}</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#6b8176]">{step.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#5eff88]/12 pt-6">
          <div>
            <p className="font-grotesk text-[clamp(1.6rem,3vw,2.4rem)] font-medium text-[#5eff88]">
              <NumberTicker value={3} />
            </p>
            <p className="mt-1 font-mono2 text-[10.5px] uppercase tracking-[0.08em] text-[#6b8176]">
              agents, one trail
            </p>
          </div>
          <div>
            <p className="font-grotesk text-[clamp(1.6rem,3vw,2.4rem)] font-medium text-[#5eff88]">
              <NumberTicker value={2} />
            </p>
            <p className="mt-1 font-mono2 text-[10.5px] uppercase tracking-[0.08em] text-[#6b8176]">
              research modes
            </p>
          </div>
          <div>
            <p className="font-grotesk text-[clamp(1.6rem,3vw,2.4rem)] font-medium text-[#5eff88]">
              <NumberTicker value={100} />%
            </p>
            <p className="mt-1 font-mono2 text-[10.5px] uppercase tracking-[0.08em] text-[#6b8176]">
              claims cited or flagged
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-[#5eff88]/20 bg-[#050c0d]">
        <div className="flex items-center justify-between border-b border-[#5eff88]/15 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d12332]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#ffdea6]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#5eff88]" />
            <span className="ml-2 font-mono2 text-[10.5px] text-[#547165]">
              squad.pipeline — bash
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRun((v) => v + 1)}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#5eff88]/25 px-2.5 py-1 font-mono2 text-[10px] text-[#98feb8] hover:bg-[#5eff88]/10"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Replay
          </button>
        </div>
        <Terminal key={run} className="border-0 bg-transparent text-[#c8ffd9]">
          <TypingAnimation className="text-[#98feb8]">
            $ agentsquad run --mode deep --brief market.json
          </TypingAnimation>
          <AnimatedSpan className="text-[#6b8176]">[researcher] mapping 3 competitors in data-center GPUs…</AnimatedSpan>
          <AnimatedSpan className="text-[#c8ffd9]">
            <span className="text-[#5eff88]">✔</span> found 14 candidate sources, kept 9 excerpts
          </AnimatedSpan>
          <AnimatedSpan className="text-[#6b8176]">[analyst] grouping claims by competitor, preserving units…</AnimatedSpan>
          <AnimatedSpan className="text-[#c8ffd9]">
            <span className="text-[#5eff88]">✔</span> comparison built · 2 conflicts kept · 3 gaps marked unknown
          </AnimatedSpan>
          <AnimatedSpan className="text-[#6b8176]">[reviewer] checking every claim against its citation…</AnimatedSpan>
          <AnimatedSpan className="text-[#c8ffd9]">
            <span className="text-[#5eff88]">✔</span> 9 claims supported · 0 orphaned references
          </AnimatedSpan>
          <TypingAnimation className="text-[#98feb8]" delay={400}>
            $ report.md ready — 9 citations attached
          </TypingAnimation>
        </Terminal>
        <div className="border-t border-[#5eff88]/12 px-4 py-3 font-mono2 text-[10.5px] text-[#547165]">
          simulate output · live research stays locked until credentials and quotas are configured
        </div>
      </div>
    </div>
  );
}

export { ArrowRight, Check, Copy };
