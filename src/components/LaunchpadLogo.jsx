import React from 'react';

/**
 * Launchpad Coworking signature logo
 * Matches the brand's interlocking angled cream 'L' and dark geometric pointer outline
 */
export default function LaunchpadLogo({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Launchpad Coworking Logo"
    >
      {/* Back layer: Bold rounded cream/off-white angled 'L' */}
      <path
        d="M 48 16 L 18 76 L 64 76"
        stroke="#f5f4ee"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Front layer: Dark charcoal geometric triangle pointer with bottom notch */}
      <path
        d="M 40 10 L 40 90 L 51 76 L 82 76 Z"
        stroke="#1e1e1c"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
