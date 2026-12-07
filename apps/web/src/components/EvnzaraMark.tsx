import React from 'react';

interface EvnzaraMarkProps {
  className?: string;
  size?: number;
}

export function EvnzaraMark({ className = 'text-white', size = 28 }: EvnzaraMarkProps) {
  const height = Math.round(size * 1.3);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 156"
      width={size}
      height={height}
      fill="none"
      role="img"
      aria-label="EVNZARA"
      className={className}
    >
      <polygon points="14,24 40,39 40,151 14,136" fill="currentColor" />
      <polygon points="41.5,39 106,2 106,28 41.5,65" fill="currentColor" />
      <polygon points="41.5,82 106,45 106,71 64,95" fill="currentColor" />
      <polygon points="41.5,125 106,88 106,114 41.5,151" fill="currentColor" />
    </svg>
  );
}
