import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  PRIORITIES,
  Priority,
  Project,
  PROJECT_STATUSES,
  ProjectStatus,
} from '../../types/models';
import { Avatar, inputClass, Modal, primaryBtnClass, secondaryBtnClass, selectClass } from '../ui/Primitives';

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  project?: Project | null;
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({ open, onClose, project }) => {
  const { workspaceMembers, currentUser, createProject, updateProject } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('2026-12-19');
  const [deadline, setDeadline] = useState('2027-02-15');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [status, setStatus] = useState<ProjectStatus>('Planning');
  const [ownerId, setOwnerId] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (project) {
      setName(project.name);
      setDescription(project.description);
      setStartDate(project.startDate);
      setDeadline(project.deadline);
      setPriority(project.priority);
      setStatus(project.status);
      setOwnerId(project.ownerId);
      setMemberIds(project.memberIds);
    } else {
      const defaultOwner = currentUser?.id || workspaceMembers[0]?.id || '';
      setName('');
      setDescription('');
      setStartDate('2026-12-19');
      setDeadline('2027-02-15');
      setPriority('Medium');
      setStatus('Active');
      setOwnerId(defaultOwner);
      setMemberIds(defaultOwner ? [defaultOwner] : []);
    }
    setError('');
  }, [open, project, currentUser, workspaceMembers]);

  const toggleMember = (id: string) => {
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    if (deadline < startDate) {
      setError('Deadline cannot be earlier than the start date.');
      return;
    }
    if (project) {
      updateProject(project.id, {
        name,
        description,
        startDate,
        deadline,
        priority,
        status,
        ownerId,
        memberIds: Array.from(new Set([ownerId, ...memberIds])),
      });
    } else {
      createProject({
        name,
        description,
        startDate,
        deadline,
        priority,
        status,
        ownerId,
        memberIds: Array.from(new Set([ownerId, ...memberIds])),
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Edit Project' : 'New Project'}
      subtitle={
        project
          ? 'Update scope, schedule, or team assignments.'
          : 'Define goals, timeline, and collaborators for this initiative.'
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Project name
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Campus Library Seat Finder"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize the project objective and key deliverables..."
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Start date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className={`${selectClass} w-full`}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className={`${selectClass} w-full`}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Project owner
          </label>
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className={`${selectClass} w-full`}
          >
            {workspaceMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Assigned team members ({memberIds.length})
          </label>
          <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
            {workspaceMembers.map((m) => {
              const checked = memberIds.includes(m.id) || m.id === ownerId;
              return (
                <label
                  key={m.id}
                  className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={m.id === ownerId}
                      onChange={() => toggleMember(m.id)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <Avatar user={m} size="xs" />
                    <span className="truncate text-slate-800 dark:text-slate-200">{m.name}</span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {m.id === ownerId ? 'Owner' : m.title}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>
            Cancel
          </button>
          <button type="submit" className={primaryBtnClass}>
            {project ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
