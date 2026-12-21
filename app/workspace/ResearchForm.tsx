'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export interface ResearchInputs {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
}

interface ResearchFormProps {
  onSubmit: (inputs: ResearchInputs) => void;
  defaultCompetitor?: string;
}

const inputClasses =
  'w-full border border-input bg-background px-3 py-2 rounded-md text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export function ResearchForm({ onSubmit, defaultCompetitor }: ResearchFormProps) {
  const [competitors, setCompetitors] = useState(defaultCompetitor ? defaultCompetitor : '');
  const [market, setMarket] = useState('');
  const [geography, setGeography] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [mode, setMode] = useState<'quick' | 'deep'>('quick');
  const [errors, setErrors] = useState<{ competitors?: string; market?: string }>({});

  const validate = (): boolean => {
    const next: { competitors?: string; market?: string } = {};
    const compList = competitors
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
    if (compList.length === 0) {
      next.competitors = 'Competitors required';
    }
    if (!market.trim()) {
      next.market = 'Market required';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      competitors: competitors.split(',').map((c) => c.trim()).filter((c) => c.length > 0),
      market: market.trim(),
      ...(geography.trim() ? { geography: geography.trim() } : {}),
      ...(timeframe.trim() ? { timeframe: timeframe.trim() } : {}),
      mode,
    });
  };

  const compList = competitors.split(',').map((c) => c.trim()).filter((c) => c.length > 0);
  const isInvalid = compList.length === 0 || !market.trim();

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground block">
          Competitors (comma-separated)
          <input
            type="text"
            value={competitors}
            onChange={(e) => {
              setCompetitors(e.target.value);
              validate();
            }}
            placeholder="e.g. NVIDIA, AMD, Intel"
            className={inputClasses}
          />
        </label>
        {errors.competitors && (
          <p className="text-sm text-destructive">{errors.competitors}</p>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground block">
          Market
          <input
            type="text"
            value={market}
            onChange={(e) => {
              setMarket(e.target.value);
              validate();
            }}
            placeholder="e.g. GPU market"
            className={inputClasses}
          />
        </label>
        {errors.market && <p className="text-sm text-destructive">{errors.market}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground block">
          Geography (optional)
          <input
            type="text"
            value={geography}
            onChange={(e) => setGeography(e.target.value)}
            placeholder="e.g. North America"
            className={inputClasses}
          />
        </label>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground block">
          Timeframe (optional)
          <input
            type="text"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            placeholder="e.g. FY2025"
            className={inputClasses}
          />
        </label>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Mode</label>
        <div className="flex gap-2">
          <Button
            variant={mode === 'quick' ? 'default' : 'outline'}
            onClick={() => setMode('quick')}
            role="radio"
            aria-checked={mode === 'quick'}
          >
            Quick
          </Button>
          <Button
            variant={mode === 'deep' ? 'default' : 'outline'}
            onClick={() => setMode('deep')}
            role="radio"
            aria-checked={mode === 'deep'}
          >
            Deep
          </Button>
        </div>
      </div>

      <Button type="submit" disabled={isInvalid} className="w-full">
        Start research
      </Button>
    </form>
  );
}
