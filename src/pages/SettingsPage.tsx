import React, { useEffect, useState } from 'react';
import { Check, Minus, Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NotificationPreferences, ThemeMode } from '../types/models';
import { ROLE_MATRIX } from '../utils/permissions';
import {
  Avatar,
  ConfirmDialog,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
  selectClass,
} from '../components/ui/Primitives';

type SettingsTab = 'profile' | 'workspace' | 'notifications' | 'appearance' | 'permissions';

export const SettingsPage: React.FC = () => {
  const {
    db,
    currentUser,
    activeWorkspace,
    currentRole,
    permissions,
    theme,
    setTheme,
    notificationPrefs,
    updateNotificationPrefs,
    updateProfile,
    updateWorkspace,
    deleteWorkspace,
    resetDemoData,
  } = useApp();

  const [tab, setTab] = useState<SettingsTab>('profile');

  // Profile form
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [timezone, setTimezone] = useState('America/Los_Angeles');
  const [bio, setBio] = useState('');

  // Workspace form
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [confirmDeleteWs, setConfirmDeleteWs] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Notification prefs
  const [prefs, setPrefs] = useState<NotificationPreferences>(notificationPrefs);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setTitle(currentUser.title);
      setTimezone(currentUser.timezone);
      setBio(currentUser.bio);
    }
  }, [currentUser]);

  useEffect(() => {
    setWsName(activeWorkspace.name);
    setWsDesc(activeWorkspace.description);
  }, [activeWorkspace]);

  useEffect(() => {
    setPrefs(notificationPrefs);
  }, [notificationPrefs]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({ name: name.trim(), title: title.trim(), timezone, bio: bio.trim() });
  };

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim() || !permissions.canEditWorkspace) return;
    updateWorkspace({ name: wsName.trim(), description: wsDesc.trim() });
  };

  const togglePref = (key: keyof NotificationPreferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    updateNotificationPrefs(next);
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'profile', label: 'Profile' },
    { id: 'workspace', label: 'Workspace' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'permissions', label: 'Team & Permissions' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your account profile, workspace configuration, notifications, and display theme.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Side tabs */}
        <nav className="flex gap-1 overflow-x-auto lg:col-span-3 lg:flex-col" aria-label="Settings sections">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-white text-slate-900 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
                  : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Active panel */}
        <div className="lg:col-span-9">
          {tab === 'profile' && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111622]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Profile</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Your name and title are visible to collaborators across all workspaces.
              </p>

              <div className="mt-6 flex items-center gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
                <Avatar user={currentUser} size="xl" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {currentUser?.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentUser?.email} · {currentRole} in {activeWorkspace.name}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-6 max-w-xl space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Role / Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Timezone
                    </label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className={`${selectClass} w-full`}
                    >
                      <option value="America/Los_Angeles">Pacific Time (PT)</option>
                      <option value="America/Denver">Mountain Time (MT)</option>
                      <option value="America/Chicago">Central Time (CT)</option>
                      <option value="America/New_York">Eastern Time (ET)</option>
                      <option value="Europe/London">London (GMT/BST)</option>
                      <option value="Europe/Berlin">Central European (CET)</option>
                      <option value="Asia/Kolkata">India Standard Time (IST)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="pt-2">
                  <button type="submit" className={primaryBtnClass}>
                    Save Profile
                  </button>
                </div>
              </form>
            </section>
          )}

          {tab === 'workspace' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111622]">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Workspace details
                </h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {permissions.canEditWorkspace
                    ? 'Update the name and description for this workspace.'
                    : 'Only workspace owners can modify these settings.'}
                </p>

                <form onSubmit={handleSaveWorkspace} className="mt-6 max-w-xl space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Workspace name
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!permissions.canEditWorkspace}
                      value={wsName}
                      onChange={(e) => setWsName(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      URL slug
                    </label>
                    <input
                      type="text"
                      disabled
                      value={activeWorkspace.slug}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      disabled={!permissions.canEditWorkspace}
                      value={wsDesc}
                      onChange={(e) => setWsDesc(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  {permissions.canEditWorkspace && (
                    <div className="pt-2">
                      <button type="submit" className={primaryBtnClass}>
                        Save Workspace
                      </button>
                    </div>
                  )}
                </form>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111622]">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Data &amp; workspace actions
                </h3>
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Restore sample dataset
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Reset local browser storage back to the original workspaces, projects, and tasks.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className={secondaryBtnClass}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Data
                    </button>
                  </div>

                  {permissions.canDeleteWorkspace && (
                    <div className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-medium text-red-700 dark:text-red-400">
                          Delete workspace
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Permanently remove {activeWorkspace.name} and all of its records.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={db.workspaces.length <= 1}
                        onClick={() => setConfirmDeleteWs(true)}
                        className={dangerBtnClass}
                      >
                        Delete Workspace
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {tab === 'notifications' && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111622]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Notification preferences
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Choose which workspace events trigger alerts in your inbox.
              </p>

              <ul className="mt-6 divide-y divide-slate-100 dark:divide-slate-800">
                {(
                  [
                    {
                      key: 'taskAssigned',
                      label: 'Task assignments',
                      desc: 'When a teammate assigns a task to you.',
                    },
                    {
                      key: 'deadlineAlerts',
                      label: 'Upcoming deadlines',
                      desc: 'Reminders for tasks due within 24 hours or overdue.',
                    },
                    {
                      key: 'projectUpdates',
                      label: 'Project status updates',
                      desc: 'When a project changes status or deadline.',
                    },
                    {
                      key: 'commentsAndMentions',
                      label: 'Comments and replies',
                      desc: 'When someone comments on a task you own or follow.',
                    },
                    {
                      key: 'teamInvitations',
                      label: 'Team invitations',
                      desc: 'When new collaborators join or change roles.',
                    },
                    {
                      key: 'weeklyDigest',
                      label: 'Weekly summary digest',
                      desc: 'A Monday morning overview of completed work and blockers.',
                    },
                  ] as const
                ).map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[item.key]}
                      aria-label={item.label}
                      onClick={() => togglePref(item.key)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        prefs[item.key]
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          prefs[item.key] ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tab === 'appearance' && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111622]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Select how TeamFlow looks on this device. Light mode is the default.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(
                  [
                    { id: 'light', label: 'Light', desc: 'Clean bright workspace', icon: Sun },
                    { id: 'dark', label: 'Dark', desc: 'Low-glare dark slate', icon: Moon },
                    { id: 'system', label: 'System', desc: 'Match OS setting', icon: Monitor },
                  ] as Array<{ id: ThemeMode; label: string; desc: string; icon: typeof Sun }>
                ).map((option) => {
                  const Icon = option.icon;
                  const active = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setTheme(option.id)}
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/40 dark:border-indigo-400 dark:bg-indigo-950/20'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          active
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {option.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'permissions' && (
            <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
              <div className="border-b border-slate-100 p-6 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Role-based permissions
                </h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  Your current role in {activeWorkspace.name} is{' '}
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {currentRole}
                  </span>
                  . Sign out and pick another demo account on the login page to preview other roles.
                </p>
              </div>
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-6 py-3 font-medium">Capability</th>
                    <th className="w-28 px-4 py-3 text-center font-medium">Owner</th>
                    <th className="w-28 px-4 py-3 text-center font-medium">Manager</th>
                    <th className="w-28 px-4 py-3 text-center font-medium">Member</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {ROLE_MATRIX.map((row) => (
                    <tr key={row.capability}>
                      <td className="px-6 py-3 text-slate-800 dark:text-slate-200">
                        {row.capability}
                      </td>
                      {([row.owner, row.manager, row.member] as boolean[]).map((allowed, idx) => (
                        <td key={idx} className="px-4 py-3 text-center">
                          {allowed ? (
                            <Check
                              className="mx-auto h-4 w-4 text-emerald-600 dark:text-emerald-400"
                              aria-label="Allowed"
                            />
                          ) : (
                            <Minus
                              className="mx-auto h-4 w-4 text-slate-300 dark:text-slate-700"
                              aria-label="Not allowed"
                            />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Restore sample data?"
        description="Any local edits, created tasks, or custom workspaces stored in this browser will be replaced with the default sample dataset."
        confirmLabel="Restore Data"
      />

      <ConfirmDialog
        open={confirmDeleteWs}
        onClose={() => setConfirmDeleteWs(false)}
        onConfirm={() => deleteWorkspace(activeWorkspace.id)}
        title={`Delete ${activeWorkspace.name}?`}
        description="This permanently removes the workspace along with every project, task, and calendar event inside it."
        confirmLabel="Delete Workspace"
      />
    </div>
  );
};
