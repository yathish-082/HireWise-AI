import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';

interface FlipCardProps {
  front: React.ReactNode;
  back: React.ReactNode;
  heightClass?: string;
  accentGradient?: string;
}

export function FlipCard({
  front,
  back,
  heightClass = 'h-64',
  accentGradient = 'from-indigo-500/35 via-violet-500/25 to-cyan-500/35',
}: FlipCardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className={`perspective-1000 w-full ${heightClass}`}>
      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        aria-pressed={flipped}
        className="group relative w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-2xl"
      >
        <div
          className={`preserve-3d relative w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            flipped ? 'rotate-y-180' : 'group-hover:-translate-y-0.5'
          }`}
        >
          {/* Front Face */}
          <div
            className={`backface-hidden absolute inset-0 rounded-2xl p-[1px] bg-gradient-to-br ${accentGradient}`}
          >
            <div className="h-full w-full rounded-[15px] bg-white dark:bg-[#0B1120] p-5 flex flex-col justify-between">
              <div className="flex-1 min-h-0 overflow-hidden">{front}</div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                <span>Click card to inspect breakdown</span>
                <RotateCw className="w-3.5 h-3.5 text-indigo-500 transition-transform group-hover:rotate-45" />
              </div>
            </div>
          </div>

          {/* Back Face */}
          <div
            className={`backface-hidden rotate-y-180 absolute inset-0 rounded-2xl p-[1px] bg-gradient-to-br ${accentGradient}`}
          >
            <div className="h-full w-full rounded-[15px] bg-slate-50 dark:bg-[#0E162B] p-5 flex flex-col justify-between">
              <div className="flex-1 min-h-0 overflow-y-auto pr-1">{back}</div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span>Click to flip back</span>
                <RotateCw className="w-3.5 h-3.5 text-cyan-500" />
              </div>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}
