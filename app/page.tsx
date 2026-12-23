'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { ResearchForm, ResearchInputs } from '@/app/workspace/ResearchForm';
import { ResearchRunner } from '@/app/workspace/ResearchRunner';
import { EvidencePane } from '@/app/workspace/EvidencePane';
import { ExportButton } from '@/app/workspace/ExportButton';
import type { EvidenceItem } from '@/lib/evidence';
import { Hero } from '@/app/hero/Hero';
import {
  TopBar,
  FloatingDock,
  ConsolePanel,
  useActiveSection,
} from '@/app/hero/Nav';
import { PipelineTerminal } from '@/app/hero/PipelineTerminal';
import { NumberTicker } from '@/components/ui/number-ticker';
import { Marquee } from '@/components/ui/marquee';
import GlitchText from '@/components/GlitchText';
import { RetroGrid } from '@/components/ui/retro-grid';

const SECTION_IDS = ['workspace', 'how-it-works', 'evidence', 'capabilities', 'limits'];

const CAPABILITIES = [
  {
    title: 'Quick scan',
    description:
      'One focused pass over the market: a short comparison with every claim attached to its source.',
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M5 16h22M16 5v22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="16" cy="16" r="10" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    title: 'Deep review',
    description:
      'Market, pricing and positioning lanes run in parallel, then every claim is checked against its citation before export.',
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M16 3 4 10v12l12 7 12-7V10L16 3Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="m11 16 4 4 7-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Evidence ledger',
    description:
      'Every excerpt keeps its URL, date and citation id. Unsafe or missing links are never rendered as clickable sources.',
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="5" y="5" width="22" height="22" rx="3" stroke="currentColor" strokeWidth="2" />
        <path d="M10 12h12M10 17h12M10 22h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Markdown export',
    description:
      'Take the comparison, open questions and citation trail with you in a single portable file.',
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M16 5v16m0 0-5-5m5 5 5-5M6 26h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const FAQS = [
  {
    q: 'What happens when live research is unavailable?',
    a: 'The workspace tells you plainly. It never substitutes invented search results or a fake report. You can still load the clearly labeled public sample.',
  },
  {
    q: 'Quick or Deep: what is the difference?',
    a: 'Quick runs one focused pass to map a landscape. Deep splits the work into market, pricing and positioning lanes, then reviews claims against the collected evidence.',
  },
  {
    q: 'Where do the citations come from?',
    a: 'Only from sources returned by the configured search provider. Unsafe or missing URLs are not turned into links, and unverifiable claims stay marked as uncertain.',
  },
];

export default function Page() {
  const [inputs, setInputs] = useState<ResearchInputs | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [sample, setSample] = useState(false);
  const [running, setRunning] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const activeSection = useActiveSection(SECTION_IDS);

  function showSample() {
    setSample(true);
    setInputs({ competitors: ['Illustrative example'], market: 'Sample', mode: 'quick' });
    document.getElementById('workspace')?.scrollIntoView?.({ block: 'start' });
  }

  function scrollToWorkspace() {
    document.getElementById('workspace')?.scrollIntoView?.({ block: 'start' });
  }

  return (
    <div id="top" className="min-h-screen bg-[#050c0d] text-[#c8ffd9]">
      <TopBar
        activeSection={activeSection}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((v) => !v)}
      />
      <ConsolePanel open={panelOpen} section={activeSection} onClose={() => setPanelOpen(false)} />

      <main className="pt-[29px]">
        <Hero onSample={showSample} />

        {/* ---------------------------------------------------------------- Workspace */}
        <section id="workspace" className="relative border-b border-[#5eff88]/12 py-20 sm:py-24">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-10">
            <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="max-w-[58ch]">
                <p className="font-mono2 text-[11px] uppercase tracking-[0.14em] text-[#5eff88]">
                  [ workspace / brief ]
                </p>
                <h2 className="mt-3 font-grotesk text-[clamp(2.2rem,4.6vw,3.8rem)] font-medium leading-[0.96] tracking-[-0.04em] text-[#5eff88]">
                  Brief the squad.
                </h2>
                <p className="mt-3 max-w-[48ch] text-[14.5px] leading-relaxed text-[#82988b]">
                  Enter who you are up against and the market you care about. The brief on the
                  right is built from retrieved sources only.
                </p>
              </div>
              <p className="inline-flex items-center gap-2 border border-[#ffdea6]/30 bg-[#ffdea6]/[0.05] px-3 py-1.5 font-mono2 text-[10.5px] uppercase tracking-[0.1em] text-[#ffdea6]">
                <span className="h-1.5 w-1.5 bg-[#ffdea6]" aria-hidden="true" />
                live research locked
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-6">
              <div className="rounded-[16px] border border-[#5eff88]/18 bg-[#0b191b]/80 p-5 backdrop-blur-sm sm:p-7">
                <div className="mb-5 flex items-center justify-between border-b border-[#5eff88]/12 pb-3">
                  <span className="font-mono2 text-[10.5px] uppercase tracking-[0.12em] text-[#5eff88]/80">
                    input.brief
                  </span>
                  <span className="font-mono2 text-[10px] text-[#547165]">v0.2</span>
                </div>
                <ResearchForm
                  busy={running}
                  onSubmit={(values) => {
                    setSample(false);
                    setInputs(values);
                  }}
                />
              </div>

              <div className="rounded-[16px] border border-[#5eff88]/18 bg-[#0b191b]/80 p-5 backdrop-blur-sm sm:p-7">
                <ResearchRunner
                  inputs={inputs}
                  sample={sample}
                  onRunningChange={setRunning}
                  onEvidence={setEvidence}
                />
              </div>
            </div>

            {evidence.length > 0 && (
              <div
                id="collected-evidence"
                className="mt-6 rounded-[16px] border border-[#5eff88]/18 bg-[#0b191b]/80 p-5 sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-[52ch]">
                    <p className="mb-2 font-mono2 text-[10.5px] uppercase tracking-[0.12em] text-[#5eff88]">
                      [ collected evidence ]
                    </p>
                    <p className="text-[13.5px] leading-relaxed text-[#82988b]">
                      Each item below is a retrieved excerpt. Open the source to check the full
                      context before relying on a claim.
                    </p>
                  </div>
                  <ExportButton evidence={evidence} />
                </div>
                <div className="mt-5">
                  <EvidencePane evidence={evidence} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ---------------------------------------------------------------- Pipeline */}
        <section id="how-it-works" className="relative overflow-hidden border-b border-[#5eff88]/12 py-20 sm:py-24">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-10">
            <PipelineTerminal />
          </div>
        </section>

        {/* ---------------------------------------------------------------- Metrics band (mint) */}
        <section
          id="evidence"
          className="relative overflow-hidden border-b border-[#0e1f22]/20 bg-[#c8ffd9] py-20 text-[#0e1f22] sm:py-24"
        >
          <RetroGrid className="opacity-40" />
          <div className="relative mx-auto max-w-[1400px] px-4 sm:px-10">
            <div className="mb-12 max-w-[60ch]">
              <p className="font-mono2 text-[11px] uppercase tracking-[0.14em] text-[#1f7447]">
                [ the difference ]
              </p>
              <h2 className="mt-4 font-grotesk text-[clamp(2.2rem,5vw,4.2rem)] font-medium leading-[0.95] tracking-[-0.04em] text-[#0e1f22]">
                Evidence you can audit,
                <br />
                not a summary you must trust.
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-[18px] bg-[#0e1f22] p-6 text-[#c8ffd9] sm:p-8">
                <p className="text-[14px] text-[#98feb8]/80">Source-backed claims</p>
                <p className="mt-4 font-grotesk text-[clamp(3.2rem,7vw,5.6rem)] font-medium leading-none text-[#5eff88]">
                  <NumberTicker value={100} />%
                </p>
                <p className="mt-4 max-w-[32ch] text-[13px] leading-relaxed text-[#82988b]">
                  of report statements are either tied to a retrieved citation or marked as
                  uncertain before export.
                </p>
              </div>

              <div className="rounded-[18px] bg-[#0e1f22] p-6 text-[#c8ffd9] sm:p-8">
                <p className="text-[14px] text-[#98feb8]/80">Research depth options</p>
                <p className="mt-4 font-grotesk text-[clamp(3.2rem,7vw,5.6rem)] font-medium leading-none text-[#5eff88]">
                  <NumberTicker value={2} />
                </p>
                <p className="mt-4 max-w-[32ch] text-[13px] leading-relaxed text-[#82988b]">
                  Quick for a focused landscape pass, Deep for parallel market, pricing and
                  positioning lanes with claim review.
                </p>
              </div>

              <div className="rounded-[18px] bg-[#5eff88] p-6 text-[#0e1f22] sm:p-8 md:col-span-2 lg:col-span-1">
                <p className="text-[14px] text-[#0e1f22]/75">Fail-closed by default</p>
                <p className="mt-4 font-grotesk text-[clamp(2.4rem,5vw,4rem)] font-medium leading-none">
                  0
                </p>
                <p className="mt-4 max-w-[34ch] text-[13px] leading-relaxed text-[#0e1f22]/80">
                  fabricated sources. When credentials or quotas are not configured, the
                  workspace says so and offers the labeled public sample instead.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- Capabilities */}
        <section id="capabilities" className="relative border-b border-[#5eff88]/12 py-20 sm:py-24">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-10">
            <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-[58ch]">
                <p className="font-mono2 text-[11px] uppercase tracking-[0.14em] text-[#5eff88]">
                  [ the platform ]
                </p>
                <h2 className="mt-3 font-grotesk text-[clamp(2.2rem,4.6vw,3.8rem)] font-medium leading-[0.96] tracking-[-0.04em] text-[#5eff88]">
                  Built for briefs you
                  <br />
                  actually have to defend.
                </h2>
              </div>
              <GlitchText
                className="hidden shrink-0 !mx-0 sm:block"
                mode="scan"
                trigger="hover"
                speed={0.7}
                fontSize={16}
                fontWeight={600}
                color="#98feb8"
              >
                EVIDENCE.EXE
              </GlitchText>
            </div>

            <div className="grid gap-px overflow-hidden rounded-[18px] border border-[#5eff88]/15 bg-[#5eff88]/15 md:grid-cols-2">
              {CAPABILITIES.map((cap) => (
                <article
                  key={cap.title}
                  className="group relative bg-[#0b191b] p-6 transition-colors duration-300 hover:bg-[#0e1f22] sm:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="h-12 w-12 text-[#98feb8] transition-colors group-hover:text-[#5eff88]">
                      {cap.icon}
                    </div>
                    <span className="grid h-9 w-9 place-items-center rounded-[8px] border border-[#5eff88]/25 text-[#98feb8] transition-colors group-hover:border-[#5eff88] group-hover:bg-[#5eff88] group-hover:text-[#0e1f22]">
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-10 font-grotesk text-[clamp(1.5rem,2.4vw,2rem)] font-medium tracking-[-0.02em] text-[#c8ffd9] transition-colors group-hover:text-[#5eff88]">
                    {cap.title}
                  </h3>
                  <p className="mt-2 max-w-[44ch] text-[14px] leading-relaxed text-[#82988b]">
                    {cap.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- Limits / FAQ */}
        <section id="limits" className="relative overflow-hidden border-b border-[#5eff88]/12 py-20 sm:py-24">
          <div className="mx-auto grid max-w-[1400px] gap-10 px-4 sm:px-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="font-mono2 text-[11px] uppercase tracking-[0.14em] text-[#5eff88]">
                [ questions / limits ]
              </p>
              <h2 className="mt-4 font-grotesk text-[clamp(2.2rem,4.6vw,3.8rem)] font-medium leading-[0.96] tracking-[-0.04em] text-[#5eff88]">
                What this tool
                <br />
                will not do.
              </h2>
              <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-[#82988b]">
                A research brief is only useful if you can tell the difference between a
                finding and a guess.
              </p>
              <div className="mt-8">
                <a href="#workspace" className="btn-plus">
                  <span className="btn-plus-icon">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="btn-plus-label">Run a brief</span>
                </a>
              </div>
            </div>
            <div className="divide-y divide-[#5eff88]/12 border-y border-[#5eff88]/12">
              {FAQS.map((item) => (
                <details key={item.q} className="group py-5 open:pb-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-grotesk text-[17px] font-medium text-[#c8ffd9] [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-[#5eff88]/60 transition-transform duration-300 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 max-w-[62ch] text-[14px] leading-relaxed text-[#82988b]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- Closing CTA */}
        <section className="relative overflow-hidden py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-10">
            <div className="relative overflow-hidden rounded-[22px] border border-[#5eff88]/25 bg-[#050c0d] px-6 py-16 text-center sm:px-12 sm:py-24">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(60% 80% at 50% 110%, rgba(94,255,136,0.25), transparent 70%), radial-gradient(40% 50% at 15% 0%, rgba(94,255,136,0.12), transparent 70%)',
                }}
              />
              <div className="relative">
                <p className="font-mono2 text-[11px] uppercase tracking-[0.14em] text-[#98feb8]">
                  [ ready when you are ]
                </p>
                <h2 className="mx-auto mt-4 max-w-[18ch] font-grotesk text-[clamp(2.6rem,6vw,5.2rem)] font-medium leading-[0.92] tracking-[-0.045em] text-[#5eff88]">
                  Know what the
                  <br />
                  evidence supports.
                </h2>
                <p className="mx-auto mt-5 max-w-[48ch] text-[14.5px] leading-relaxed text-[#82988b]">
                  Start with the labeled sample, or brief the squad when live research is
                  available on your account.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button type="button" onClick={scrollToWorkspace} className="btn-plus">
                    <span className="btn-plus-icon">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="btn-plus-label">Open the workspace</span>
                  </button>
                  <button type="button" onClick={showSample} className="btn-plus">
                    <span className="btn-plus-icon">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="btn-plus-label">Load the sample</span>
                  </button>
                </div>
                <p className="mt-5 font-mono2 text-[10.5px] uppercase tracking-[0.08em] text-[#547165]">
                  labeled sample · no live provider attached
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- footer */}
        <footer className="border-t border-[#5eff88]/12">
          <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-grotesk text-[17px] font-semibold text-[#c8ffd9]">AgentSquad</p>
                <p className="mt-1 max-w-[34ch] font-mono2 text-[10.5px] uppercase tracking-[0.08em] text-[#547165]">
                  competitive research with sources attached
                </p>
              </div>
              <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-mono2 text-[11px] text-[#6b8176]">
                <a href="#workspace" className="hover:text-[#c8ffd9]">Workspace</a>
                <a href="#how-it-works" className="hover:text-[#c8ffd9]">Pipeline</a>
                <a href="#evidence" className="hover:text-[#c8ffd9]">Evidence</a>
                <a href="#capabilities" className="hover:text-[#c8ffd9]">Capabilities</a>
                <a href="#limits" className="hover:text-[#c8ffd9]">Limits</a>
              </nav>
            </div>
            <div className="mt-8 border-t border-[#5eff88]/10 pt-5 font-mono2 text-[10px] uppercase tracking-[0.1em] text-[#3a555a]">
              preview build · no unsupported claims
            </div>
          </div>
        </footer>
      </main>

      <FloatingDock onRun={scrollToWorkspace} />
    </div>
  );
}
