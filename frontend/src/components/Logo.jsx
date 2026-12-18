import React from 'react';
import { Terminal } from 'lucide-react';

export default function Logo({ size = 'md', showSubtitle = false }) {
  const sizes = {
    sm: { box: 'w-8 h-8', icon: 'w-4 h-4', text: 'text-lg' },
    md: { box: 'w-10 h-10', icon: 'w-5 h-5', text: 'text-2xl' },
    lg: { box: 'w-12 h-12', icon: 'w-6 h-6', text: 'text-3xl sm:text-4xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="flex items-center gap-3">
      <div
        className={`${s.box} rounded-lg bg-[#101813] border border-[#39FF14]/60 flex items-center justify-center shadow-neon`}
      >
        <Terminal className={`${s.icon} text-[#39FF14]`} />
      </div>
      <div>
        <div className={`${s.text} font-extrabold tracking-tight text-[#E8F5E9]`}>
          Code<span className="text-[#39FF14]">Arena</span>
        </div>
        {showSubtitle && (
          <p className="text-xs sm:text-sm font-mono text-[#84958A] tracking-wider">
            Think. Code. Compete.
          </p>
        )}
      </div>
    </div>
  );
}
