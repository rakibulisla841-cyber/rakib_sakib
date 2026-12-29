import React from 'react';
import { OrgEmblem } from './OrgEmblem';
import { ORG_ESTABLISHED, ORG_NAME } from '../types/org';

interface SplashScreenProps {
  onStart: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen w-full bg-forest flex flex-col items-center justify-center px-6 py-10 relative overflow-hidden">
      {/* Subtle geometric radial background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(229,183,59,0.14),transparent_56%)]"
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        <div className="drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)] mb-7">
          <OrgEmblem size={172} />
        </div>

        <h1 className="text-[24px] sm:text-[28px] font-bold text-white leading-snug tracking-tight px-2">
          {ORG_NAME}
        </h1>
        <p className="mt-2.5 text-[15px] text-white/80 font-medium tabular-nums">
          {ORG_ESTABLISHED}
        </p>

        <button
          type="button"
          onClick={onStart}
          className="mt-12 w-full min-h-[54px] rounded-full bg-splash-sky hover:bg-splash-sky-hover active:scale-[0.985] text-[#042f08] font-bold text-[17px] transition-all shadow-[0_8px_24px_rgba(24,184,248,0.28)] cursor-pointer"
        >
          শুরু করুন
        </button>
      </div>
    </div>
  );
};
