import React from 'react';

const styles = {
  primary:
    'bg-emerald-500 hover:bg-emerald-600 text-black font-semibold',
  secondary:
    'bg-white/10 hover:bg-white/15 text-white font-medium',
  ghost:
    'bg-transparent hover:bg-white/10 text-[#9aa0a6] hover:text-white font-medium',
  danger:
    'bg-rose-600 hover:bg-rose-700 text-white font-semibold',
};

export default function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs transition-colors active:scale-[0.98] ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}