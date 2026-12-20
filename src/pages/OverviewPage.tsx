import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { TASK_STATUSES } from '../types/models';
import {
  calculateProjectProgress,
  daysUntil,
  formatRelativeDate,
  formatShortDate,
  isOverdue,
  priorityTextClass,
} from '../utils/format';
import { Avatar, primaryBtnClass, secondaryBtnClass } from '../components/ui/Primitives';
import { CreateTaskModal } from '../components/modals/CreateTaskModal';
import { ProjectFormModal } from '../components/modals/ProjectFormModal';

const STATUS_BAR_COLORS: Record<string, string> = {
  Backlog: '#94A3B8',
  'To Do': '#64748B',
  'In Progress': '#4F46E5',
  'In Review': '#D97706',
  Done: '#16A34A',
};

export const OverviewPage: React.FC = () => {
  const {
    currentUser,
    activeWorkspace,
    permissions,
    workspaceProjects,
    workspaceTasks,
    workspaceActivities,
    getUserById,
    getProjectById,
    setSelectedTaskId,
    updateTask,
    notify,
  } = useApp();
  const navigate = useNavigate();

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  const metrics = useMemo(() => {
    const totalProjects = workspaceProjects.length;
    const activeProjects = workspaceProjects.filter((p) => p.status === 'Active').length;
    const completedProjects = workspaceProjects.filter((p) => p.status === 'Completed').length;
    const pendingTasks = workspaceTasks.filter((t) => t.status !== 'Done').length;
    const overdueTasks = workspaceTasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
    const doneTasks = workspaceTasks.filter((t) => t.status === 'Done').length;
    const productivity =
      workspaceTasks.length > 0 ? Math.round((doneTasks / workspaceTasks.length) * 100) : 0;

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      pendingTasks,
      overdueTasks,
      productivity,
    };
  }, [workspaceProjects, workspaceTasks]);

  const projectProgressData = useMemo(() => {
    return workspaceProjects.slice(0, 6).map((p) => ({
      name: p.name.length > 22 ? `${p.name.slice(0, 22)}…` : p.name,
      fullName: p.name,
      progress: calculateProjectProgress(p.id, workspaceTasks, p.status === 'Completed' ? 100 : 0),
    }));
  }, [workspaceProjects, workspaceTasks]);

  const statusDistributionData = useMemo(() => {
    return TASK_STATUSES.map((status) => ({
      status,
      count: workspaceTasks.filter((t) => t.status === status).length,
    }));
  }, [workspaceTasks]);

  const myTasks = useMemo(() => {
    return workspaceTasks
      .filter((t) => t.assigneeId === currentUser?.id && t.status !== 'Done')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [workspaceTasks, currentUser?.id]);

  const upcomingDeadlines = useMemo(() => {
    return workspaceTasks
      .filter((t) => t.status !== 'Done' && t.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [workspaceTasks]);

  const recentActivities = useMemo(
    () => workspaceActivities.slice(0, 6),
    [workspaceActivities]
  );

  const firstName = currentUser?.name.split(' ')[0] || 'there';

  const statItems = [
    { label: 'Total projects', value: String(metrics.totalProjects), to: '/projects' },
    { label: 'Active projects', value: String(metrics.activeProjects), to: '/projects' },
    { label: 'Completed', value: String(metrics.completedProjects), to: '/projects' },
    { label: 'Pending tasks', value: String(metrics.pendingTasks), to: '/my-tasks' },
    {
      label: 'Overdue tasks',
      value: String(metrics.overdueTasks),
      to: '/my-tasks',
      danger: metrics.overdueTasks > 0,
    },
    { label: 'Completion rate', value: `${metrics.productivity}%`, to: '/reports' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Good evening, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {activeWorkspace.name} · Saturday, Dec 19, 2026
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {permissions.canCreateProject && (
            <button
              type="button"
              onClick={() => setNewProjectOpen(true)}
              className={secondaryBtnClass}
            >
              New Project
            </button>
          )}
          <button
            type="button"
            onClick={() => setNewTaskOpen(true)}
            className={primaryBtnClass}
          >
            <Plus className="h-4 w-4" />
            New Task
          </button>
        </div>
      </div>

      {/* KPI Strip — single flat bordered container with hairline dividers */}
      <section
        aria-label="Workspace summary metrics"
        className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111622]"
      >
        {statItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.to)}
            className="flex flex-col items-start px-5 py-4 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
          >
            <span className="text-xs text-slate-500 dark:text-slate-400">{item.label}</span>
            <span
              className={`font-display mt-1.5 text-2xl font-semibold tabular-nums ${
                item.danger
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {item.value}
            </span>
          </button>
        ))}
      </section>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-3 dark:border-slate-800 dark:bg-[#111622]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Project progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Percentage of completed tasks per project
              </p>
            </div>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              Reports
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {projectProgressData.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">No projects in this workspace.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={projectProgressData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" opacity={0.45} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={145}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Completed']}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                    }}
                  />
                  <Bar dataKey="progress" radius={[0, 4, 4, 0]} barSize={16}>
                    {projectProgressData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.progress === 100 ? '#16A34A' : '#4F46E5'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#111622]">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tasks by stage
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current workflow distribution
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={statusDistributionData}
                margin={{ top: 8, right: 8, left: -20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.45} />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [value, 'Tasks']}
                  contentStyle={{
                    fontSize: '12px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={28}>
                  {statusDistributionData.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_BAR_COLORS[entry.status]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Assigned tasks + Upcoming deadlines */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              My assigned tasks
            </h2>
            <Link
              to="/my-tasks"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              View all
            </Link>
          </div>
          {myTasks.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No open tasks assigned to you.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {myTasks.map((task) => {
                const project = getProjectById(task.projectId);
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          updateTask(task.id, { status: 'Done' });
                          notify('success', `Marked ${task.key} complete`);
                        }}
                        aria-label={`Mark ${task.title} complete`}
                        className="mt-0.5 text-slate-300 transition-colors hover:text-emerald-600 dark:text-slate-600 dark:hover:text-emerald-400"
                      >
                        <Circle className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className="min-w-0 text-left"
                      >
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono">{task.key}</span> · {project?.name} ·{' '}
                          <span className={priorityTextClass(task.priority)}>{task.priority}</span>
                        </p>
                      </button>
                    </div>
                    <span
                      className={`shrink-0 text-xs tabular-nums ${
                        overdue
                          ? 'font-medium text-red-600 dark:text-red-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatShortDate(task.dueDate)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Upcoming deadlines
            </h2>
            <Link
              to="/calendar"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              Open calendar
            </Link>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No upcoming task deadlines.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {upcomingDeadlines.map((task) => {
                const assignee = getUserById(task.assigneeId);
                const diff = daysUntil(task.dueDate);
                const overdue = diff < 0;
                const dueLabel = overdue
                  ? `${Math.abs(diff)}d overdue`
                  : diff === 0
                  ? 'Due today'
                  : diff === 1
                  ? 'Tomorrow'
                  : formatShortDate(task.dueDate);
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar user={assignee} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {task.status} · {assignee?.name || 'Unassigned'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs tabular-nums ${
                          overdue
                            ? 'font-medium text-red-600 dark:text-red-400'
                            : diff <= 2
                            ? 'font-medium text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {dueLabel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent activity */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recent activity
          </h2>
          <Link
            to="/activity"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            Full timeline
          </Link>
        </div>
        {recentActivities.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No recorded activity yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {recentActivities.map((item) => {
              const actor = getUserById(item.actorId);
              return (
                <li
                  key={item.id}
                  onClick={() => {
                    if (item.taskId) setSelectedTaskId(item.taskId);
                    else if (item.projectId) navigate(`/projects/${item.projectId}`);
                  }}
                  className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3 text-sm transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar user={actor} size="sm" />
                    <p className="truncate text-slate-700 dark:text-slate-300">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {actor?.name || 'Member'}
                      </span>{' '}
                      {item.summary}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-slate-400 tabular-nums">
                    {item.type === 'task_completed' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{formatRelativeDate(item.createdAt)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <CreateTaskModal open={newTaskOpen} onClose={() => setNewTaskOpen(false)} />
      <ProjectFormModal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} />
    </div>
  );
};
