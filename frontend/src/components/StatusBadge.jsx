import React from 'react';

const STATUS_STYLES = {
  Waiting: 'bg-amber-500/10 text-amber-300 border-amber-400/30',
  Active: 'bg-[#39FF14]/15 text-[#39FF14] border-[#39FF14]/40',
  Completed: 'bg-sky-500/10 text-sky-300 border-sky-400/30',
  Closed: 'bg-zinc-500/15 text-[#84958A] border-zinc-500/30',
  Easy: 'bg-[#39FF14]/10 text-[#9AFF80] border-[#39FF14]/30',
  Medium: 'bg-amber-500/10 text-amber-300 border-amber-400/30',
  Hard: 'bg-[#FF5252]/10 text-[#FF5252] border-[#FF5252]/30',
  Submitted: 'bg-[#39FF14]/15 text-[#39FF14] border-[#39FF14]/40',
  'In Progress': 'bg-amber-500/10 text-amber-300 border-amber-400/30',
  Joined: 'bg-zinc-500/15 text-[#84958A] border-zinc-500/30',
};

export default function StatusBadge({ value }) {
  const cls = STATUS_STYLES[value] || 'bg-[#101813] text-[#84958A] border-[#84958A]/30';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${cls}`}
    >
      {value}
    </span>
  );
}
