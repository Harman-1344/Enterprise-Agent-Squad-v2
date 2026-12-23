'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, X, ChevronDown, Plus } from 'lucide-react';

const NAV = [
  { label: 'Workspace', href: '#workspace' },
  { label: 'Agents', href: '#how-it-works' },
  { label: 'Evidence', href: '#evidence' },
];

export function TopBar({
  activeSection,
  panelOpen,
  onTogglePanel,
}: {
  activeSection: string;
  panelOpen: boolean;
  onTogglePanel: () => void;
}) {
  return (
    <div className="fixed inset-x-0 top-0 z-[80] h-[29px] border-b border-[#1a3a35] bg-[#050c0d]/95 backdrop-blur-sm">
      <div className="flex h-full items-stretch">
        <nav aria-label="Sections" className="flex min-w-0 flex-1 items-stretch overflow-hidden">
          {NAV.map((item) => {
            const active = `#${activeSection}` === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`flex items-center border-b-2 px-3 font-mono2 text-[10.5px] font-medium tracking-[0.02em] transition-colors sm:px-4 ${
                  active
                    ? 'border-[#5eff88] text-[#5eff88]'
                    : 'border-transparent text-[#547165] hover:text-[#98feb8]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <span className="hidden items-center px-4 font-mono2 text-[10.5px] text-[#3a555a] md:flex">
            pipeline.section
          </span>
        </nav>
        <button
          type="button"
          onClick={onTogglePanel}
          aria-pressed={panelOpen}
          className={`flex items-center gap-2 border-l border-[#1a3a35] px-3 font-mono2 text-[10.5px] font-medium transition-colors sm:px-4 ${
            panelOpen ? 'bg-[#0e1f22] text-[#5eff88]' : 'text-[#547165] hover:text-[#98feb8]'
          }`}
        >
          Console.log
          <span
            className={`inline-block h-[2px] w-4 ${panelOpen ? 'bg-[#5eff88]' : 'bg-transparent'}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}

export function FloatingDock({ onRun }: { onRun: () => void }) {
  const [open, setOpen] = useState(false);
  const items: { label: string; href: string; chevron?: boolean }[] = [
    { label: 'Workspace', href: '#workspace' },
    { label: 'Agents', href: '#how-it-works' },
    { label: 'Evidence', href: '#evidence' },
    { label: 'Capabilities', href: '#capabilities' },
    { label: 'Limits', href: '#limits' },
  ];

  return (
    <div className="fixed inset-x-0 bottom-4 z-[90] flex justify-center px-3">
      <div className="relative flex max-w-full items-center gap-0.5 rounded-[16px] bg-[rgba(152,254,184,0.86)] p-[3px] shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-md">
        <a
          href="#top"
          className="flex items-center gap-2 rounded-[12px] bg-[#0e1f22] px-3 py-2 text-[#98feb8]"
          aria-label="AgentSquad home"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 18V6l8 12V6l8 12" stroke="#5eff88" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span className="hidden font-grotesk text-[15px] font-semibold sm:inline">AgentSquad</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center lg:flex">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex items-center gap-1 rounded-[10px] px-3.5 py-2 font-grotesk text-[14px] font-medium text-[#0e1f22] transition-colors hover:bg-[#0e1f22]/10"
            >
              {item.label}
              {item.chevron && <ChevronDown className="h-3 w-3 opacity-70" />}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={onRun}
          className="ml-1 flex items-center gap-2 rounded-[10px] px-3 py-2 font-grotesk text-[14px] font-medium text-[#0e1f22] transition-colors hover:bg-[#0e1f22]/10"
        >
          <span className="hidden sm:inline">Run a brief</span>
          <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[#0e1f22] text-[#5eff88]">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="dock-mobile-menu"
          className="ml-1 flex items-center gap-2 rounded-[10px] bg-[#0e1f22] px-3 py-2 font-grotesk text-[14px] font-medium text-[#5eff88] lg:hidden"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>Menu</span>
        </button>

        {open && (
          <div
            id="dock-mobile-menu"
            className="absolute bottom-[56px] left-0 right-0 rounded-[14px] border border-[#5eff88]/30 bg-[#061217] p-2 shadow-2xl lg:hidden"
          >
            {items.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-[8px] px-3 py-2.5 font-mono2 text-[12px] text-[#c8ffd9] hover:bg-[#5eff88]/10"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const CONSOLE_SNIPPETS: Record<string, string[]> = {
  workspace: [
    '// THE_BRIEF',
    'agents = [',
    '  researcher(),',
    '  analyst(),',
    '  reviewer(),',
    '];',
    '',
    'researcher.map()',
    '  .the_market();',
    'analyst.test()',
    '  .the_claims();',
    'reviewer.check()',
    '  .the_sources();',
    '',
    'if (evidence.real()) {',
    '  cite();',
    '  keep();',
    '} else {',
    '  mark_unknown();',
    '}',
  ],
  evidence: [
    '// THE_EVIDENCE',
    'item = {',
    '  claim,',
    '  excerpt,',
    '  url,',
    '  citationId,',
    '};',
    '',
    'isSafeUrl(item.url)',
    '  ? link(item)',
    '  : exclude(item);',
    '',
    'uncertainties.push(',
    '  whatWeCouldNotVerify()',
    ');',
  ],
  limits: [
    '// THE_LIMITS',
    'while (liveDisabled) {',
    '  showHonestState();',
    '}',
    '',
    'sample.run() {',
    '  label("illustrative");',
    '  cite("none");',
    '}',
    '',
    'no_fake_results();',
    'no_invented_prices();',
    'export.markdown();',
  ],
  'how-it-works': [
    '// THE_PIPELINE',
    'collect:',
    '  search.market();',
    '',
    'compare:',
    '  claims.group();',
    '  units.preserve();',
    '',
    'verify:',
    '  source.match();',
    '  uncertainty.list();',
    '',
    'while (doubt.exists()) {',
    '  say_it();',
    '}',
  ],
  capabilities: [
    '// THE_PLATFORM',
    'mode = "quick" | "deep";',
    '',
    'deep.lanes(',
    '  audience,',
    '  pricing,',
    '  positioning',
    ');',
    '',
    'review.claims()',
    '  .against(evidence);',
    '',
    'export.markdown(',
    '  report.withSources()',
    ');',
  ],
};

export function ConsolePanel({
  open,
  section,
  onClose,
}: {
  open: boolean;
  section: string;
  onClose: () => void;
}) {
  const lines = CONSOLE_SNIPPETS[section] ?? CONSOLE_SNIPPETS.workspace;
  const [visible, setVisible] = useState(lines.length);

  useEffect(() => {
    setVisible(0);
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setVisible(Math.min(i, lines.length));
      if (i >= lines.length) window.clearInterval(timer);
    }, 32);
    return () => window.clearInterval(timer);
  }, [lines]);

  if (!open) return null;

  return (
    <aside
      aria-label="Console log"
      className="fixed right-0 top-[29px] z-[70] h-[calc(100vh-29px)] w-[290px] border-l border-[#1a3a35] bg-[#061217] shadow-[-24px_0_60px_rgba(0,0,0,0.45)] lg:w-[340px]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[#1a3a35] px-3 py-2">
          <span className="font-mono2 text-[10.5px] text-[#5eff88]">// live_console</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close console"
            className="rounded p-1 text-[#547165] hover:text-[#c8ffd9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 overflow-auto">
          <div className="w-9 shrink-0 select-none border-r border-[#102a26] py-3 text-center font-mono2 text-[9.5px] leading-[1.85] text-[#2c4a44]">
            {lines.map((_, i) => (
              <div key={i}>{String(i + 1).padStart(3, '0')}</div>
            ))}
          </div>
          <pre className="console-code flex-1 py-3 pl-3 pr-2 text-[#c8ffd9]">
            {lines.slice(0, visible).join('\n')}
          </pre>
        </div>
      </div>
    </aside>
  );
}

export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? 'workspace');
  const idsKey = useMemo(() => ids.join('|'), [ids]);
  const ref = useRef(ids);
  ref.current = ids;

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + window.innerHeight * 0.35;
      let current = ref.current[0] ?? 'workspace';
      for (const id of ref.current) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [idsKey]);

  return active;
}
