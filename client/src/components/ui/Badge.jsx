import React from 'react';

export default function Badge({ children, tone = 'neutral', className = '', ...props }) {
  const tones = {
    neutral: 'bg-white/[0.08] text-[#9aa0a6] border-white/[0.1]',
    live: 'bg-emerald-500 text-black',
    warn: 'bg-amber-500 text-black',
    danger: 'bg-rose-600 text-white',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}