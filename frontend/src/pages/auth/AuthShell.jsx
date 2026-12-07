import { Link } from 'react-router-dom';
import { CalendarDays, Check, Sparkles, Timer } from 'lucide-react';

export function NotionLogoMark({ size = 28 }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-[8px] bg-accent text-white shadow-xs select-none"
    >
      <Check style={{ width: Math.round(size * 0.56), height: Math.round(size * 0.56) }} strokeWidth={3} />
    </span>
  );
}

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-shell text-ink flex flex-col">
      <header className="flex h-14 items-center justify-between px-6 border-b border-hairline bg-canvas/80 backdrop-blur-sm">
        <Link to="/login" className="inline-flex items-center gap-2.5 text-ink no-underline">
          <NotionLogoMark size={26} />
          <span className="font-display text-[15px] font-bold tracking-[-0.02em]">NotionBD</span>
        </Link>
        <span className="text-[12px] font-medium text-ink-muted">Faster · Calmer · Clearer</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-[400px] rounded-2xl border border-hairline bg-canvas p-7 shadow-[var(--shadow-sheet)]">
          <div className="mb-6">
            <h1 className="font-display text-[24px] font-bold tracking-[-0.025em] text-ink leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-[13.5px] text-ink-secondary leading-relaxed">{subtitle}</p>
            )}
          </div>

          {children}

          {footer && (
            <div className="mt-6 pt-5 border-t border-hairline text-[13px] text-ink-secondary">
              {footer}
            </div>
          )}

          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-hairline pt-4 text-[11px] text-ink-muted">
            <div className="flex flex-col items-center gap-1 text-center">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Smart Capture</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <Timer aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Focus Timer</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Week Planner</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
