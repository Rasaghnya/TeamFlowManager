import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadActiveWorkspaceId,
  loadDatabase,
  loadNotificationPrefs,
  loadSession,
  loadTheme,
  mockRepository,
  resetDatabase,
  saveActiveWorkspaceId,
  saveNotificationPrefs,
  saveSession,
  saveTheme,
} from '../services/mockRepository';
import { isRealApiEnabled } from '../services/apiClient';
import {
  ActivityItem,
  AppDatabase,
  AuthSession,
  CalendarEvent,
  NotificationItem,
  NotificationPreferences,
  Priority,
  Project,
  ProjectStatus,
  Role,
  Task,
  TaskStatus,
  ThemeMode,
  ToastMessage,
  User,
  Workspace,
} from '../types/models';
import { generateId } from '../utils/format';
import { getPermissions, PermissionSet } from '../utils/permissions';

interface AppContextValue {
  isMockMode: boolean;
  db: AppDatabase;
  session: AuthSession | null;
  currentUser: User | null;
  activeWorkspace: Workspace;
  currentRole: Role;
  permissions: PermissionSet;
  workspaceMembers: Array<User & { role: Role; joinedAt: string }>;
  workspaceProjects: Project[];
  workspaceTasks: Task[];
  workspaceActivities: ActivityItem[];
  workspaceNotifications: NotificationItem[];
  workspaceEvents: CalendarEvent[];
  unreadCount: number;
  theme: ThemeMode;
  notificationPrefs: NotificationPreferences;
  toasts: ToastMessage[];
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  setTheme: (mode: ThemeMode) => void;
  updateNotificationPrefs: (prefs: NotificationPreferences) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  getUserById: (id: string | null | undefined) => User | undefined;
  getProjectById: (id: string | null | undefined) => Project | undefined;
  // Auth
  login: (email: string, password: string) => void;
  register: (input: { name: string; email: string; password: string; title?: string }) => void;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'title' | 'timezone' | 'bio'>>) => void;
  // Workspaces
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (input: { name: string; description: string }) => Workspace;
  updateWorkspace: (patch: Partial<Pick<Workspace, 'name' | 'description'>>) => void;
  deleteWorkspace: (workspaceId: string) => void;
  // Members
  inviteMember: (input: { name: string; email: string; role: Role; title?: string; projectId?: string }) => void;
  updateMemberRole: (userId: string, role: Role) => void;
  removeMember: (userId: string) => void;
  // Projects
  createProject: (input: {
    name: string;
    description: string;
    startDate: string;
    deadline: string;
    priority: Priority;
    status: ProjectStatus;
    ownerId: string;
    memberIds: string[];
  }) => Project;
  updateProject: (
    projectId: string,
    patch: Partial<
      Pick<
        Project,
        'name' | 'description' | 'startDate' | 'deadline' | 'priority' | 'status' | 'ownerId' | 'memberIds'
      >
    >
  ) => void;
  deleteProject: (projectId: string) => void;
  // Tasks
  createTask: (input: {
    projectId: string;
    title: string;
    description: string;
    assigneeId: string | null;
    priority: Priority;
    dueDate: string;
    status: TaskStatus;
    labels: string[];
  }) => Task;
  updateTask: (
    taskId: string,
    patch: Partial<
      Pick<
        Task,
        'title' | 'description' | 'assigneeId' | 'priority' | 'dueDate' | 'status' | 'projectId' | 'labels'
      >
    >
  ) => void;
  deleteTask: (taskId: string) => void;
  addComment: (taskId: string, body: string, parentId?: string) => void;
  addAttachment: (
    taskId: string,
    file: { name: string; size: number; mimeType: string; dataUrl?: string }
  ) => void;
  removeAttachment: (taskId: string, attachmentId: string) => void;
  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  // Calendar
  createCalendarEvent: (input: Omit<CalendarEvent, 'id' | 'workspaceId' | 'createdById'>) => void;
  deleteCalendarEvent: (eventId: string) => void;
  // Reset
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => loadActiveWorkspaceId());
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: ThemeMode) => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
    };
    apply(theme);
    saveTheme(theme);

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply('system');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const currentUser = useMemo(() => {
    if (!session) return null;
    return db.users.find((u) => u.id === session.userId) || null;
  }, [db.users, session]);

  const userWorkspaces = useMemo(() => {
    if (!currentUser) return db.workspaces;
    const matched = db.workspaces.filter((w) => w.members.some((m) => m.userId === currentUser.id));
    return matched.length > 0 ? matched : db.workspaces;
  }, [db.workspaces, currentUser]);

  const activeWorkspace = useMemo(() => {
    return (
      userWorkspaces.find((w) => w.id === activeWorkspaceId) ||
      userWorkspaces[0] ||
      db.workspaces[0]
    );
  }, [userWorkspaces, activeWorkspaceId, db.workspaces]);

  const currentRole: Role = useMemo(() => {
    if (!currentUser || !activeWorkspace) return 'Member';
    return activeWorkspace.members.find((m) => m.userId === currentUser.id)?.role || 'Member';
  }, [activeWorkspace, currentUser]);

  const permissions = useMemo(() => getPermissions(currentRole), [currentRole]);

  const userMap = useMemo(() => new Map(db.users.map((u) => [u.id, u])), [db.users]);
  const projectMap = useMemo(() => new Map(db.projects.map((p) => [p.id, p])), [db.projects]);

  const getUserById = useCallback(
    (id: string | null | undefined) => (id ? userMap.get(id) : undefined),
    [userMap]
  );

  const getProjectById = useCallback(
    (id: string | null | undefined) => (id ? projectMap.get(id) : undefined),
    [projectMap]
  );

  const workspaceMembers = useMemo(() => {
    return activeWorkspace.members
      .map((m) => {
        const user = userMap.get(m.userId);
        return user ? { ...user, role: m.role, joinedAt: m.joinedAt } : null;
      })
      .filter((m): m is User & { role: Role; joinedAt: string } => m !== null);
  }, [activeWorkspace, userMap]);

  const workspaceProjects = useMemo(
    () => db.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [db.projects, activeWorkspace.id]
  );

  const workspaceTasks = useMemo(
    () => db.tasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [db.tasks, activeWorkspace.id]
  );

  const workspaceActivities = useMemo(
    () => db.activities.filter((a) => a.workspaceId === activeWorkspace.id),
    [db.activities, activeWorkspace.id]
  );

  const workspaceNotifications = useMemo(
    () => db.notifications.filter((n) => n.workspaceId === activeWorkspace.id),
    [db.notifications, activeWorkspace.id]
  );

  const workspaceEvents = useMemo(
    () => db.calendarEvents.filter((e) => e.workspaceId === activeWorkspace.id),
    [db.calendarEvents, activeWorkspace.id]
  );

  const unreadCount = useMemo(
    () => workspaceNotifications.filter((n) => !n.read).length,
    [workspaceNotifications]
  );

  const actorId = currentUser?.id || 'u_ananya';

  const login = useCallback((email: string, password: string) => {
    const res = mockRepository.login(email, password);
    setDb(loadDatabase());
    setSession(res.session);
    notify('success', `Welcome back, ${res.user.name.split(' ')[0]}`);
  }, [notify]);

  const register = useCallback((input: { name: string; email: string; password: string; title?: string }) => {
    const res = mockRepository.register(input);
    setDb(res.db);
    setSession(res.session);
    notify('success', 'Account created', `Signed in as ${res.user.name}`);
  }, [notify]);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
    setSelectedTaskId(null);
    notify('info', 'Signed out');
  }, [notify]);

  const updateProfile = useCallback(
    (patch: Partial<Pick<User, 'name' | 'title' | 'timezone' | 'bio'>>) => {
      if (!currentUser) return;
      setDb((prev) => mockRepository.updateProfile(prev, currentUser.id, patch));
      notify('success', 'Profile updated');
    },
    [currentUser, notify]
  );

  const switchWorkspace = useCallback(
    (workspaceId: string) => {
      const ws = db.workspaces.find((w) => w.id === workspaceId);
      setActiveWorkspaceId(workspaceId);
      saveActiveWorkspaceId(workspaceId);
      setSelectedTaskId(null);
      if (ws) notify('info', `Switched to ${ws.name}`);
    },
    [db.workspaces, notify]
  );

  const createWorkspace = useCallback(
    (input: { name: string; description: string }) => {
      const res = mockRepository.createWorkspace(db, actorId, input);
      setDb(res.db);
      setActiveWorkspaceId(res.workspace.id);
      saveActiveWorkspaceId(res.workspace.id);
      notify('success', 'Workspace created', res.workspace.name);
      return res.workspace;
    },
    [db, actorId, notify]
  );

  const updateWorkspace = useCallback(
    (patch: Partial<Pick<Workspace, 'name' | 'description'>>) => {
      setDb((prev) => mockRepository.updateWorkspace(prev, activeWorkspace.id, patch));
      notify('success', 'Workspace updated');
    },
    [activeWorkspace.id, notify]
  );

  const deleteWorkspace = useCallback(
    (workspaceId: string) => {
      if (db.workspaces.length <= 1) {
        notify('error', 'Cannot delete the only workspace');
        return;
      }
      const next = mockRepository.deleteWorkspace(db, workspaceId);
      setDb(next);
      const fallback = next.workspaces[0]?.id;
      if (fallback) {
        setActiveWorkspaceId(fallback);
        saveActiveWorkspaceId(fallback);
      }
      notify('success', 'Workspace deleted');
    },
    [db, notify]
  );

  const inviteMember = useCallback(
    (input: { name: string; email: string; role: Role; title?: string; projectId?: string }) => {
      const res = mockRepository.inviteMember(db, activeWorkspace.id, actorId, input);
      setDb(res.db);
      notify('success', `${res.user.name} invited`, `Assigned role: ${input.role}`);
    },
    [db, activeWorkspace.id, actorId, notify]
  );

  const updateMemberRole = useCallback(
    (userId: string, role: Role) => {
      setDb((prev) => mockRepository.updateMemberRole(prev, activeWorkspace.id, actorId, userId, role));
      notify('success', 'Member role updated', `Changed to ${role}`);
    },
    [activeWorkspace.id, actorId, notify]
  );

  const removeMember = useCallback(
    (userId: string) => {
      const target = getUserById(userId);
      setDb((prev) => mockRepository.removeMember(prev, activeWorkspace.id, userId));
      notify('success', 'Member removed', target?.name);
    },
    [activeWorkspace.id, getUserById, notify]
  );

  const createProject = useCallback(
    (input: {
      name: string;
      description: string;
      startDate: string;
      deadline: string;
      priority: Priority;
      status: ProjectStatus;
      ownerId: string;
      memberIds: string[];
    }) => {
      const res = mockRepository.createProject(db, activeWorkspace.id, actorId, input);
      setDb(res.db);
      notify('success', 'Project created', res.project.name);
      return res.project;
    },
    [db, activeWorkspace.id, actorId, notify]
  );

  const updateProject = useCallback(
    (
      projectId: string,
      patch: Partial<
        Pick<
          Project,
          'name' | 'description' | 'startDate' | 'deadline' | 'priority' | 'status' | 'ownerId' | 'memberIds'
        >
      >
    ) => {
      setDb((prev) => mockRepository.updateProject(prev, actorId, projectId, patch));
      notify('success', 'Project updated');
    },
    [actorId, notify]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      const proj = getProjectById(projectId);
      setDb((prev) => mockRepository.deleteProject(prev, projectId));
      notify('success', 'Project deleted', proj?.name);
    },
    [getProjectById, notify]
  );

  const createTask = useCallback(
    (input: {
      projectId: string;
      title: string;
      description: string;
      assigneeId: string | null;
      priority: Priority;
      dueDate: string;
      status: TaskStatus;
      labels: string[];
    }) => {
      const res = mockRepository.createTask(db, activeWorkspace.id, actorId, input);
      setDb(res.db);
      notify('success', `Task ${res.task.key} created`, res.task.title);
      return res.task;
    },
    [db, activeWorkspace.id, actorId, notify]
  );

  const updateTask = useCallback(
    (
      taskId: string,
      patch: Partial<
        Pick<
          Task,
          'title' | 'description' | 'assigneeId' | 'priority' | 'dueDate' | 'status' | 'projectId' | 'labels'
        >
      >
    ) => {
      setDb((prev) => mockRepository.updateTask(prev, actorId, taskId, patch));
    },
    [actorId]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setDb((prev) => mockRepository.deleteTask(prev, taskId));
      setSelectedTaskId((curr) => (curr === taskId ? null : curr));
      notify('success', 'Task deleted');
    },
    [notify]
  );

  const addComment = useCallback(
    (taskId: string, body: string, parentId?: string) => {
      setDb((prev) => mockRepository.addComment(prev, actorId, taskId, body, parentId));
      notify('success', parentId ? 'Reply posted' : 'Comment posted');
    },
    [actorId, notify]
  );

  const addAttachment = useCallback(
    (taskId: string, file: { name: string; size: number; mimeType: string; dataUrl?: string }) => {
      setDb((prev) => mockRepository.addAttachment(prev, actorId, taskId, file));
      notify('success', 'File attached', file.name);
    },
    [actorId, notify]
  );

  const removeAttachment = useCallback(
    (taskId: string, attachmentId: string) => {
      setDb((prev) => mockRepository.removeAttachment(prev, taskId, attachmentId));
      notify('info', 'Attachment removed');
    },
    [notify]
  );

  const markNotificationRead = useCallback((id: string) => {
    setDb((prev) => mockRepository.markNotificationRead(prev, id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => mockRepository.markAllNotificationsRead(prev, activeWorkspace.id));
    notify('info', 'All notifications marked as read');
  }, [activeWorkspace.id, notify]);

  const createCalendarEvent = useCallback(
    (input: Omit<CalendarEvent, 'id' | 'workspaceId' | 'createdById'>) => {
      setDb((prev) => mockRepository.createCalendarEvent(prev, activeWorkspace.id, actorId, input).db);
      notify('success', 'Event scheduled', input.title);
    },
    [activeWorkspace.id, actorId, notify]
  );

  const deleteCalendarEvent = useCallback(
    (eventId: string) => {
      setDb((prev) => mockRepository.deleteCalendarEvent(prev, eventId));
      notify('info', 'Event removed');
    },
    [notify]
  );

  const updateNotificationPrefs = useCallback(
    (prefs: NotificationPreferences) => {
      setNotificationPrefs(prefs);
      saveNotificationPrefs(prefs);
      notify('success', 'Notification preferences saved');
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetDatabase();
    setDb(fresh);
    setActiveWorkspaceId('ws_northstar');
    saveActiveWorkspaceId('ws_northstar');
    setNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);
    saveNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);
    setSelectedTaskId(null);
    notify('success', 'Sample data restored');
  }, [notify]);

  const value: AppContextValue = {
    isMockMode: !isRealApiEnabled(),
    db,
    session,
    currentUser,
    activeWorkspace,
    currentRole,
    permissions,
    workspaceMembers,
    workspaceProjects,
    workspaceTasks,
    workspaceActivities,
    workspaceNotifications,
    workspaceEvents,
    unreadCount,
    theme,
    notificationPrefs,
    toasts,
    selectedTaskId,
    setSelectedTaskId,
    setTheme,
    updateNotificationPrefs,
    notify,
    dismissToast,
    getUserById,
    getProjectById,
    login,
    register,
    logout,
    updateProfile,
    switchWorkspace,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    inviteMember,
    updateMemberRole,
    removeMember,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    updateTask,
    deleteTask,
    addComment,
    addAttachment,
    removeAttachment,
    markNotificationRead,
    markAllNotificationsRead,
    createCalendarEvent,
    deleteCalendarEvent,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
