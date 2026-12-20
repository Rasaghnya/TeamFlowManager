import React, { useMemo, useState } from 'react';
import { Columns3, List, Plus, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRIORITIES, Priority, TASK_STATUSES, TaskStatus } from '../types/models';
import { KanbanBoard, TaskListView } from '../components/tasks/KanbanBoard';
import { CreateTaskModal } from '../components/modals/CreateTaskModal';
import { inputClass, primaryBtnClass, selectClass } from '../components/ui/Primitives';

export const MyTasksPage: React.FC = () => {
  const { currentUser, workspaceTasks, workspaceProjects } = useApp();
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'All'>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<TaskStatus>('To Do');

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaceTasks.filter((t) => {
      if (scope === 'mine' && t.assigneeId !== currentUser?.id) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (projectFilter !== 'All' && t.projectId !== projectFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.key.toLowerCase().includes(q) &&
        !t.labels.some((l) => l.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [workspaceTasks, scope, currentUser?.id, statusFilter, priorityFilter, projectFilter, search]);

  const openAddTask = (status: TaskStatus = 'To Do') => {
    setCreateStatus(status);
    setCreateOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
            {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'} shown · Drag
            cards across columns to update workflow status.
          </p>
        </div>
        <button type="button" onClick={() => openAddTask('To Do')} className={primaryBtnClass}>
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* Controls bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scope segmented toggle */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'all'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All tasks
            </button>
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'mine'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Assigned to me
            </button>
          </div>

          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tasks..."
              className={`${inputClass} py-1.5 pl-8 text-xs`}
            />
          </div>

          <select
            value={projectFilter}
            aria-label="Filter by project"
            onChange={(e) => setProjectFilter(e.target.value)}
            className={`${selectClass} py-1.5 text-xs`}
          >
            <option value="All">All projects</option>
            {workspaceProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            aria-label="Filter by priority"
            onChange={(e) => setPriorityFilter(e.target.value as Priority | 'All')}
            className={`${selectClass} py-1.5 text-xs`}
          >
            <option value="All">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {view === 'list' && (
            <select
              value={statusFilter}
              aria-label="Filter by status"
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'All')}
              className={`${selectClass} py-1.5 text-xs`}
            >
              <option value="All">All statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* View switcher */}
        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 lg:self-auto dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setView('board')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              view === 'board'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              view === 'list'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {view === 'board' ? (
        <KanbanBoard tasks={filteredTasks} onAddTask={openAddTask} />
      ) : (
        <TaskListView tasks={filteredTasks} onAddTask={() => openAddTask('To Do')} />
      )}

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultStatus={createStatus}
        defaultAssigneeId={scope === 'mine' ? currentUser?.id : null}
        defaultProjectId={projectFilter !== 'All' ? projectFilter : undefined}
      />
    </div>
  );
};
