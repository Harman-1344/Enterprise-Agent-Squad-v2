'use client';

import { useState, useId } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ResearchInputs {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
  inviteId?: string;
}

interface ResearchFormProps {
  onSubmit: (inputs: ResearchInputs) => void;
  defaultCompetitor?: string;
  busy?: boolean;
}

const FIELD_CLASSES =
  'mt-2 w-full rounded-[8px] border border-[#65f292]/20 bg-[#050c0d] px-3.5 py-3 font-mono-ui text-[13px] text-[#c8ffd9] placeholder:text-[#547165] transition-colors hover:border-[#65f292]/40 focus:border-[#65f292] focus:outline-none focus:ring-1 focus:ring-[#65f292] disabled:opacity-60';

const MODES: { value: 'quick' | 'deep'; label: string; hint: string }[] = [
  {
    value: 'quick',
    label: 'Quick scan',
    hint: 'One focused set of searches and a short comparison.',
  },
  {
    value: 'deep',
    label: 'Deep review',
    hint: 'More queries across audience, pricing and positioning, with a claim review.',
  },
];

export function ResearchForm({ onSubmit, defaultCompetitor, busy = false }: ResearchFormProps) {
  const uid = useId();
  const [competitors, setCompetitors] = useState(defaultCompetitor ?? '');
  const [market, setMarket] = useState('');
  const [geography, setGeography] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [inviteId, setInviteId] = useState('');
  const [mode, setMode] = useState<'quick' | 'deep'>('quick');
  const [errors, setErrors] = useState<{ competitors?: string; market?: string }>({});

  const validate = (nextCompetitors = competitors, nextMarket = market): boolean => {
    const next: { competitors?: string; market?: string } = {};
    const compList = nextCompetitors
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (compList.length === 0) next.competitors = 'Add at least one competitor.';
    if (compList.length > 5) next.competitors = 'List no more than five competitors.';
    if (!nextMarket.trim()) next.market = 'Add the market you want to understand.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    onSubmit({
      competitors: competitors
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      market: market.trim(),
      ...(geography.trim() ? { geography: geography.trim() } : {}),
      ...(timeframe.trim() ? { timeframe: timeframe.trim() } : {}),
      ...(inviteId.trim() ? { inviteId: inviteId.trim() } : {}),
      mode,
    });
  };

  const compList = competitors
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const isInvalid = compList.length === 0 || compList.length > 5 || !market.trim();

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label
          htmlFor={`${uid}-competitors`}
          className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/80"
        >
          Competitors
        </label>
        <input
          id={`${uid}-competitors`}
          type="text"
          value={competitors}
          onChange={(event) => {
            setCompetitors(event.target.value);
            validate(event.target.value, market);
          }}
          placeholder="e.g. NVIDIA, AMD, Intel"
          aria-invalid={Boolean(errors.competitors)}
          aria-describedby={
            errors.competitors ? `${uid}-competitors-error` : `${uid}-competitors-hint`
          }
          className={FIELD_CLASSES}
        />
        {errors.competitors ? (
          <p
            id={`${uid}-competitors-error`}
            role="alert"
            className="mt-1.5 font-mono-ui text-[11px] text-[#ff9b94]"
          >
            {errors.competitors}
          </p>
        ) : (
          <p id={`${uid}-competitors-hint`} className="mt-1.5 font-mono-ui text-[10.5px] text-[#6b8176]">
            separate names with commas · max five
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={`${uid}-market`}
          className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/80"
        >
          Market
        </label>
        <input
          id={`${uid}-market`}
          type="text"
          value={market}
          onChange={(event) => {
            setMarket(event.target.value);
            validate(competitors, event.target.value);
          }}
          placeholder="e.g. Data-center GPUs"
          aria-invalid={Boolean(errors.market)}
          aria-describedby={errors.market ? `${uid}-market-error` : undefined}
          className={FIELD_CLASSES}
        />
        {errors.market && (
          <p
            id={`${uid}-market-error`}
            role="alert"
            className="mt-1.5 font-mono-ui text-[11px] text-[#ff9b94]"
          >
            {errors.market}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${uid}-geography`}
            className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/60"
          >
            Geography <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <input
            id={`${uid}-geography`}
            type="text"
            value={geography}
            onChange={(event) => setGeography(event.target.value)}
            placeholder="e.g. North America"
            className={FIELD_CLASSES}
          />
        </div>
        <div>
          <label
            htmlFor={`${uid}-timeframe`}
            className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/60"
          >
            Timeframe <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <input
            id={`${uid}-timeframe`}
            type="text"
            value={timeframe}
            onChange={(event) => setTimeframe(event.target.value)}
            placeholder="e.g. FY2025"
            className={FIELD_CLASSES}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`${uid}-invite`}
          className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/60"
        >
          Invite code <span className="normal-case tracking-normal">(optional · needed for live research)</span>
        </label>
        <input
          id={`${uid}-invite`}
          type="password"
          value={inviteId}
          onChange={(event) => setInviteId(event.target.value)}
          placeholder="Paste your invite code"
          autoComplete="off"
          spellCheck={false}
          className={FIELD_CLASSES}
        />
      </div>

      <fieldset>
        <legend className="mb-2.5 font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#98feb8]/80">
          Research depth
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map((item) => {
            const checked = mode === item.value;
            return (
              <label
                key={item.value}
                className={`relative block cursor-pointer rounded-[8px] border p-3.5 transition-colors ${
                  checked
                    ? 'border-[#65f292] bg-[#65f292]/[0.08]'
                    : 'border-[#65f292]/15 bg-[#050c0d]/60 hover:border-[#65f292]/35'
                }`}
              >
                <input
                  type="radio"
                  name="mode"
                  value={item.value}
                  checked={checked}
                  onChange={() => setMode(item.value)}
                  className="sr-only"
                />
                <span className="flex items-center justify-between gap-2">
                  <span className="font-mono-ui text-[12px] font-medium uppercase tracking-[0.08em] text-[#c8ffd9]">
                    {item.label}
                  </span>
                  {checked && <Check className="h-4 w-4 text-[#65f292]" aria-hidden="true" />}
                </span>
                <span className="mt-1.5 block text-[12px] leading-relaxed text-[#82988b]">
                  {item.hint}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[36ch] font-mono-ui text-[10.5px] leading-relaxed text-[#6b8176]">
          reports are built from retrieved sources only. unverifiable claims stay marked.
        </p>
        <Button
          type="submit"
          disabled={isInvalid || busy}
          className="h-11 shrink-0 rounded-[10px] bg-[#65f292] px-5 font-mono-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-[#061217] hover:bg-[#98feb8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Researching…' : 'Run research'}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
