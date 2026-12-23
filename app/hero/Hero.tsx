'use client';

import { ArrowUpRight, Play, Plus } from 'lucide-react';
import { Carousel } from './Carousel';
import FaultyTerminal from '@/components/FaultyTerminal';
import { Marquee } from '@/components/ui/marquee';

export interface HeroProps {
  onAgentSelect?: (role: string) => void;
  onSample?: () => void;
}

const VALIDATION_TAGS = [
  { label: 'CLAIM VERIFIED', left: '72%', top: '7%', tone: 'green' },
  { label: 'SOURCE MISSING', left: '82%', top: '12%', tone: 'red' },
  { label: 'PRICE CITED', left: '63%', top: '15%', tone: 'green' },
  { label: 'UNVERIFIED', left: '85%', top: '20%', tone: 'red' },
  { label: 'EXCERPT KEPT', left: '70%', top: '23%', tone: 'green' },
  { label: 'CONFLICT FOUND', left: '57%', top: '24%', tone: 'amber' },
];

const TICKER = [
  'SOURCE-LINKED CLAIMS',
  'QUICK AND DEEP MODES',
  'CITATION REGISTRY',
  'MARKDOWN EXPORT',
  'UNCERTAINTIES MADE EXPLICIT',
];

export function Hero({ onAgentSelect, onSample }: HeroProps) {
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative min-h-[100svh] overflow-hidden bg-[#061217]"
    >
      {/* Ethiack-style CRT terminal field (React Bits FaultyTerminal) */}
      <div className="absolute inset-0">
        <FaultyTerminal
          scale={1.25}
          gridMul={[2, 1]}
          digitSize={1.35}
          timeScale={0.28}
          scanlineIntensity={0.32}
          glitchAmount={1}
          flickerAmount={0.9}
          noiseAmp={1}
          chromaticAberration={0.6}
          dither={0}
          curvature={0.12}
          tint="#5eff88"
          mouseReact
          mouseStrength={0.2}
          pageLoadAnimation
          brightness={0.72}
          glyphs="blocks"
          glow={0.6}
          persistence={0.5}
          scramble={0.5}
          mouseGlow={0.65}
          vignette={0.3}
          clickEffect="glitch"
          className="h-full w-full"
        />
      </div>

      {/* Ethiack overlay stack: top fade, bottom gradient, radial vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(to top, #061217 0%, rgba(6,18,23,0.72) 18%, rgba(6,18,23,0.18) 46%, transparent 70%), radial-gradient(ellipse at center, transparent 42%, #061217 100%)',
        }}
      />
      <div aria-hidden="true" className="crt-overlay pointer-events-none absolute inset-0 z-[2]" />

      {/* Red / green validation tags, like Ethiack's infection tags */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] hidden md:block">
        {VALIDATION_TAGS.map((tag) => (
          <div key={tag.label} className="infection-tag" style={{ left: tag.left, top: tag.top }}>
            <span className="tag-pip" />
            <span
              className="tag-pill"
              style={
                tag.tone === 'green'
                  ? { background: '#1f7447' }
                  : tag.tone === 'amber'
                    ? { background: '#9a6b1f' }
                    : undefined
              }
            >
              {tag.label}
            </span>
          </div>
        ))}
      </div>

      {/* Hero content */}
      <div className="relative z-[5] mx-auto flex min-h-[100svh] max-w-[1600px] flex-col px-4 pb-28 pt-[52px] sm:px-10 lg:px-14">
        <h1
          id="hero-title"
          className="font-grotesk text-[clamp(2.4rem,5.4vw,5rem)] font-medium leading-[0.95] tracking-[-0.045em] text-[#5eff88]"
          style={{ textWrap: 'balance' } as React.CSSProperties}
        >
          AI Competitive Research.
          <span className="block text-[#c8ffd9]">Sourced, Continuous.</span>
        </h1>

        <div className="mt-auto grid gap-8 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-end">
          <div className="max-w-[520px]">
            <p className="text-[15px] leading-[1.45] text-[#c8ffd9] sm:text-[16px]">
              Quarterly reports arrive late and hide their sources. AgentSquad keeps working:
              it maps a market into targeted searches, preserves the evidence trail, and
              tells your team what the citations actually support before you share it.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#workspace" className="btn-plus">
                <span className="btn-plus-icon">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="btn-plus-label">Run a brief</span>
              </a>
              <button type="button" onClick={onSample} className="btn-plus">
                <span className="btn-plus-icon">
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="btn-plus-label">See a sample</span>
              </button>
            </div>
          </div>

          {/* 3D squad viewport */}
          <div className="relative overflow-hidden rounded-[16px] border border-[#5eff88]/20 bg-[#050c0d]/85 backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-[#5eff88]/15 px-4 py-2.5">
              <span className="font-mono2 text-[10.5px] uppercase tracking-[0.1em] text-[#5eff88]">
                01 / agent_squad
              </span>
              <span className="font-mono2 text-[10.5px] uppercase tracking-[0.1em] text-[#98feb8]/70">
                drag to orbit
              </span>
            </div>
            <Carousel onAgentSelect={onAgentSelect} />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[#5eff88]/15 pt-3 font-mono2 text-[10.5px] uppercase tracking-[0.08em] text-[#6b8176]">
          <span>[ preview build — no live provider attached ]</span>
          <span className="hidden sm:inline">scroll to brief the squad</span>
        </div>
      </div>

      {/* Ethiack-style logo/capability marquee, using Magic UI Marquee */}
      <div id="marquee" className="relative z-[5] border-y border-[#5eff88]/15 bg-[#0b191b]/80 py-5">
        <Marquee pauseOnHover className="[--duration:40s] [--gap:2.5rem]">
          {TICKER.map((label) => (
            <span
              key={label}
              className="flex items-center gap-8 font-grotesk text-[clamp(1.4rem,2.6vw,2.1rem)] font-medium uppercase tracking-[-0.02em] text-[#98feb8]/45"
            >
              {label}
              <span className="inline-block h-2 w-2 bg-[#5eff88]/60" aria-hidden="true" />
            </span>
          ))}
        </Marquee>
      </div>

      <a
        href="#workspace"
        aria-label="Scroll to workspace"
        className="absolute bottom-24 right-8 z-[5] hidden flex-col items-center gap-2 font-mono2 text-[10px] text-[#547165] lg:flex"
      >
        <ArrowUpRight className="h-4 w-4 rotate-45" aria-hidden="true" />
      </a>
    </section>
  );
}
