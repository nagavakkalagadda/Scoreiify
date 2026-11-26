import React from 'react';

export default function BallBadge({ badge, isFreeHit, size = 'md' }) {
  const label = typeof badge === 'string' ? badge : (badge?.ballBadge || '0');
  
  let colorClasses = 'badge-dot';
  if (label === '0' || label === 'FH(0)') colorClasses = 'badge-dot';
  else if (label.includes('4')) colorClasses = 'badge-four';
  else if (label.includes('6')) colorClasses = 'badge-six';
  else if (label.includes('W') || label.includes('RO')) colorClasses = 'badge-wicket';
  else if (label.startsWith('WD') || label.startsWith('NB')) colorClasses = 'badge-extra';
  else if (label.includes('B') || label.includes('LB')) colorClasses = 'badge-run';
  else colorClasses = 'badge-run';

  const isFH = isFreeHit || label.startsWith('FH');

  const sizeClasses = size === 'sm'
    ? 'w-6 h-6 text-[10px]'
    : size === 'lg'
    ? 'w-10 h-10 text-sm'
    : 'w-8 h-8 text-xs';

  return (
    <div
      className={`rounded-full flex items-center justify-center font-bold tracking-tight shadow-sm select-none ${sizeClasses} ${colorClasses} ${isFH ? 'badge-fh' : ''}`}
      title={isFH ? `Free Hit Ball: ${label}` : label}
    >
      {label}
    </div>
  );
}
