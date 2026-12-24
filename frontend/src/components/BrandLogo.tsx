import { Link } from 'react-router-dom';

interface BrandLogoProps {
  variant?: 'auto' | 'dark' | 'light';
  showTagline?: boolean;
  minimal?: boolean;
  to?: string;
}

// Clean InsureFlow geometric wordmark ('auto' adapts to theme; 'light'/'dark' stay fixed to panel contrast).
export function BrandLogo({
  variant = 'auto',
  showTagline = false,
  minimal = false,
  to = '/',
}: BrandLogoProps) {
  const titleColor =
    variant === 'light'
      ? 'text-white'
      : variant === 'dark'
        ? 'text-[#111827]'
        : 'text-[#111827] dark:text-white';

  const subtitleColor =
    variant === 'light'
      ? 'text-white/70'
      : variant === 'dark'
        ? 'text-[#4B5563]'
        : 'text-[#6B7280] dark:text-[#9CA3AF]';

  const accentColor =
    variant === 'dark'
      ? 'text-[#2045E8]'
      : variant === 'light'
        ? 'text-[#93C5FD]'
        : 'text-[#2045E8] dark:text-[#60A5FA]';

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      {!minimal && (
        <svg
          width="34"
          height="34"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="14" fill="#111827" />
          <path
            d="M32 11L48 18V30.5C48 41.2 41.2 50.4 32 53.5C22.8 50.4 16 41.2 16 30.5V18L32 11Z"
            fill="#1E293B"
            stroke="#2045E8"
            strokeWidth="3"
          />
          <path
            d="M23 32.5L29 38.5L41.5 26"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span className="flex flex-col leading-tight">
        <span
          className={`font-display text-lg font-extrabold tracking-tight ${titleColor}`}
        >
          InsureFlow<span className={accentColor}>.</span>
        </span>
        {showTagline && (
          <span className={`text-[11px] font-medium ${subtitleColor}`}>
            Insurance claims. Simplified.
          </span>
        )}
      </span>
    </span>
  );

  if (!to) return content;

  return (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
