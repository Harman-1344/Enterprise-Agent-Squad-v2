'use client';

import { useState } from 'react';
import { Nav } from './Nav';
import { Carousel } from './Carousel';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface HeroProps {
  onAgentSelect?: (role: string) => void;
}

export function Hero({ onAgentSelect }: HeroProps) {
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const handleAgentSelect = (role: string) => {
    setSelectedRole(role);
    onAgentSelect?.(role);
  };

  return (
    <section className="relative w-full h-screen overflow-hidden bg-[#080A19]">
      <Nav />

      <div className="relative z-10 h-full flex flex-col">
        <div className="flex-1 flex items-center py-8">
          <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 md:px-[82px] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10 lg:gap-12">
            <div className="max-w-[593px]">
              <h1 className="text-white text-[36px] sm:text-[52px] md:text-[64px] lg:text-[72px] font-normal leading-[0.95] mb-5 sm:mb-8">
                Market intelligence from your agent squad
              </h1>
              <p className="text-white/80 text-[16px] sm:text-[18px] md:text-[20px] font-[450] leading-[1.3] max-w-[370px] mb-7 sm:mb-10">
                Research competitors, compare pricing, and position your product with source-backed
                evidence — no fabricated URLs, no unsupported claims.
              </p>
              <div className="flex flex-wrap gap-3 sm:gap-4">
                <Button className="h-[46px] sm:h-[51px] px-5 sm:px-[27px] bg-[#E9E9E9] rounded-[12px] text-[#0A0707] text-[14px] sm:text-[15.5px] font-[450] leading-[15.5px] transition-opacity hover:opacity-90">
                  Start free
                </Button>
                <Button className="h-[46px] sm:h-[51px] px-5 sm:px-[27px] rounded-[12px] border border-white text-white text-[14px] sm:text-[15.5px] font-[450] leading-[15.5px] transition-opacity hover:opacity-80">
                  See a sample
                </Button>
              </div>
            </div>

            <Card className="w-full max-w-[405px] mx-auto lg:mx-0 rounded-[24px] sm:rounded-[33px] bg-[rgba(17,16,15,0.35)] backdrop-blur-[20px] p-5 sm:p-8 pb-5 sm:pb-6 border border-white/10">
              <CardContent className="p-0 pt-0">
                <p className="text-white text-[16px] sm:text-[20px] font-[450] leading-[20px] mb-3 sm:mb-4">
                  Sample report
                </p>
                <p className="mb-2 sm:mb-3">
                  <span className="text-white text-[28px] sm:text-[46px] font-[450] leading-[1]">
                    3
                  </span>
                  <span className="text-white/20 text-[28px] sm:text-[46px] font-[450] leading-[1]">
                    competitors
                  </span>
                </p>
                <div className="flex items-center gap-[10px] mb-6 sm:mb-8">
                  <span className="px-[6px] py-[7px] bg-white/20 rounded-[6px] text-white text-[12px] sm:text-[14px] font-[450] leading-[14px]">
                    +32.4%
                  </span>
                  <span className="text-white/80 text-[12px] sm:text-[14px] font-[450] leading-[14px] opacity-70">
                    vs. previous period
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 3D agent carousel below the copy row */}
        <div className="w-full bg-[#080A19]/80 backdrop-blur-sm border-t border-white/5">
          <Carousel onAgentSelect={handleAgentSelect} />
        </div>
      </div>
    </section>
  );
}
