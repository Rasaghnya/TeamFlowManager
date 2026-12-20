import React, { useMemo, useState } from 'react';
import { Search, Trash2, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLES, Role } from '../types/models';
import { formatRelativeDate } from '../utils/format';
import { canAssignRole, canRemoveTarget } from '../utils/permissions';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  inputClass,
  primaryBtnClass,
  ProgressBar,
  selectClass,
} from '../components/ui/Primitives';
import { InviteMemberModal } from '../components/modals/WorkspaceModal';

export const TeamPage: React.FC = () => {
  const {
    currentUser,
    currentRole,
    permissions,
    workspaceMembers,
    workspaceProjects,
    workspaceTasks,
    updateMemberRole,
    removeMember,
  } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'All'>('All');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const memberStats = useMemo(() => {
    return workspaceMembers.map((member) => {
      const assignedProjects = workspaceProjects.filter((p) => p.memberIds.includes(member.id));
      const assignedTasks = workspaceTasks.filter((t) => t.assigneeId === member.id);
      const completedTasks = assignedTasks.filter((t) => t.status === 'Done').length;
      const rate =
        assignedTasks.length > 0 ? Math.round((completedTasks / assignedTasks.length) * 100) : 0;
      return {
        ...member,
        projectCount: assignedProjects.length,
        taskCount: assignedTasks.length,
        completedCount: completedTasks,
        completionRate: rate,
      };
    });
  }, [workspaceMembers, workspaceProjects, workspaceTasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memberStats.filter((m) => {
      if (roleFilter !== 'All' && m.role !== roleFilter) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.email.toLowerCase().includes(q) &&
        !m.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [memberStats, search, roleFilter]);

  const summary = useMemo(() => {
    const owners = workspaceMembers.filter((m) => m.role === 'Owner').length;
    const managers = workspaceMembers.filter((m) => m.role === 'Manager').length;
    const membersWithTasks = memberStats.filter((m) => m.taskCount > 0);
    const avgRate =
      membersWithTasks.length > 0
        ? Math.round(
            membersWithTasks.reduce((sum, m) => sum + m.completionRate, 0) /
              membersWithTasks.length
          )
        : 0;
    return { total: workspaceMembers.length, owners, managers, avgRate };
  }, [workspaceMembers, memberStats]);

  const removingUser = workspaceMembers.find((m) => m.id === removingId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Team
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage workspace members, roles, project assignments, and completion statistics.
          </p>
        </div>
        {permissions.canInviteMembers && (
          <button type="button" onClick={() => setInviteOpen(true)} className={primaryBtnClass}>
            <UserPlus className="h-4 w-4" />
            Invite Member
          </button>
        )}
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111622]">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total members</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {summary.total}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Owners</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {summary.owners}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Managers</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {summary.managers}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg. completion</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {summary.avgRate}%
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1 sm:flex-initial">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or title..."
            className={`${inputClass} py-1.5 pl-8 text-xs`}
          />
        </div>
        <select
          value={roleFilter}
          aria-label="Filter by role"
          onChange={(e) => setRoleFilter(e.target.value as Role | 'All')}
          className={`${selectClass} py-1.5 text-xs`}
        >
          <option value="All">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Members table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No team members match"
          description="Try clearing the search query or role filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="w-36 px-4 py-3 font-medium">Role</th>
                <th className="w-24 px-4 py-3 text-right font-medium">Projects</th>
                <th className="w-28 px-4 py-3 text-right font-medium">Tasks</th>
                <th className="w-40 px-4 py-3 font-medium">Completion</th>
                <th className="w-28 px-4 py-3 text-right font-medium">Last active</th>
                <th className="w-16 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.map((member) => {
                const isSelf = member.id === currentUser?.id;
                const canChange =
                  !isSelf &&
                  ROLES.some(
                    (r) => r !== member.role && canAssignRole(currentRole, member.role, r)
                  );
                const canRemove = canRemoveTarget(
                  currentRole,
                  currentUser?.id || '',
                  member.role,
                  member.id
                );

                return (
                  <tr
                    key={member.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar user={member} size="md" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                            {member.name}
                            {isSelf && (
                              <span className="ml-1.5 text-xs font-normal text-slate-400">
                                (you)
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {member.email} · {member.title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {canChange ? (
                        <select
                          value={member.role}
                          aria-label={`Role for ${member.name}`}
                          onChange={(e) => updateMemberRole(member.id, e.target.value as Role)}
                          className={`${selectClass} py-1 text-xs`}
                        >
                          {ROLES.filter(
                            (r) =>
                              r === member.role || canAssignRole(currentRole, member.role, r)
                          ).map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {member.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-700 tabular-nums dark:text-slate-300">
                      {member.projectCount}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-700 tabular-nums dark:text-slate-300">
                      {member.completedCount} / {member.taskCount}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ProgressBar value={member.completionRate} className="h-1.5 flex-1" />
                        <span className="w-8 text-right text-xs text-slate-500 tabular-nums">
                          {member.completionRate}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatRelativeDate(member.lastActiveAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => setRemovingId(member.id)}
                          aria-label={`Remove ${member.name}`}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <InviteMemberModal open={inviteOpen} onClose={() => setInviteOpen(false)} />

      <ConfirmDialog
        open={Boolean(removingUser)}
        onClose={() => setRemovingId(null)}
        onConfirm={() => {
          if (removingUser) removeMember(removingUser.id);
        }}
        title={`Remove ${removingUser?.name}?`}
        description="They will lose access to this workspace and be unassigned from its projects."
        confirmLabel="Remove Member"
      />
    </div>
  );
};
