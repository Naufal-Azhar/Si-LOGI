import { cn } from '../../lib/utils';

export function Button({
  children,
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}) {
  const variants = {
    default: 'bg-[#275bb9] hover:bg-[#204c9c] text-white shadow-sm',
    secondary: 'bg-slate-100 hover:bg-slate-200 text-slate-800',
    outline: 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700',
    ghost: 'hover:bg-slate-100 text-slate-700',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-md',
    default: 'h-10 px-4 text-sm rounded-lg',
    lg: 'h-11 px-5 text-sm rounded-lg',
    icon: 'h-9 w-9 rounded-lg flex items-center justify-center',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className }) {
  return (
    <div
      className={cn(
        'bg-white border border-slate-200/80 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({ children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        className
      )}
    >
      {children}
    </span>
  );
}

export function Switch({ checked, onChange, label, className }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex items-center gap-2 cursor-pointer select-none',
        className
      )}
    >
      <span
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-[#275bb9]' : 'bg-slate-300'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 mt-0.5',
            checked ? 'translate-x-4.5' : 'translate-x-0.5'
          )}
        />
      </span>
      {label && <span className="text-xs font-semibold text-slate-700">{label}</span>}
    </button>
  );
}
