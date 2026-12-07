export function JoodLogo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 112 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Jood"
        role="img"
      >
        <text
          x="2"
          y="29"
          fill="#132D69"
          fontFamily="var(--font-geist-sans), system-ui, -apple-system, sans-serif"
          fontSize="34"
          fontWeight="800"
          letterSpacing="-1.2"
        >
          jood
        </text>
        {/* Friendly Jood smile curve nestled beneath the "oo" */}
        <path
          d="M34 34.5 C43 41.5, 59 41.5, 68 34.5"
          stroke="#22C55E"
          strokeWidth="4.2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
}
