import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ActivityItem } from '../types/models';
import { formatRelativeDate } from '../utils/format';
import { Avatar, EmptyState, selectClass } from '../components/ui/Primitives';

type ActivityGroup = 'all' | 'tasks' | 'projects' | 'comments' | 'files' | 'team';

function matchesGroup(item: ActivityItem, group: ActivityGroup): boolean {
  if (group === 'all') return true;
  if (group === 'tasks') {
    return (
      item.type === 'task_created' ||
      item.type === 'task_assigned' ||
      item.type === 'task_completed' ||
      item.type === 'task_status_changed' ||
      item.type === 'deadline_changed'
    );
  }
  if (group === 'projects') return item.type === 'project_created' || item.type === 'project_updated';
  if (group === 'comments') return item.type === 'comment_added';
  if (group === 'files') return item.type === 'file_uploaded';
  if (group === 'team') return item.type === 'member_invited' || item.type === 'member_role_changed';
  return true;
}

function dayBucket(iso: string): string {
  const datePart = iso.slice(0, 10);
  if (datePart === '2026-12-19') return 'Today';
  if (datePart === '2026-12-18') return 'Yesterday';
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const ActivityPage: React.FC = () => {
  const { workspaceActivities, workspaceMembers, getUserById, getProjectById, setSelectedTaskId } =
    useApp();
  const navigate = useNavigate();

  const [group, setGroup] = useState<ActivityGroup>('all');
  const [actorFilter, setActorFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return workspaceActivities.filter((a) => {
      if (!matchesGroup(a, group)) return false;
      if (actorFilter !== 'all' && a.actorId !== actorFilter) return false;
      return true;
    });
  }, [workspaceActivities, group, actorFilter]);

  const groupedByDay = useMemo(() => {
    const map = new Map<string, ActivityItem[]>();
    filtered.forEach((item) => {
      const label = dayBucket(item.createdAt);
      const list = map.get(label) || [];
      list.push(item);
      map.set(label, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Activity
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Chronological record of project updates, task changes, comments, and uploads.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'tasks', label: 'Tasks' },
              { id: 'projects', label: 'Projects' },
              { id: 'comments', label: 'Comments' },
              { id: 'files', label: 'Files' },
              { id: 'team', label: 'Team' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroup(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                group === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={actorFilter}
          aria-label="Filter by team member"
          onChange={(e) => setActorFilter(e.target.value)}
          className={`${selectClass} py-1.5 text-xs`}
        >
          <option value="all">All members</option>
          {workspaceMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {groupedByDay.length === 0 ? (
        <EmptyState
          title="No activity recorded"
          description="Try widening your filter selection or interact with tasks and projects."
        />
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                {day}
              </h2>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#111622]">
                {items.map((item) => {
                  const actor = getUserById(item.actorId);
                  const project = getProjectById(item.projectId);
                  return (
                    <li
                      key={item.id}
                      onClick={() => {
                        if (item.taskId) setSelectedTaskId(item.taskId);
                        else if (item.projectId) navigate(`/projects/${item.projectId}`);
                      }}
                      className="flex cursor-pointer items-start justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <Avatar user={actor} size="md" className="mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm text-slate-700 dark:text-slate-300">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {actor?.name || 'Member'}
                            </span>{' '}
                            {item.summary}
                          </p>
                          {item.detail && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              “{item.detail}”
                            </p>
                          )}
                          {project && (
                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                              {project.name}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                        {formatRelativeDate(item.createdAt)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
