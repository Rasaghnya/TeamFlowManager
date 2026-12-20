import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PRIORITIES,
  Priority,
  Project,
  PROJECT_STATUSES,
  ProjectStatus,
} from '../types/models';
import {
  calculateProjectProgress,
  formatShortDate,
  isOverdue,
  priorityTextClass,
  projectStatusTextClass,
} from '../utils/format';
import {
  Avatar,
  AvatarStack,
  ConfirmDialog,
  EmptyState,
  inputClass,
  primaryBtnClass,
  ProgressBar,
  selectClass,
} from '../components/ui/Primitives';
import { ProjectFormModal } from '../components/modals/ProjectFormModal';

export const ProjectsPage: React.FC = () => {
  const {
    workspaceProjects,
    workspaceTasks,
    permissions,
    getUserById,
    deleteProject,
  } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'All'>('All');
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaceProjects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && p.priority !== priorityFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.key.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [workspaceProjects, search, statusFilter, priorityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Projects
          </h1>
          <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
            {workspaceProjects.length} {workspaceProjects.length === 1 ? 'project' : 'projects'} in
            this workspace
          </p>
        </div>
        {permissions.canCreateProject && (
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setFormOpen(true);
            }}
            className={primaryBtnClass}
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className={`${inputClass} py-1.5 pl-8 text-xs`}
            />
          </div>

          <select
            value={statusFilter}
            aria-label="Filter by status"
            onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'All')}
            className={`${selectClass} py-1.5 text-xs`}
          >
            <option value="All">All statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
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
        </div>

        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 sm:self-auto dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setView('grid')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              view === 'grid'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setView('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              view === 'table'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Adjust your search or create a new project to start organizing team tasks."
          action={
            permissions.canCreateProject ? (
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setFormOpen(true);
                }}
                className={primaryBtnClass}
              >
                New Project
              </button>
            ) : undefined
          }
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => {
            const pTasks = workspaceTasks.filter((t) => t.projectId === project.id);
            const doneCount = pTasks.filter((t) => t.status === 'Done').length;
            const progress = calculateProjectProgress(
              project.id,
              workspaceTasks,
              project.status === 'Completed' ? 100 : 0
            );
            const members = project.memberIds.map((id) => getUserById(id));
            const overdue = isOverdue(project.deadline, project.status);

            return (
              <article
                key={project.id}
                onClick={() => navigate(`/projects/${project.id}`)}
                className="group flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111622] dark:hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{project.key}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className={projectStatusTextClass(project.status)}>{project.status}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className={priorityTextClass(project.priority)}>{project.priority}</span>
                  </p>
                  {(permissions.canEditProject || permissions.canDeleteProject) && (
                    <div
                      className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {permissions.canEditProject && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject(project);
                            setFormOpen(true);
                          }}
                          aria-label={`Edit ${project.name}`}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {permissions.canDeleteProject && (
                        <button
                          type="button"
                          onClick={() => setDeletingProject(project)}
                          aria-label={`Delete ${project.name}`}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <h2 className="font-display mt-2 text-base font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                  {project.name}
                </h2>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {project.description || 'No project summary provided.'}
                </p>

                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span>
                      {doneCount} of {pTasks.length} tasks done
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {progress}%
                    </span>
                  </div>
                  <ProgressBar value={progress} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <AvatarStack users={members} max={4} size="xs" />
                  <span
                    className={`text-xs tabular-nums ${
                      overdue
                        ? 'font-medium text-red-600 dark:text-red-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Due {formatShortDate(project.deadline)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="w-28 px-4 py-3 font-medium">Status</th>
                <th className="w-24 px-4 py-3 font-medium">Priority</th>
                <th className="w-40 px-4 py-3 font-medium">Owner</th>
                <th className="w-44 px-4 py-3 font-medium">Progress</th>
                <th className="w-28 px-4 py-3 text-right font-medium">Deadline</th>
                <th className="w-20 px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredProjects.map((project) => {
                const owner = getUserById(project.ownerId);
                const progress = calculateProjectProgress(
                  project.id,
                  workspaceTasks,
                  project.status === 'Completed' ? 100 : 0
                );
                return (
                  <tr
                    key={project.id}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {project.name}
                      </p>
                      <p className="text-xs text-slate-400 font-mono">{project.key}</p>
                    </td>
                    <td className={`px-4 py-3 text-xs ${projectStatusTextClass(project.status)}`}>
                      {project.status}
                    </td>
                    <td className={`px-4 py-3 text-xs ${priorityTextClass(project.priority)}`}>
                      {project.priority}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar user={owner} size="xs" />
                        <span className="truncate text-xs text-slate-700 dark:text-slate-300">
                          {owner?.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ProgressBar value={progress} className="h-1.5 flex-1" />
                        <span className="w-9 text-right text-xs text-slate-600 tabular-nums dark:text-slate-300">
                          {progress}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatShortDate(project.deadline)}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        {permissions.canEditProject && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProject(project);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${project.name}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {permissions.canDeleteProject && (
                          <button
                            type="button"
                            onClick={() => setDeletingProject(project)}
                            aria-label={`Delete ${project.name}`}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingProject(null);
        }}
        project={editingProject}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={() => {
          if (deletingProject) deleteProject(deletingProject.id);
        }}
        title={`Delete ${deletingProject?.name}?`}
        description="This permanently removes the project along with all of its tasks, comments, and scheduled events."
        confirmLabel="Delete Project"
      />
    </div>
  );
};
