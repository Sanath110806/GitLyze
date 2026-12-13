import { useId } from 'react';

export function GitLyzeLogo({ className = 'h-8 w-8' }) {
  const uid = useId();
  const glassSheenId = `${uid}-sheen`;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full border border-white/[0.2] bg-white/[0.08] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_16px_rgba(0,0,0,0.35)] overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={glassSheenId} x1="15" y1="10" x2="80" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>

        {/* Subtle liquid-glass surface highlight */}
        <circle cx="50" cy="50" r="48" fill={`url(#${glassSheenId})`} />

        {/* Vertical git trunk */}
        <path
          d="M34 26V74"
          stroke="#FFFFFF"
          strokeWidth="8.2"
          strokeLinecap="round"
        />

        {/* Curved branch rising into diamond tip */}
        <path
          d="M34 63C34 50.5 44.5 50 55 50C63.5 50 68.5 44.5 68.5 33.5"
          stroke="#FFFFFF"
          strokeWidth="8.2"
          strokeLinecap="round"
        />

        {/* Top & bottom circular nodes */}
        <circle cx="34" cy="26" r="8.4" fill="#FFFFFF" />
        <circle cx="34" cy="74" r="8.4" fill="#FFFFFF" />

        {/* Rotated diamond target node */}
        <rect
          x="-9.8"
          y="-9.8"
          width="19.6"
          height="19.6"
          transform="translate(68.5 29.5) rotate(45)"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}
