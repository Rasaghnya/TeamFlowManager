import { Priority, ProjectStatus, REFERENCE_TODAY, Task, TaskStatus } from '../types/models';

export function getTodayISO(): string {
  return REFERENCE_TODAY;
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'No date';
  const date = parseISODate(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(dateStr: string): string {
  if (!dateStr) return 'No date';
  const date = parseISODate(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isOverdue(dateStr: string, status?: TaskStatus | ProjectStatus): boolean {
  if (!dateStr || status === 'Done' || status === 'Completed') return false;
  return dateStr < getTodayISO();
}

export function daysUntil(dateStr: string): number {
  const target = parseISODate(dateStr).getTime();
  const today = parseISODate(getTodayISO()).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDate(isoTimestamp: string): string {
  const now = new Date('2026-12-19T21:57:00-08:00').getTime();
  const then = new Date(isoTimestamp).getTime();
  const diffMin = Math.round((now - then) / 60000);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(isoTimestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function calculateProjectProgress(projectId: string, tasks: Task[], fallback?: number): number {
  const projectTasks = tasks.filter((t) => t.projectId === projectId);
  if (projectTasks.length === 0) return fallback ?? 0;
  const doneCount = projectTasks.filter((t) => t.status === 'Done').length;
  return Math.round((doneCount / projectTasks.length) * 100);
}

export function priorityTextClass(priority: Priority): string {
  switch (priority) {
    case 'Urgent':
      return 'text-red-700 dark:text-red-400 font-medium';
    case 'High':
      return 'text-amber-700 dark:text-amber-400 font-medium';
    case 'Medium':
      return 'text-slate-700 dark:text-slate-300';
    case 'Low':
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function projectStatusTextClass(status: ProjectStatus): string {
  switch (status) {
    case 'Active':
      return 'text-emerald-700 dark:text-emerald-400 font-medium';
    case 'Planning':
      return 'text-indigo-700 dark:text-indigo-400 font-medium';
    case 'On Hold':
      return 'text-amber-700 dark:text-amber-400 font-medium';
    case 'Completed':
      return 'text-slate-600 dark:text-slate-400 font-medium';
  }
}

export function taskStatusTextClass(status: TaskStatus): string {
  switch (status) {
    case 'Done':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'In Progress':
      return 'text-indigo-700 dark:text-indigo-400';
    case 'In Review':
      return 'text-amber-700 dark:text-amber-400';
    case 'To Do':
      return 'text-slate-700 dark:text-slate-300';
    case 'Backlog':
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'workspace';
}

export function makeProjectKey(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'PRJ';
}

export function downloadCSV(filename: string, rows: string[][]): void {
  const escape = (val: string) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
