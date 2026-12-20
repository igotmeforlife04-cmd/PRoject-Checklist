import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckSquare, ClipboardPaste, Plus } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { ProgressHeader } from './components/ProgressHeader';
import { TaskCard } from './components/TaskCard';
import { CommentDrawer } from './components/CommentDrawer';
import { PasteModal } from './components/PasteModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ToastContainer } from './components/ToastContainer';
import type {
  ChecklistState,
  CommentItem,
  DrawerTarget,
  FilterMode,
  ParsedTask,
  ToastMessage,
} from './types';
import {
  AUTHOR_STORAGE_KEY,
  STORAGE_KEY,
  computeProgress,
  countOpenComments,
  createDemoState,
  decodeSharePayload,
  encodeSharePayload,
  filterTasks,
  parsedTasksToTaskItems,
  safeValidateState,
  serializeToMarkdown,
  splitInlineNote,
  uid,
} from './utils/checklist';

function loadInitialState(): { state: ChecklistState; fromShareLink: boolean } {
  const fromHash = decodeSharePayload(window.location.hash);
  if (fromHash) {
    return { state: fromHash, fromShareLink: true };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const valid = safeValidateState(parsed);
      if (valid) {
        return { state: valid, fromShareLink: false };
      }
    }
  } catch {
    // Ignore malformed localStorage and fall back to demo checklist.
  }

  return { state: createDemoState(), fromShareLink: false };
}

