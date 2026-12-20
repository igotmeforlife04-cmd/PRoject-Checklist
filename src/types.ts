export interface CommentItem {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  resolved: boolean;
}

export interface Subtask {
  id: string;
  title: string;
  note: string;
  completed: boolean;
  comments: CommentItem[];
}

export interface TaskItem {
  id: string;
  title: string;
  note: string;
  completed: boolean;
  collapsed: boolean;
  comments: CommentItem[];
  subtasks: Subtask[];
}

export interface ChecklistState {
  title: string;
  tasks: TaskItem[];
}

export type FilterMode = 'all' | 'remaining' | 'completed';

export interface DrawerTarget {
  taskId: string;
  subtaskId: string | null;
}

export interface ParsedSubtask {
  title: string;
  note: string;
  completed: boolean;
}

export interface ParsedTask {
  title: string;
  note: string;
  completed: boolean;
  subtasks: ParsedSubtask[];
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'error';
}
