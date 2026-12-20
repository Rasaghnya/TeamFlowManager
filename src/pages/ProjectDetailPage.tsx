import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, FileText, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TaskStatus } from '../types/models';
import {
  calculateProjectProgress,
  formatFileSize,
  formatFullDate,
  formatRelativeDate,
  priorityTextClass,
  projectStatusTextClass,
} from '../utils/format';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  primaryBtnClass,
  ProgressBar,
  secondaryBtnClass,
} from '../components/ui/Primitives';
import { KanbanBoard, TaskListView } from '../components/tasks/KanbanBoard';
import { CreateTaskModal } from '../components/modals/CreateTaskModal';
import { ProjectFormModal } from '../components/modals/ProjectFormModal';

type Tab = 'board' | 'list' | 'overview' | 'files';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const {
    workspaceProjects,
    workspaceTasks,
    workspaceMembers,
    permissions,
    getUserById,
    updateProject,
    deleteProject,
    setSelectedTaskId,
  } = useApp();

  const project = workspaceProjects.find((p) => p.id === projectId);
  const [tab, setTab] = useState<Tab>('board');
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState<TaskStatus>('To Do');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const projectTasks = useMemo(
    () => workspaceTasks.filter((t) => t.projectId === project?.id),
    [workspaceTasks, project?.id]
  );

  const projectFiles = useMemo(() => {
    return projectTasks.flatMap((t) =>
      t.attachments.map((att) => ({ ...att, taskKey: t.key, taskId: t.id, taskTitle: t.title }))
    );
  }, [projectTasks]);

  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        description="This project may have been deleted or belongs to a different workspace."
        action={
          <Link to="/projects" className={primaryBtnClass}>
            Back to Projects
          </Link>
        }
      />
    );
  }

  const owner = getUserById(project.ownerId);
  const progress = calculateProjectProgress(
    project.id,
    workspaceTasks,
    project.status === 'Completed' ? 100 : 0
  );
  const doneCount = projectTasks.filter((t) => t.status === 'Done').length;
  const members = project.memberIds
    .map((id) => getUserById(id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));
  const unassignedMembers = workspaceMembers.filter((m) => !project.memberIds.includes(m.id));

  const openAddTask = (status: TaskStatus = 'To Do') => {
    setCreateTaskStatus(status);
    setCreateTaskOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb + title */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link to="/projects" className="hover:text-slate-900 dark:hover:text-slate-200">
              Projects
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">{project.key}</span>
          </nav>
          <h1 className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {project.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span className={projectStatusTextClass(project.status)}>{project.status}</span>
            <span aria-hidden="true">·</span>
            <span className={priorityTextClass(project.priority)}>{project.priority} priority</span>
            <span aria-hidden="true">·</span>
            <span>
              {formatFullDate(project.startDate)} – {formatFullDate(project.deadline)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {doneCount}/{projectTasks.length} tasks ({progress}%)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canEditProject && (
            <button type="button" onClick={() => setEditOpen(true)} className={secondaryBtnClass}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          )}
          {permissions.canDeleteProject && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              aria-label="Delete project"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button type="button" onClick={() => openAddTask('To Do')} className={primaryBtnClass}>
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-6 overflow-x-auto">
          {(
            [
              { id: 'board', label: 'Board' },
              { id: 'list', label: `List (${projectTasks.length})` },
              { id: 'overview', label: 'Overview' },
              { id: 'files', label: `Files (${projectFiles.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`border-b-2 pb-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                tab === item.id
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'board' && (
        <KanbanBoard tasks={projectTasks} showProject={false} onAddTask={openAddTask} />
      )}

      {tab === 'list' && (
        <TaskListView
          tasks={projectTasks}
          showProject={false}
          emptyTitle="No tasks in this project yet"
          emptyDescription="Create the first task to start tracking progress on this project."
          onAddTask={() => openAddTask('To Do')}
        />
      )}

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111622]">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                About this project
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {project.description || 'No description added yet.'}
              </p>

              <div className="mt-6 space-y-2 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  <span>Overall completion</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {progress}% ({doneCount} of {projectTasks.length} tasks)
                  </span>
                </div>
                <ProgressBar value={progress} className="h-2" />
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-4 dark:border-slate-800">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Owner</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {owner?.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Start date</dt>
                  <dd className="mt-1 text-slate-800 tabular-nums dark:text-slate-200">
                    {formatFullDate(project.startDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Deadline</dt>
                  <dd className="mt-1 text-slate-800 tabular-nums dark:text-slate-200">
                    {formatFullDate(project.deadline)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Last updated</dt>
                  <dd className="mt-1 text-slate-800 tabular-nums dark:text-slate-200">
                    {formatRelativeDate(project.updatedAt)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111622]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Team members ({members.length})
            </h2>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar user={m} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {m.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {m.id === project.ownerId ? 'Project owner' : m.title}
                      </p>
                    </div>
                  </div>
                  {permissions.canEditProject && m.id !== project.ownerId && (
                    <button
                      type="button"
                      onClick={() =>
                        updateProject(project.id, {
                          memberIds: project.memberIds.filter((id) => id !== m.id),
                        })
                      }
                      className="text-xs text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {permissions.canEditProject && unassignedMembers.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <UserPlus className="h-3.5 w-3.5" />
                  Add member to project
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!id) return;
                    updateProject(project.id, { memberIds: [...project.memberIds, id] });
                    e.target.value = '';
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="">Select a teammate...</option>
                  {unassignedMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'files' && (
        <div>
          {projectFiles.length === 0 ? (
            <EmptyState
              title="No files attached yet"
              description="Open any task in this project to upload specs, screenshots, or reports."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">File</th>
                    <th className="px-4 py-3 font-medium">Task</th>
                    <th className="px-4 py-3 font-medium">Uploaded by</th>
                    <th className="px-4 py-3 text-right font-medium">Size</th>
                    <th className="px-4 py-3 text-right font-medium">Added</th>
                    <th className="w-16 px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {projectFiles.map((file) => {
                    const uploader = getUserById(file.uploadedById);
                    return (
                      <tr key={file.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {file.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedTaskId(file.taskId)}
                            className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            <span className="font-mono">{file.taskKey}</span> · {file.taskTitle}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {uploader?.name || 'Member'}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-500 tabular-nums">
                          {formatFileSize(file.size)}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-500 tabular-nums">
                          {formatRelativeDate(file.uploadedAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {file.dataUrl && (
                            <a
                              href={file.dataUrl}
                              download={file.name}
                              aria-label={`Download ${file.name}`}
                              className="inline-flex rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        defaultProjectId={project.id}
        defaultStatus={createTaskStatus}
      />

      <ProjectFormModal open={editOpen} onClose={() => setEditOpen(false)} project={project} />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteProject(project.id);
          navigate('/projects');
        }}
        title={`Delete ${project.name}?`}
        description="This permanently removes the project and all of its tasks."
        confirmLabel="Delete Project"
      />
    </div>
  );
};
