import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatRelativeDate } from '../../utils/format';
import { Avatar, ToastContainer } from '../ui/Primitives';
import { WorkspaceModal } from '../modals/WorkspaceModal';
import { TaskDetailDrawer } from '../tasks/TaskDetailDrawer';

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/my-tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/team', label: 'Team', icon: Users },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC = () => {
  const {
    db,
    currentUser,
    activeWorkspace,
    currentRole,
    workspaceProjects,
    workspaceTasks,
    workspaceMembers,
    workspaceNotifications,
    unreadCount,
    theme,
    setTheme,
    switchWorkspace,
    logout,
    setSelectedTaskId,
    markNotificationRead,
    markAllNotificationsRead,
    toasts,
    dismissToast,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [newWorkspaceOpen, setNewWorkspaceOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const wsRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wsRef.current && !wsRef.current.contains(target)) setWorkspaceMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotificationsOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Cmd/Ctrl+K shortcut for global search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
        setWorkspaceMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { projects: [], tasks: [], members: [] };
    return {
      projects: workspaceProjects
        .filter((p) => p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q))
        .slice(0, 4),
      tasks: workspaceTasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.key.toLowerCase().includes(q) ||
            t.labels.some((l) => l.toLowerCase().includes(q))
        )
        .slice(0, 5),
      members: workspaceMembers
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q) ||
            m.title.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, workspaceProjects, workspaceTasks, workspaceMembers]);

  const hasResults =
    searchResults.projects.length > 0 ||
    searchResults.tasks.length > 0 ||
    searchResults.members.length > 0;

  const isDarkActive =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const myOpenTasksCount = useMemo(
    () =>
      workspaceTasks.filter((t) => t.assigneeId === currentUser?.id && t.status !== 'Done').length,
    [workspaceTasks, currentUser?.id]
  );

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand mark */}
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <NavLink
          to="/overview"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-slate-900 dark:text-white"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" className="fill-indigo-600 dark:fill-indigo-500" />
            <path
              d="M6.5 8.25H17.5M6.5 12H13.5M6.5 15.75H10.5"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-base font-bold tracking-tight">TeamFlow</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800/90 dark:text-white dark:ring-slate-700/80'
                    : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0 opacity-80" />
                <span>{item.label}</span>
              </span>
              {item.to === '/my-tasks' && myOpenTasksCount > 0 && (
                <span className="text-xs font-normal text-slate-400 tabular-nums dark:text-slate-500">
                  {myOpenTasksCount}
                </span>
              )}
            </NavLink>
          );
        })}

        {/* Active projects quick links */}
        {workspaceProjects.length > 0 && (
          <div className="pt-6">
            <div className="flex items-center justify-between px-3 pb-1.5">
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                Projects
              </span>
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                All
              </button>
            </div>
            <div className="space-y-0.5">
              {workspaceProjects.slice(0, 5).map((project) => (
                <NavLink
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors ${
                      isActive
                        ? 'font-medium text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
                    }`
                  }
                >
                  <span className="truncate">{project.name}</span>
                  <span className="ml-2 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    {project.key}
                  </span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Quiet signed-in summary footer */}
      <div className="shrink-0 border-t border-slate-200/80 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <Avatar user={currentUser} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
              {currentUser?.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {currentRole}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200/80 bg-[#F3F5F8] lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800 dark:bg-[#0E121B]">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-slate-200 bg-[#F3F5F8] dark:border-slate-800 dark:bg-[#0E121B]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top navigation bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xs sm:px-6 dark:border-slate-800 dark:bg-[#111622]/95">
          {/* Left: Mobile menu + Workspace selector */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative" ref={wsRef}>
              <button
                type="button"
                onClick={() => setWorkspaceMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span className="max-w-[160px] truncate sm:max-w-[240px]">
                  {activeWorkspace.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>

              {workspaceMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  <p className="px-2.5 py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                    Workspaces
                  </p>
                  {db.workspaces.map((ws) => {
                    const selected = ws.id === activeWorkspace.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          switchWorkspace(ws.id);
                          setWorkspaceMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                            {ws.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            {ws.members.length} members
                          </p>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        )}
                      </button>
                    );
                  })}
                  <div className="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceMenuOpen(false);
                        setNewWorkspaceOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-indigo-600 hover:bg-slate-100 dark:text-indigo-400 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                      Create workspace
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center: Global search */}
          <div className="relative hidden max-w-md flex-1 md:block" ref={searchRef}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search tasks, projects, or teammates..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-12 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-slate-400 dark:text-slate-500">
              Ctrl K
            </span>

            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                {!hasResults ? (
                  <p className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching results for “{searchQuery}”.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {searchResults.projects.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-xs font-medium text-slate-400">Projects</p>
                        {searchResults.projects.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              navigate(`/projects/${p.id}`);
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                              {p.name}
                            </span>
                            <span className="text-xs text-slate-500">{p.status}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.tasks.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-xs font-medium text-slate-400">Tasks</p>
                        {searchResults.tasks.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setSelectedTaskId(t.id);
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <span className="truncate text-slate-800 dark:text-slate-200">
                              <span className="mr-2 font-mono text-xs text-slate-400">{t.key}</span>
                              {t.title}
                            </span>
                            <span className="shrink-0 text-xs text-slate-500">{t.status}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.members.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-xs font-medium text-slate-400">Team</p>
                        {searchResults.members.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              navigate('/team');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Avatar user={m} size="xs" />
                            <span className="truncate text-slate-800 dark:text-slate-200">
                              {m.name}
                            </span>
                            <span className="ml-auto text-xs text-slate-500">{m.role}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Notifications + Profile menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme(isDarkActive ? 'light' : 'dark')}
              aria-label={isDarkActive ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDarkActive ? 'Light mode' : 'Dark mode'}
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {isDarkActive ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-medium text-white tabular-nums dark:bg-indigo-500">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-1.5 w-80 max-w-[92vw] rounded-xl border border-slate-200 bg-white shadow-lg sm:w-96 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Notifications
                    </h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {workspaceNotifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        You are all caught up.
                      </p>
                    ) : (
                      workspaceNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.read) markNotificationRead(n.id);
                            setNotificationsOpen(false);
                            if (n.taskId) setSelectedTaskId(n.taskId);
                            else if (n.projectId) navigate(`/projects/${n.projectId}`);
                          }}
                          className={`flex w-full flex-col items-start px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            !n.read ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                          }`}
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <p
                              className={`text-sm ${
                                !n.read
                                  ? 'font-semibold text-slate-900 dark:text-white'
                                  : 'font-medium text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {n.title}
                            </p>
                            <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                              {formatRelativeDate(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {n.body}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg p-1 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Account menu"
              >
                <Avatar user={currentUser} size="md" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {currentUser?.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {currentUser?.email}
                    </p>
                  </div>
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <UserIcon className="h-4 w-4 text-slate-400" />
                      Profile &amp; Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        logout();
                        navigate('/login');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page viewport */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <WorkspaceModal open={newWorkspaceOpen} onClose={() => setNewWorkspaceOpen(false)} />
      <TaskDetailDrawer />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
