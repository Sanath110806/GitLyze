export function GitLyzeLogo({ className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="9"
        fill="rgba(255,255,255,0.08)"
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="1.25"
      />
      {/* Crystalline branch / prism graph mark */}
      <path
        d="M11.5 9.5V22.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20.5 11.5C20.5 15.2 17.6 17 14 17H11.5"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="11.5" cy="9.5" r="2.2" fill="#FFFFFF" />
      <circle cx="11.5" cy="22.5" r="2.2" fill="rgba(255,255,255,0.85)" />
      <path
        d="M20.5 7.75L23.25 10.5L20.5 13.25L17.75 10.5L20.5 7.75Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
