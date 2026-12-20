import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownRight,
  Download,
  FileText,
  Paperclip,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PRIORITIES, Priority, TASK_STATUSES, TaskStatus } from '../../types/models';
import { formatFileSize, formatRelativeDate, isOverdue } from '../../utils/format';
import { Avatar, ConfirmDialog, inputClass, primaryBtnClass, selectClass } from '../ui/Primitives';

export const TaskDetailDrawer: React.FC = () => {
  const {
    db,
    selectedTaskId,
    setSelectedTaskId,
    workspaceProjects,
    workspaceMembers,
    permissions,
    getUserById,
    getProjectById,
    updateTask,
    deleteTask,
    addComment,
    addAttachment,
    removeAttachment,
    notify,
  } = useApp();

  const task = useMemo(
    () => db.tasks.find((t) => t.id === selectedTaskId) || null,
    [db.tasks, selectedTaskId]
  );

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setNewLabel('');
      setCommentBody('');
      setReplyingToId(null);
      setReplyBody('');
    }
  }, [task?.id]);

  useEffect(() => {
    if (!selectedTaskId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmDelete) setSelectedTaskId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedTaskId, confirmDelete, setSelectedTaskId]);

  if (!task) return null;

  const project = getProjectById(task.projectId);
  const overdue = isOverdue(task.dueDate, task.status);
  const topComments = task.comments.filter((c) => !c.parentId);
  const repliesByParent = task.comments.reduce<Record<string, typeof task.comments>>((acc, c) => {
    if (c.parentId) {
      acc[c.parentId] = [...(acc[c.parentId] || []), c];
    }
    return acc;
  }, {});

  const commitTitle = () => {
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) {
      updateTask(task.id, { title: trimmed });
      notify('success', 'Task updated');
    } else if (!trimmed) {
      setTitle(task.title);
    }
  };

  const commitDescription = () => {
    if (description !== task.description) {
      updateTask(task.id, { description });
      notify('success', 'Description saved');
    }
  };

  const handleAddLabel = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed || task.labels.includes(trimmed)) return;
    updateTask(task.id, { labels: [...task.labels, trimmed] });
    setNewLabel('');
  };

  const handleRemoveLabel = (label: string) => {
    updateTask(task.id, { labels: task.labels.filter((l) => l !== label) });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      if (file.size <= 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          addAttachment(task.id, {
            name: file.name,
            size: file.size,
            mimeType: file.type,
            dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
          });
        };
        reader.readAsDataURL(file);
      } else {
        addAttachment(task.id, {
          name: file.name,
          size: file.size,
          mimeType: file.type,
        });
      }
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    addComment(task.id, commentBody);
    setCommentBody('');
  };

  const handlePostReply = (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    addComment(task.id, replyBody, parentId);
    setReplyBody('');
    setReplyingToId(null);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[1px]"
        onClick={() => setSelectedTaskId(null)}
        aria-hidden="true"
      />
      <aside
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111622]"
        role="dialog"
        aria-modal="true"
        aria-label={`Task details for ${task.key}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="truncate">{project?.name || 'Project'}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono font-medium text-slate-800 tabular-nums dark:text-slate-200">
              {task.key}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {permissions.canDeleteTask && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete task"
                title="Delete task"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedTaskId(null)}
              aria-label="Close panel"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
            className="font-display w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xl font-semibold text-slate-900 transition-colors hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none dark:text-slate-100 dark:hover:border-slate-700 dark:focus:bg-slate-900"
          />

          {/* Metadata grid */}
          <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 border-y border-slate-100 py-4 text-sm sm:grid-cols-2 dark:border-slate-800/80">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">Status</span>
              <select
                value={task.status}
                onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
                className={`${selectClass} w-40 py-1.5 text-xs`}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">Priority</span>
              <select
                value={task.priority}
                onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}
                className={`${selectClass} w-40 py-1.5 text-xs`}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">Assignee</span>
              <select
                value={task.assigneeId || ''}
                onChange={(e) => updateTask(task.id, { assigneeId: e.target.value || null })}
                className={`${selectClass} w-40 py-1.5 text-xs`}
              >
                <option value="">Unassigned</option>
                {workspaceMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Due date {overdue && <span className="text-red-600 dark:text-red-400">· Overdue</span>}
              </span>
              <input
                type="date"
                value={task.dueDate}
                onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
                className={`${selectClass} w-40 py-1.5 text-xs tabular-nums ${
                  overdue ? 'border-red-300 text-red-700 dark:border-red-800 dark:text-red-300' : ''
                }`}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">Project</span>
              <select
                value={task.projectId}
                onChange={(e) => updateTask(task.id, { projectId: e.target.value })}
                className={`${selectClass} w-40 py-1.5 text-xs`}
              >
                {workspaceProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">Labels</span>
              <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                {task.labels.map((label, idx) => (
                  <span key={label} className="inline-flex items-center gap-1">
                    {idx > 0 && (
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{label}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveLabel(label)}
                      aria-label={`Remove label ${label}`}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {task.labels.length < 4 && (
                  <form onSubmit={handleAddLabel} className="inline-flex items-center">
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="+ label"
                      className="w-16 border-b border-transparent bg-transparent text-xs text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:text-slate-200"
                    />
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-6">
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">Description</h3>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={commitDescription}
              placeholder="Add implementation details, scope, or acceptance criteria..."
              className="mt-2 w-full rounded-lg border border-transparent bg-slate-50/70 px-3 py-2.5 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 transition-colors hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-slate-700 dark:focus:bg-slate-900"
            />
          </div>

          {/* Attachments */}
          <div className="mt-7">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Attachments ({task.attachments.length})
              </h3>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Attach file
              </button>
            </div>

            {task.attachments.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                No files uploaded yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {task.attachments.map((att) => {
                  const uploader = getUserById(att.uploadedById);
                  return (
                    <li key={att.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                            {att.name}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            {formatFileSize(att.size)} · Uploaded by {uploader?.name || 'Member'} ·{' '}
                            {formatRelativeDate(att.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {att.dataUrl && (
                          <a
                            href={att.dataUrl}
                            download={att.name}
                            aria-label={`Download ${att.name}`}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => removeAttachment(task.id, att.id)}
                          aria-label={`Remove ${att.name}`}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Comments & Discussions */}
          <div className="mt-7">
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Discussion ({task.comments.length})
            </h3>

            <form onSubmit={handlePostComment} className="mt-3 flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment or progress update..."
                className={inputClass}
              />
              <button type="submit" disabled={!commentBody.trim()} className={primaryBtnClass}>
                <Send className="h-3.5 w-3.5" />
                Post
              </button>
            </form>

            {topComments.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
                No comments yet. Start a thread with your teammates above.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {topComments.map((comment) => {
                  const author = getUserById(comment.authorId);
                  const replies = repliesByParent[comment.id] || [];
                  return (
                    <div key={comment.id} className="space-y-3">
                      <div className="flex gap-3">
                        <Avatar user={author} size="md" className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {author?.name || 'Member'}
                            </span>
                            <span className="text-slate-400" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-500 tabular-nums dark:text-slate-400">
                              {formatRelativeDate(comment.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {comment.body}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyingToId(replyingToId === comment.id ? null : comment.id)
                            }
                            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                          >
                            <CornerDownRight className="h-3 w-3" />
                            Reply
                          </button>
                        </div>
                      </div>

                      {replies.length > 0 && (
                        <div className="ml-11 space-y-3 border-l border-slate-200 pl-4 dark:border-slate-800">
                          {replies.map((reply) => {
                            const rAuthor = getUserById(reply.authorId);
                            return (
                              <div key={reply.id} className="flex gap-2.5">
                                <Avatar user={rAuthor} size="sm" className="mt-0.5" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="font-medium text-slate-900 dark:text-slate-100">
                                      {rAuthor?.name || 'Member'}
                                    </span>
                                    <span className="text-slate-400" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="text-slate-500 tabular-nums dark:text-slate-400">
                                      {formatRelativeDate(reply.createdAt)}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                                    {reply.body}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {replyingToId === comment.id && (
                        <form
                          onSubmit={(e) => handlePostReply(e, comment.id)}
                          className="ml-11 flex gap-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder={`Reply to ${author?.name?.split(' ')[0] || 'comment'}...`}
                            className={`${inputClass} py-1.5 text-xs`}
                          />
                          <button
                            type="submit"
                            disabled={!replyBody.trim()}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                          >
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer metadata */}
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="tabular-nums">Updated {formatRelativeDate(task.updatedAt)}</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <Paperclip className="h-3.5 w-3.5" />
            Upload file
          </button>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => deleteTask(task.id)}
        title={`Delete ${task.key}?`}
        description="This permanently removes the task, along with its comments and attachment records."
        confirmLabel="Delete Task"
      />
    </>
  );
};
