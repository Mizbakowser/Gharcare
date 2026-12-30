import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type WorkspaceAudience = 'patient-family' | 'hospital-staff';

/* ==========================================================================
   1. Buttons — Consistent touch-friendly heights, deep teal primary, coral urgent
   ========================================================================== */

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'ghost' | 'urgent';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0D6E6E] text-white hover:bg-[#095555] border border-transparent shadow-[0_1px_2px_rgba(15,37,55,0.08)]',
  secondary:
    'bg-[#FFFFFF] text-[#0F2537] border border-[#C2D9D3] hover:border-[#0D6E6E] hover:text-[#0D6E6E]',
  subtle:
    'bg-[#E6F5F3] text-[#0D6E6E] border border-[#B7E1DC] hover:bg-[#D5EEEA]',
  ghost:
    'bg-transparent text-[#344B5E] border border-transparent hover:bg-[#EBF5F2] hover:text-[#0F2537]',
  urgent:
    'bg-[#D14338] text-white hover:bg-[#B8352B] border border-transparent shadow-[0_1px_2px_rgba(209,67,56,0.18)]',
};

const BUTTON_SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 text-xs rounded-lg gap-1.5',
  md: 'min-h-[44px] px-4.5 text-sm rounded-xl gap-2',
  lg: 'min-h-[50px] px-6 text-sm sm:text-base rounded-xl gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${BUTTON_VARIANT_STYLES[variant]} ${BUTTON_SIZE_STYLES[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...props}
    />
  );
}

/* ==========================================================================
   2. Cards — Single-elevation clean white surfaces with subtle mint borders
   ========================================================================== */

export interface CardProps {
  children: ReactNode;
  className?: string;
  surface?: 'white' | 'mint';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  as?: 'section' | 'div' | 'article';
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

const CARD_PADDING: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

export function Card({
  children,
  className = '',
  surface = 'white',
  padding = 'md',
  as: Tag = 'section',
  ariaLabel,
  ariaLabelledBy,
}: CardProps) {
  const surfaceClass =
    surface === 'mint'
      ? 'bg-[#F4FAF8] border-[#DCEAE6]'
      : 'bg-[#FFFFFF] border-[#DCEAE6] shadow-[0_1px_2px_rgba(15,37,55,0.03)]';

  return (
    <Tag
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`rounded-2xl border ${surfaceClass} ${CARD_PADDING[padding]} ${className}`}
    >
      {children}
    </Tag>
  );
}

/* ==========================================================================
   3. Form Controls — Accessible heights, crisp borders, deep teal focus
   ========================================================================== */

export function FormField({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-[#0F2537]">
        {label}
        {required && <span className="ml-0.5 text-[#D14338]">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[#5B7083]">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-semibold text-[#D14338]">
          {error}
        </p>
      )}
    </div>
  );
}

const INPUT_BASE =
  'w-full rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-sm text-[#0F2537] placeholder:text-[#5B7083]/70 focus:border-[#0D6E6E] focus:outline-none transition-colors';

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`min-h-[44px] ${INPUT_BASE} ${className}`} {...props} />;
}

export function SelectInput({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`min-h-[44px] cursor-pointer ${INPUT_BASE} ${className}`} {...props} />;
}

export function TextAreaInput({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`py-3 leading-relaxed ${INPUT_BASE} ${className}`} {...props} />;
}

/* ==========================================================================
   4. Alerts — Semantic tones pairing icon + label (never hue alone)
   ========================================================================== */

export type AlertTone = 'info' | 'success' | 'warning' | 'urgent';

const ALERT_TONE_STYLES: Record<
  AlertTone,
  { wrap: string; iconColor: string; titleColor: string; Icon: typeof Info }
> = {
  info: {
    wrap: 'border-[#B7E1DC] bg-[#E6F5F3] text-[#0F2537]',
    iconColor: 'text-[#0D6E6E]',
    titleColor: 'text-[#095555]',
    Icon: Info,
  },
  success: {
    wrap: 'border-[#A7DFD7] bg-[#ECFDF5] text-[#0F2537]',
    iconColor: 'text-[#0F766E]',
    titleColor: 'text-[#0F766E]',
    Icon: CheckCircle2,
  },
  warning: {
    wrap: 'border-[#F3D8A8] bg-[#FEF8EC] text-[#5C3200]',
    iconColor: 'text-[#B45309]',
    titleColor: 'text-[#78350F]',
    Icon: AlertTriangle,
  },
  urgent: {
    wrap: 'border-[#F9C9C4] bg-[#FFF2F0] text-[#7A201A]',
    iconColor: 'text-[#D14338]',
    titleColor: 'text-[#9E241C]',
    Icon: AlertCircle,
  },
};

export function AlertBanner({
  tone = 'info',
  title,
  children,
  action,
  className = '',
}: {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const style = ALERT_TONE_STYLES[tone];
  const Icon = style.Icon;
  return (
    <div
      role={tone === 'urgent' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3.5 text-sm ${style.wrap} ${className}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} strokeWidth={2} aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            {title && (
              <p className={`font-display text-sm font-semibold ${style.titleColor}`}>
                {title}
              </p>
            )}
            <div className="leading-relaxed break-words">{children}</div>
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}

/* ==========================================================================
   5. Data Table — High-density scannable clinical SaaS table container
   ========================================================================== */

export function DataTable({
  headers,
  children,
  caption,
}: {
  headers: Array<{ label: string; align?: 'left' | 'right' }>;
  children: ReactNode;
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#DCEAE6] bg-[#FFFFFF]">
      <table className="w-full border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[#DCEAE6] bg-[#F4FAF8]">
            {headers.map((h) => (
              <th
                key={h.label}
                scope="col"
                className={`px-4 py-2.5 text-xs font-semibold text-[#5B7083] whitespace-nowrap ${
                  h.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EBF5F2] text-[#0F2537]">{children}</tbody>
      </table>
    </div>
  );
}

/* ==========================================================================
   6. Modal Shell — Responsive sheet on mobile, clean dialog on desktop
   ========================================================================== */

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  titleId,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  titleId: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2537]/55 backdrop-blur-[2px] p-0 sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] shadow-[0_24px_56px_-16px_rgba(15,37,55,0.28)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#DCEAE6] bg-[#F4FAF8] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-lg sm:text-xl font-semibold text-[#0F2537]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-sm text-[#5B7083]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] text-[#5B7083] hover:text-[#0F2537] hover:border-[#C2D9D3] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="border-t border-[#DCEAE6] bg-[#F4FAF8]/60 px-5 py-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   7. Skeleton Loader Rows — Geometry-matched loading placeholder
   ========================================================================== */

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading workspace content"
      className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
    >
      <div className="skeleton-line h-5 w-48 rounded-md" />
      <div className="divide-y divide-[#EBF5F2]">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 py-3.5 first:pt-2 last:pb-0">
            <div className="flex-1 space-y-2">
              <div className="skeleton-line h-4 w-3/5 rounded-md" />
              <div className="skeleton-line h-3 w-2/5 rounded-md" />
            </div>
            <div className="skeleton-line h-8 w-20 rounded-lg shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
