import { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  ClipboardPaste,
  Copy,
  Download,
  Link2,
  MoreHorizontal,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TopBarProps {
  onOpenPaste: () => void;
  onShareLink: () => void;
  onCopyMarkdown: () => void;
  onExportJson: () => void;
  onRequestReset: () => void;
}

export function TopBar({
  onOpenPaste,
  onShareLink,
  onCopyMarkdown,
  onExportJson,
  onRequestReset,
}: TopBarProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 rounded-md"
        >
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-600 text-white"
            aria-hidden="true"
          >
            <CheckSquare className="h-[18px] w-[18px]" strokeWidth={2.25} />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight">
            ClientCheck
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Install App
            </button>
          )}

          <button
            type="button"
            onClick={onShareLink}
            className="hidden md:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Link2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Share Link
          </button>

          <button
            type="button"
            onClick={onOpenPaste}
            className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            Paste Checklist
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="More checklist actions"
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-52 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onShareLink();
                  }}
                  className="flex md:hidden w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Link2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Share Link
                </button>
                {!isInstalled && isInstallable && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      install();
                    }}
                    className="flex sm:hidden w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Smartphone className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    Install App
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onCopyMarkdown();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 sm:py-2 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  Copy Markdown
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportJson();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 sm:py-2 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  Export JSON
                </button>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onRequestReset();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 sm:py-2 text-left text-[13px] font-medium text-red-600 hover:bg-red-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset Demo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
