import { useId } from 'react';

export function GitLyzeLogo({ className = 'h-8 w-8' }) {
  const uid = useId();
  const ringGradId = `${uid}-ring`;
  const glassSheenId = `${uid}-sheen`;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-white/[0.08] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_4px_18px_rgba(0,0,0,0.38)] overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={ringGradId} x1="18" y1="8" x2="82" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(255,255,255,0.98)" />
            <stop offset="55%" stopColor="rgba(244,244,245,0.88)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.72)" />
          </linearGradient>
          <linearGradient id={glassSheenId} x1="15" y1="10" x2="80" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>

        {/* Subtle liquid-glass surface highlight */}
        <circle cx="50" cy="50" r="44" fill={`url(#${glassSheenId})`} />

        {/* Outer circular ring */}
        <circle
          cx="50"
          cy="50"
          r="45.2"
          stroke={`url(#${ringGradId})`}
          strokeWidth="6.2"
        />

        {/* Vertical git trunk */}
        <path
          d="M34.5 28V72"
          stroke="#FFFFFF"
          strokeWidth="7.4"
          strokeLinecap="round"
        />

        {/* Curved branch rising into diamond tip */}
        <path
          d="M34.5 62C34.5 50.5 44.5 50 54.5 50C62.5 50 67 45 67 35"
          stroke="#FFFFFF"
          strokeWidth="7.4"
          strokeLinecap="round"
        />

        {/* Top & bottom circular nodes */}
        <circle cx="34.5" cy="27.5" r="7.4" fill="#FFFFFF" />
        <circle cx="34.5" cy="72.5" r="7.4" fill="#FFFFFF" />

        {/* Rotated diamond target node */}
        <rect
          x="-8.8"
          y="-8.8"
          width="17.6"
          height="17.6"
          transform="translate(67 31) rotate(45)"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}
