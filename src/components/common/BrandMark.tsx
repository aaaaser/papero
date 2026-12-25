interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-5 h-5' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="3"
        width="13"
        height="18"
        rx="2"
        className="stroke-[#111827]"
        strokeWidth="1.75"
      />
      <path
        d="M8 8.5h5M8 12h5M8 15.5h3"
        className="stroke-[#1D4ED8]"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M17 6h1.5A1.5 1.5 0 0 1 20 7.5v11a1.5 1.5 0 0 1-1.5 1.5H17"
        className="stroke-[#9CA3AF]"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
