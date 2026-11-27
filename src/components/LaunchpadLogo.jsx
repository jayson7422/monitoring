import React from 'react';

/**
 * Launchpad Coworking signature logo
 * Features the distinct geometric interlocking 'L' and upward pointer arrow
 */
export default function LaunchpadLogo({ className = "w-8 h-8", isDark = false }) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
      aria-label="Launchpad Coworking Logo"
    >
      {/* Background soft glow or badge if needed */}
      <defs>
        <pattern id="dotPattern" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#ffffff" fillOpacity="0.4" />
        </pattern>
      </defs>

      {/* Left 'L' / Wing shape */}
      <path
        d="M 44 20 L 32 50 C 29 57 33 66 41 66 L 58 66 C 61 66 63 63 61 60 L 57 53 C 55 50 52 49 49 49 L 43 49 L 47 38 C 48 35 47 31 44 30 Z"
        fill="#ffffff"
        stroke="#1e293b"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Upward / Forward Pointer Arrow */}
      <path
        d="M 50 12 L 80 50 C 83 54 81 60 76 60 L 56 60 L 56 68 C 56 71 52 73 49 71 L 43 66 C 41 64 41 61 41 58 L 41 18 C 41 13 46 10 50 12 Z"
        stroke="#111827"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
