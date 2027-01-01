import React from 'react';

interface KudhaLogoProps {
  className?: string;
  showWordmark?: boolean;
  showTagline?: boolean;
  light?: boolean;
}

export const KudhaLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="kudhaLeafBright" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#65B82E" />
        <stop offset="100%" stopColor="#227A4E" />
      </linearGradient>
      <linearGradient id="kudhaLeafDeep" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#145831" />
        <stop offset="100%" stopColor="#0A3B21" />
      </linearGradient>
    </defs>

    {/* Sprouting leaves on top-right roof */}
    <path d="M77 27 C77 14, 87 7, 94 6 C94 18, 86 27, 77 27 Z" fill="url(#kudhaLeafBright)" />
    <path d="M80 31 C86 21, 96 19, 104 20 C99 30, 90 34, 80 31 Z" fill="url(#kudhaLeafBright)" />

    {/* House roofline & walls */}
    <path
      d="M22 46 L56 18 L90 46"
      stroke="#14452F"
      strokeWidth="8.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M31 44 L31 74 M81 44 L81 74"
      stroke="#14452F"
      strokeWidth="7.5"
      strokeLinecap="round"
    />

    {/* Recycling triangle inside house */}
    <g transform="translate(56, 56)" fill="#3EA32A">
      <g transform="rotate(0)">
        <path d="M-2 -18 L8 -2 L13 -5 L10 6 L-1 4 L4 1 L-6 -15 Z" />
      </g>
      <g transform="rotate(120)">
        <path d="M-2 -18 L8 -2 L13 -5 L10 6 L-1 4 L4 1 L-6 -15 Z" />
      </g>
      <g transform="rotate(240)">
        <path d="M-2 -18 L8 -2 L13 -5 L10 6 L-1 4 L4 1 L-6 -15 Z" />
      </g>
    </g>

    {/* Swooping leaf cradle */}
    <path
      d="M14 66 C18 92, 42 106, 68 96 C50 93, 33 82, 22 68 Z"
      fill="url(#kudhaLeafBright)"
    />
    <path
      d="M100 66 C88 86, 66 98, 36 100 C58 110, 88 99, 100 66 Z"
      fill="url(#kudhaLeafDeep)"
    />
  </svg>
);

export const KudhaLogo: React.FC<KudhaLogoProps> = ({
  className = '',
  showWordmark = true,
  showTagline = false,
  light = false,
}) => (
  <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
    <KudhaLogoMark className="w-11 h-11 sm:w-12 sm:h-12 shrink-0" />
    {showWordmark && (
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-2xl sm:text-[27px] font-black tracking-tight flex items-baseline ${
            light ? 'text-white' : 'text-[#14452F]'
          }`}
        >
          KUDH
          <span className="relative inline-block">
            A
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5 absolute -right-1 bottom-0.5"
              fill="#59AD2C"
              aria-hidden="true"
            >
              <path d="M3 20 C4 10, 11 4, 21 3 C20 13, 14 19, 3 20 Z" />
            </svg>
          </span>
        </span>
        {showTagline && (
          <span
            className={`text-[9.5px] font-semibold tracking-tight mt-0.5 ${
              light ? 'text-[#E4F0E9]' : 'text-[#145831]'
            }`}
          >
            Your Scrap. Your Price. Your Convenience.
          </span>
        )}
      </span>
    )}
  </span>
);

export default KudhaLogo;
