import React from 'react';

export default function Tabs({ options, value, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-lg bg-white/[0.08] p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-white/15 text-white'
                : 'text-[#9aa0a6] hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}