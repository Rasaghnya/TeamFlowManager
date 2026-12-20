import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { TASK_STATUSES } from '../types/models';
import {
  calculateProjectProgress,
  downloadCSV,
  formatShortDate,
  isOverdue,
  priorityTextClass,
} from '../utils/format';
import { Avatar, secondaryBtnClass } from '../components/ui/Primitives';

const PIE_COLORS: Record<string, string> = {
  Backlog: '#94A3B8',
  'To Do': '#64748B',
  'In Progress': '#4F46E5',
  'In Review': '#D97706',
  Done: '#16A34A',
};

export const ReportsPage: React.FC = () => {
  const {
    activeWorkspace,
    workspaceProjects,
    workspaceTasks,
    workspaceMembers,
    getUserById,
    getProjectById,
    setSelectedTaskId,
    notify,
  } = useApp();

  const completionByProject = useMemo(
    () =>
      workspaceProjects.map((p) => {
        const tasks = workspaceTasks.filter((t) => t.projectId === p.id);
        const done = tasks.filter((t) => t.status === 'Done').length;
        return {
          name: p.name.length > 20 ? `${p.name.slice(0, 20)}…` : p.name,
          rate: calculateProjectProgress(p.id, workspaceTasks, p.status === 'Completed' ? 100 : 0),
          done,
          total: tasks.length,
        };
      }),
    [workspaceProjects, workspaceTasks]
  );

  const taskDistribution = useMemo(
    () =>
      TASK_STATUSES.map((status) => ({
        name: status,
        value: workspaceTasks.filter((t) => t.status === status).length,
      })).filter((d) => d.value > 0),
    [workspaceTasks]
  );

  const workloadByMember = useMemo(
    () =>
      workspaceMembers
        .map((m) => {
          const mine = workspaceTasks.filter((t) => t.assigneeId === m.id);
          return {
            name: m.name.split(' ')[0],
            Done: mine.filter((t) => t.status === 'Done').length,
            Active: mine.filter((t) => t.status === 'In Progress' || t.status === 'In Review').length,
            Queued: mine.filter((t) => t.status === 'To Do' || t.status === 'Backlog').length,
          };
        })
        .filter((r) => r.Done + r.Active + r.Queued > 0),
    [workspaceMembers, workspaceTasks]
  );

  const progressOverTime = useMemo(() => {
    const total = Math.max(workspaceTasks.length, 1);
    const doneNow = workspaceTasks.filter((t) => t.status === 'Done').length;
    const currentPct = Math.round((doneNow / total) * 100);
    return [
      { week: 'Nov 7', planned: 18, actual: Math.max(4, Math.round(currentPct * 0.25)) },
      { week: 'Nov 14', planned: 28, actual: Math.max(8, Math.round(currentPct * 0.42)) },
      { week: 'Nov 21', planned: 40, actual: Math.max(12, Math.round(currentPct * 0.58)) },
      { week: 'Nov 28', planned: 52, actual: Math.max(16, Math.round(currentPct * 0.72)) },
      { week: 'Dec 5', planned: 64, actual: Math.max(20, Math.round(currentPct * 0.85)) },
      { week: 'Dec 12', planned: 76, actual: Math.max(22, Math.round(currentPct * 0.94)) },
      { week: 'Dec 19', planned: 85, actual: currentPct },
    ];
  }, [workspaceTasks]);

  const overdueTasks = useMemo(
    () =>
      workspaceTasks
        .filter((t) => isOverdue(t.dueDate, t.status))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [workspaceTasks]
  );

  const kpis = useMemo(() => {
    const total = workspaceTasks.length;
    const done = workspaceTasks.filter((t) => t.status === 'Done').length;
    const rate = total > 0 ? Math.round((done / total) * 100) : 0;
    const avgPerMember =
      workspaceMembers.length > 0 ? (total / workspaceMembers.length).toFixed(1) : '0';
    return { total, done, rate, overdue: overdueTasks.length, avgPerMember };
  }, [workspaceTasks, overdueTasks.length, workspaceMembers.length]);

  const handleExport = () => {
    const rows: string[][] = [
      ['Key', 'Title', 'Project', 'Status', 'Priority', 'Assignee', 'Due Date'],
      ...workspaceTasks.map((t) => [
        t.key,
        t.title,
        getProjectById(t.projectId)?.name || '',
        t.status,
        t.priority,
        getUserById(t.assigneeId)?.name || 'Unassigned',
        t.dueDate,
      ]),
    ];
    downloadCSV(`${activeWorkspace.slug}-report.csv`, rows);
    notify('success', 'CSV report downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Delivery rates, task distribution, overdue exposure, and team workload.
          </p>
        </div>
        <button type="button" onClick={handleExport} className={secondaryBtnClass}>
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111622]">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completion rate</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.rate}%
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completed tasks</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.done} / {kpis.total}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Overdue tasks</p>
          <p
            className={`font-display mt-1 text-2xl font-semibold tabular-nums ${
              kpis.overdue > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {kpis.overdue}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg. tasks / member</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.avgPerMember}
          </p>
        </div>
      </div>

      {/* Charts 2x2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111622]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Progress over time
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Planned baseline vs. cumulative workspace completion
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={progressOverTime} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.45} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v) => `${v}%`} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="planned"
                  name="Planned"
                  stroke="#94A3B8"
                  fill="#94A3B8"
                  fillOpacity={0.12}
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="Actual"
                  stroke="#4F46E5"
                  fill="#4F46E5"
                  fillOpacity={0.16}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111622]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Task distribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Share of tasks across Kanban columns
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={2}
                >
                  {taskDistribution.map((entry) => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111622]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Team workload &amp; productivity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assigned tasks broken down by state per contributor
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadByMember} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.45} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Done" stackId="a" fill="#16A34A" barSize={24} />
                <Bar dataKey="Active" stackId="a" fill="#4F46E5" barSize={24} />
                <Bar dataKey="Queued" stackId="a" fill="#CBD5E1" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111622]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Project completion rates
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Percent of tasks completed in each project
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={completionByProject}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 8, bottom: 0 }}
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
                  width={130}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v) => [`${v}%`, 'Completion']} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="rate" radius={[0, 4, 4, 0]} barSize={16}>
                  {completionByProject.map((p, i) => (
                    <Cell key={i} fill={p.rate === 100 ? '#16A34A' : '#4F46E5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Overdue table */}
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Overdue tasks ({overdueTasks.length})
          </h2>
        </div>
        {overdueTasks.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No overdue tasks in this workspace.
          </p>
        ) : (
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="w-24 px-5 py-3 font-medium">Key</th>
                <th className="px-4 py-3 font-medium">Task</th>
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="w-24 px-4 py-3 font-medium">Priority</th>
                <th className="w-40 px-4 py-3 font-medium">Assignee</th>
                <th className="w-28 px-5 py-3 text-right font-medium">Due date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {overdueTasks.map((task) => {
                const assignee = getUserById(task.assigneeId);
                const project = getProjectById(task.projectId);
                return (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{task.key}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {task.title}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {project?.name}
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
                    <td className="px-5 py-3 text-right text-xs font-medium text-red-600 tabular-nums dark:text-red-400">
                      {formatShortDate(task.dueDate)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
