import React, { useState } from 'react';
import { MessageSquare, Paperclip, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Task, TASK_STATUSES, TaskStatus } from '../../types/models';
import {
  formatShortDate,
  isOverdue,
  priorityTextClass,
  taskStatusTextClass,
} from '../../utils/format';
import { Avatar, EmptyState, selectClass } from '../ui/Primitives';

interface KanbanBoardProps {
  tasks: Task[];
  showProject?: boolean;
  onAddTask: (status: TaskStatus) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  showProject = true,
  onAddTask,
}) => {
  const { getUserById, getProjectById, updateTask, setSelectedTaskId, notify } = useApp();
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);
    setDragOverStatus(null);
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== targetStatus) {
      updateTask(task.id, { status: targetStatus });
      notify('success', `${task.key} moved to ${targetStatus}`);
    }
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {TASK_STATUSES.map((status) => {
        const columnTasks = tasks.filter((t) => t.status === status);
        const isOver = dragOverStatus === status;
        return (
          <section
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverStatus !== status) setDragOverStatus(status);
            }}
            onDragLeave={() => {
              if (dragOverStatus === status) setDragOverStatus(null);
            }}
            onDrop={(e) => handleDrop(e, status)}
            className={`flex w-72 shrink-0 flex-col rounded-xl border transition-colors ${
              isOver
                ? 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-950/20'
                : 'border-slate-200/80 bg-slate-100/55 dark:border-slate-800/80 dark:bg-[#0E121B]'
            }`}
            aria-label={`${status} column`}
          >
            {/* Column header */}
            <div className="flex items-center justify-between px-3.5 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {status}
                </h3>
                <span className="text-xs text-slate-400 tabular-nums dark:text-slate-500">
                  {columnTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddTask(status)}
                aria-label={`Add task to ${status}`}
                title={`Add task to ${status}`}
                className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Cards */}
            <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-3 min-h-[120px]">
              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200/90 px-3 py-8 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
                  Drop a task here
                </div>
              ) : (
                columnTasks.map((task) => {
                  const assignee = getUserById(task.assigneeId);
                  const project = getProjectById(task.projectId);
                  const overdue = isOverdue(task.dueDate, task.status);
                  const isDragging = draggedTaskId === task.id;
                  return (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverStatus(null);
                      }}
                      onClick={() => setSelectedTaskId(task.id)}
                      className={`group cursor-pointer rounded-lg border border-slate-200/90 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111622] dark:hover:border-slate-700 ${
                        isDragging ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
                        <span className="font-mono tabular-nums">{task.key}</span>
                        <span className={priorityTextClass(task.priority)}>{task.priority}</span>
                      </div>

                      <h4 className="mt-1.5 text-sm font-medium leading-snug text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                        {task.title}
                      </h4>

                      {(showProject || task.labels.length > 0) && (
                        <p className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400">
                          {showProject && project ? project.name : ''}
                          {showProject && project && task.labels.length > 0 ? ' · ' : ''}
                          {task.labels.join(' · ')}
                        </p>
                      )}

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
                        <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums dark:text-slate-500">
                          <span
                            className={
                              overdue
                                ? 'font-medium text-red-600 dark:text-red-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {overdue ? 'Overdue · ' : ''}
                            {formatShortDate(task.dueDate)}
                          </span>
                          {task.comments.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="h-3 w-3" />
                              {task.comments.length}
                            </span>
                          )}
                          {task.attachments.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="h-3 w-3" />
                              {task.attachments.length}
                            </span>
                          )}
                        </div>
                        <Avatar user={assignee} size="xs" />
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

interface TaskListViewProps {
  tasks: Task[];
  showProject?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onAddTask?: () => void;
}

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  showProject = true,
  emptyTitle = 'No tasks match your filters',
  emptyDescription = 'Try clearing active filters or create a new task to get started.',
  onAddTask,
}) => {
  const { getUserById, getProjectById, updateTask, setSelectedTaskId } = useApp();

  if (tasks.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={
          onAddTask ? (
            <button
              type="button"
              onClick={onAddTask}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              New Task
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <th className="w-24 px-4 py-3 font-medium">Key</th>
            <th className="px-4 py-3 font-medium">Task</th>
            {showProject && <th className="px-4 py-3 font-medium">Project</th>}
            <th className="w-36 px-4 py-3 font-medium">Status</th>
            <th className="w-24 px-4 py-3 font-medium">Priority</th>
            <th className="w-40 px-4 py-3 font-medium">Assignee</th>
            <th className="w-28 px-4 py-3 text-right font-medium">Due</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {tasks.map((task) => {
            const assignee = getUserById(task.assigneeId);
            const project = getProjectById(task.projectId);
            const overdue = isOverdue(task.dueDate, task.status);
            return (
              <tr
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className="cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {task.key}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{task.title}</p>
                  {task.labels.length > 0 && (
                    <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                      {task.labels.join(' · ')}
                    </p>
                  )}
                </td>
                {showProject && (
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {project?.name || '—'}
                  </td>
                )}
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={task.status}
                    aria-label={`Status for ${task.key}`}
                    onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
                    className={`${selectClass} py-1 text-xs ${taskStatusTextClass(task.status)}`}
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s} className="text-slate-900 dark:text-slate-100">
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={`px-4 py-3 text-xs ${priorityTextClass(task.priority)}`}>
                  {task.priority}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar user={assignee} size="xs" />
                    <span className="truncate text-xs text-slate-700 dark:text-slate-300">
                      {assignee?.name || 'Unassigned'}
                    </span>
                  </div>
                </td>
                <td
                  className={`px-4 py-3 text-right text-xs tabular-nums ${
                    overdue
                      ? 'font-medium text-red-600 dark:text-red-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {formatShortDate(task.dueDate)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