function loadInitialAuthor(): string {
  try {
    return window.localStorage.getItem(AUTHOR_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [initial] = useState(loadInitialState);
  const [state, setState] = useState<ChecklistState>(initial.state);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [newTaskDraft, setNewTaskDraft] = useState('');
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget | null>(null);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [authorName, setAuthorName] = useState(loadInitialAuthor);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const pushToast = useCallback((text: string, tone: 'default' | 'error' = 'default') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Announce shared checklist load once
  useEffect(() => {
    if (initial.fromShareLink) {
      pushToast('Loaded checklist from shared link');
    }
  }, [initial.fromShareLink, pushToast]);

  // Persist checklist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota or privacy mode fallback.
    }
  }, [state]);

  // Persist preferred author name
  useEffect(() => {
    try {
      window.localStorage.setItem(AUTHOR_STORAGE_KEY, authorName);
    } catch {
      // Ignore storage errors.
    }
  }, [authorName]);

  // Track offline/online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const progress = useMemo(() => computeProgress(state.tasks), [state.tasks]);
  const openComments = useMemo(() => countOpenComments(state.tasks), [state.tasks]);
  const filteredRows = useMemo(() => filterTasks(state.tasks, filter), [state.tasks, filter]);

  const activeDrawerData = useMemo(() => {
    if (!drawerTarget) return null;
    const task = state.tasks.find((t) => t.id === drawerTarget.taskId);
    if (!task) return null;
    if (drawerTarget.subtaskId) {
      const sub = task.subtasks.find((s) => s.id === drawerTarget.subtaskId);
      if (!sub) return null;
      return {
        kicker: `Subtask · ${task.title}`,
        title: sub.title,
        note: sub.note,
        comments: sub.comments,
      };
    }
    return {
      kicker: 'Main Task Comments',
      title: task.title,
      note: task.note,
      comments: task.comments,
    };
  }, [drawerTarget, state.tasks]);

  const handleTitleChange = (title: string) => {
    setState((prev) => ({ ...prev, title }));
  };

  const handleAddMainTask = (event: FormEvent) => {
    event.preventDefault();
    const { title, note } = splitInlineNote(newTaskDraft);
    if (!title) return;

    setState((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        {
          id: uid('t'),
          title,
          note,
          completed: false,
          collapsed: false,
          comments: [],
          subtasks: [],
        },
      ],
    }));
    setNewTaskDraft('');
    if (filter === 'completed') setFilter('all');
  };

  const handleToggleTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const handleToggleCollapse = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, collapsed: !t.collapsed } : t)),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    if (drawerTarget?.taskId === taskId) {
      setDrawerTarget(null);
    }
    pushToast('Task deleted');
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s
              ),
            }
          : t
      ),
    }));
  };

  const handleDeleteSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
          : t
      ),
    }));
    if (drawerTarget?.taskId === taskId && drawerTarget.subtaskId === subtaskId) {
      setDrawerTarget(null);
    }
    pushToast('Subtask deleted');
  };

  const handleAddSubtask = (taskId: string, rawText: string) => {
    const { title, note } = splitInlineNote(rawText);
    if (!title) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              collapsed: false,
              subtasks: [
                ...t.subtasks,
                {
                  id: uid('s'),
                  title,
                  note,
                  completed: false,
                  comments: [],
                },
              ],
            }
          : t
      ),
    }));
  };

  const handleExpandAll = () => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => ({ ...t, collapsed: false })),
    }));
  };

  const handleCollapseAll = () => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => ({ ...t, collapsed: true })),
    }));
  };

  const mutateActiveComments = (updater: (comments: CommentItem[]) => CommentItem[]) => {
    if (!drawerTarget) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== drawerTarget.taskId) return t;
        if (drawerTarget.subtaskId) {
          return {
            ...t,
            subtasks: t.subtasks.map((s) =>
              s.id === drawerTarget.subtaskId
                ? { ...s, comments: updater(s.comments) }
                : s
            ),
          };
        }
        return { ...t, comments: updater(t.comments) };
      }),
    }));
  };

  const handleAddComment = (text: string) => {
    const author = authorName.trim() || 'Client';
    mutateActiveComments((comments) => [
      ...comments,
      {
        id: uid('c'),
        author,
        text,
        createdAt: new Date().toISOString(),
        resolved: false,
      },
    ]);
    pushToast('Comment posted');
  };

  const handleToggleResolveComment = (commentId: string) => {
    mutateActiveComments((comments) =>
      comments.map((c) => (c.id === commentId ? { ...c, resolved: !c.resolved } : c))
    );
  };

  const handleDeleteComment = (commentId: string) => {
    mutateActiveComments((comments) => comments.filter((c) => c.id !== commentId));
    pushToast('Comment removed');
  };

  const handleImportParsed = (parsed: ParsedTask[], mode: 'replace' | 'append') => {
    const newTasks = parsedTasksToTaskItems(parsed);
    setState((prev) => ({
      ...prev,
      tasks: mode === 'replace' ? newTasks : [...prev.tasks, ...newTasks],
    }));
    if (mode === 'replace') setDrawerTarget(null);
    setFilter('all');
    pushToast(
      `${mode === 'replace' ? 'Replaced' : 'Appended'} ${newTasks.length} ${
        newTasks.length === 1 ? 'task' : 'tasks'
      }`
    );
  };

  const handleShareLink = async () => {
    const hash = encodeSharePayload(state);
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    const copied = await copyTextToClipboard(shareUrl);
    if (copied) {
      pushToast('Shareable link copied to clipboard');
    } else {
      pushToast('Share link updated in browser address bar');
    }
  };

  const handleCopyMarkdown = async () => {
    const md = serializeToMarkdown(state);
    const copied = await copyTextToClipboard(md);
    if (copied) {
      pushToast('Checklist copied as Markdown');
    } else {
      pushToast('Could not copy to clipboard', 'error');
    }
  };

  const handleExportJson = () => {
    const slug =
      state.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'client-checklist';
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('Exported checklist JSON');
  };

  const handleConfirmReset = () => {
    const demo = createDemoState();
    setState(demo);
    setDrawerTarget(null);
    setFilter('all');
    setResetConfirmOpen(false);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    pushToast('Demo checklist restored');
  };

  const filterOptions: Array<{ id: FilterMode; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'remaining', label: 'Remaining' },
    { id: 'completed', label: 'Completed' },
  ];

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        onOpenPaste={() => setPasteModalOpen(true)}
        onShareLink={handleShareLink}
        onCopyMarkdown={handleCopyMarkdown}
        onExportJson={handleExportJson}
        onRequestReset={() => setResetConfirmOpen(true)}
      />

      <main className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
        <ProgressHeader
          title={state.title}
          onTitleChange={handleTitleChange}
          completed={progress.completed}
          total={progress.total}
          percent={progress.percent}
          openComments={openComments}
          savedLabel={isOnline ? 'Saved locally in browser' : 'Offline — saved locally'}
        />

        {/* Controls Bar */}
        <section
          aria-label="Checklist controls"
          className="mt-5 mb-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div
            role="tablist"
            aria-label="Filter checklist items"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-1"
          >
            {filterOptions.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(option.id)}
                  className={`min-h-[36px] sm:min-h-0 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExpandAll}
              className="min-h-[38px] sm:min-h-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              className="min-h-[38px] sm:min-h-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Collapse All
            </button>
          </div>
        </section>

        {/* Add Main Task */}
        <form onSubmit={handleAddMainTask} className="mb-4 flex gap-2">
          <label htmlFor="new-main-task-input" className="sr-only">
            New main task
          </label>
          <input
            id="new-main-task-input"
            type="text"
            value={newTaskDraft}
            onChange={(e) => setNewTaskDraft(e.target.value)}
            placeholder="Add a main task (':: note' optional)..."
            className="min-h-[44px] sm:min-h-[42px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15"
          />
          <button
            type="submit"
            disabled={!newTaskDraft.trim()}
            className="inline-flex min-h-[44px] sm:min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Task
          </button>
        </form>

        {/* Task List */}
        <section aria-label="Checklist tasks" className="space-y-3">
          {state.tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <CheckSquare className="mx-auto mb-3 h-7 w-7 text-slate-300" aria-hidden="true" />
              <h2 className="font-display text-[16px] font-bold text-slate-900">
                Your checklist is empty
              </h2>
              <p className="mt-1 text-[13.5px] text-slate-500">
                Add a task above, or paste an outline or Markdown list to generate tasks in seconds.
              </p>
              <button
                type="button"
                onClick={() => setPasteModalOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                Paste Checklist
              </button>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <h2 className="font-display text-[15.5px] font-bold text-slate-900">
                No {filter} items
              </h2>
              <p className="mt-1 text-[13.5px] text-slate-500">
                Switch back to All items to view your complete checklist.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Show All Items
              </button>
            </div>
          ) : (
            filteredRows.map(({ task, visibleSubtasks }) => (
              <TaskCard
                key={task.id}
                task={task}
                visibleSubtasks={visibleSubtasks}
                activeTarget={drawerTarget}
                onToggleTask={handleToggleTask}
                onToggleCollapse={handleToggleCollapse}
                onDeleteTask={handleDeleteTask}
                onToggleSubtask={handleToggleSubtask}
                onDeleteSubtask={handleDeleteSubtask}
                onAddSubtask={handleAddSubtask}
                onOpenComments={(taskId, subtaskId) =>
                  setDrawerTarget({ taskId, subtaskId })
                }
              />
            ))
          )}
        </section>
      </main>

      <CommentDrawer
        open={Boolean(activeDrawerData)}
        kicker={activeDrawerData?.kicker ?? ''}
        title={activeDrawerData?.title ?? ''}
        note={activeDrawerData?.note ?? ''}
        comments={activeDrawerData?.comments ?? []}
        authorName={authorName}
        onAuthorChange={setAuthorName}
        onAddComment={handleAddComment}
        onToggleResolve={handleToggleResolveComment}
        onDeleteComment={handleDeleteComment}
        onClose={() => setDrawerTarget(null)}
      />

      <PasteModal
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        onImport={handleImportParsed}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset to demo checklist?"
        description="This replaces your current checklist and comments with the default sample onboarding checklist."
        confirmLabel="Reset Demo"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
