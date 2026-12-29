interface GharCareLogoProps {
  nightMode?: boolean;
  darkSurface?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  subtitle?: string;
}

export function GharCareLogo({
  nightMode = false,
  darkSurface = false,
  size = 'md',
  showWordmark = true,
  subtitle,
}: GharCareLogoProps) {
  const onDark = nightMode || darkSurface;

  const iconBoxClass =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : 'h-9 w-9 rounded-xl';

  const svgSizeClass =
    size === 'lg'
      ? 'h-6 w-6'
      : size === 'sm'
      ? 'h-4 w-4'
      : 'h-5 w-5';

  const wordmarkClass =
    size === 'lg'
      ? 'text-xl sm:text-2xl'
      : size === 'sm'
      ? 'text-base'
      : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center shadow-[0_2px_10px_rgba(15,29,50,0.18)] ${iconBoxClass} ${
          nightMode
            ? 'bg-[#132F47] text-[#F1F8FA] ring-1 ring-[#234B6B]'
            : darkSurface
            ? 'bg-[#1B3252] text-[#FFFFFF] ring-1 ring-[#2A4870]'
            : 'bg-[#1652A8] text-[#FFFFFF]'
        }`}
      >
        {/* Clean flat geometric House + Burnished Gold Care Cross mark */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={svgSizeClass}
        >
          <path
            d="M3.5 10.75L12 3.75L20.5 10.75"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 9.5V19C6 19.8284 6.67157 20.5 7.5 20.5H16.5C17.3284 20.5 18 19.8284 18 19V9.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 11.75V17.25M9.25 14.5H14.75"
            stroke={nightMode ? '#2DD4BF' : '#60A5FA'}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      </span>

      {showWordmark && (
        <span className="min-w-0 flex flex-col leading-tight">
          <span
            className={`font-display font-semibold tracking-tight whitespace-nowrap ${wordmarkClass} ${
              onDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            Ghar
            <span
              className={
                nightMode
                  ? 'text-[#2DD4BF]'
                  : darkSurface
                  ? 'text-[#60A5FA]'
                  : 'text-[#1652A8]'
              }
            >
              Care
            </span>
          </span>
          {subtitle && (
            <span
              className={`text-xs font-medium truncate ${
                onDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
