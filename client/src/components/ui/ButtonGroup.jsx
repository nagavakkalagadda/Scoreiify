import React from 'react';

export function ButtonGroup({ children, className = '', ...props }) {
  return (
    <div
      role="group"
      className={`inline-flex items-stretch gap-1 rounded-lg bg-white/[0.08] p-1 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function ButtonGroupItem({
  children,
  className = '',
  ...props
}) {
  return (
    <button
      type="button"
      className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10 hover:text-white transition-colors active:scale-[0.98] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}