import { useEffect, useRef } from 'react';

interface ProgressHeaderProps {
  title: string;
  onTitleChange: (title: string) => void;
  completed: number;
  total: number;
  percent: number;
  openComments: number;
  savedLabel: string;
}

export function ProgressHeader({
  title,
  onTitleChange,
  completed,
  total,
  percent,
  openComments,
  savedLabel,
}: ProgressHeaderProps) {
  const isComplete = total > 0 && completed === total;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  useEffect(() => {
    const handleResize = () => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <section
      aria-label="Checklist overview"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="mb-5">
        <label htmlFor="checklist-title-input" className="sr-only">
          Checklist title
        </label>
        <textarea
          ref={textareaRef}
          id="checklist-title-input"
          rows={1}
          value={title}
          onChange={(e) => onTitleChange(e.target.value.replace(/\r?\n/g, ' '))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          placeholder="Untitled Client Checklist"
          className="font-display -mx-2 block w-[calc(100%+1rem)] resize-none overflow-hidden rounded-lg border border-transparent bg-transparent px-2 py-1 text-[21px] sm:text-[26px] font-bold leading-snug tracking-tight text-slate-900 transition-colors hover:border-slate-200 hover:bg-slate-50/70 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-500/15"
        />

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500">
          <span>{savedLabel}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="tabular-nums">
            {openComments} {openComments === 1 ? 'open comment' : 'open comments'}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300">
            ·
          </span>
          <span className="w-full sm:w-auto">Select any row to add or resolve comments</span>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <div className="mb-2.5 flex items-baseline justify-between gap-3">
          <p className="text-[13.5px] font-medium text-slate-600 tabular-nums">
            <strong className="font-semibold text-slate-900">{completed}</strong> of{' '}
            <strong className="font-semibold text-slate-900">{total}</strong> items completed
            {isComplete ? ' — All done' : ''}
          </p>
          <span
            className={`font-display text-xl font-bold tracking-tight tabular-nums transition-colors ${
              isComplete ? 'text-emerald-700' : 'text-indigo-600'
            }`}
          >
            {percent}%
          </span>
        </div>

        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Checklist completion progress"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${
              isComplete ? 'bg-emerald-600' : 'bg-indigo-600'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </section>
  );
}
