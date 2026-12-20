/**
 * Local persistence repository simulating the Django/PostgreSQL backend.
 * Stores serialized workspace data in localStorage for instant offline usage.
 */

import { SEED_DATABASE } from '../data/seedData';
import {
  ActivityItem,
  ActivityType,
  AppDatabase,
  Attachment,
  AuthSession,
  CalendarEvent,
  NotificationItem,
  NotificationPreferences,
  Priority,
  Project,
  ProjectStatus,
  Role,
  Task,
  TaskComment,
  TaskStatus,
  ThemeMode,
  User,
  Workspace,
} from '../types/models';
import { generateId, getTodayISO, makeProjectKey, slugify } from '../utils/format';

const DB_KEY = 'teamflow_db_v1';
const SESSION_KEY = 'teamflow_session_v1';
const WORKSPACE_KEY = 'teamflow_active_workspace_v1';
const THEME_KEY = 'teamflow_theme_v1';
const PREFS_KEY = 'teamflow_notification_prefs_v1';

const AVATAR_TONES = [
  'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
  'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  taskAssigned: true,
  deadlineAlerts: true,
  projectUpdates: true,
  commentsAndMentions: true,
  teamInvitations: true,
  weeklyDigest: false,
};

function cloneSeed(): AppDatabase {
  return JSON.parse(JSON.stringify(SEED_DATABASE)) as AppDatabase;
}

function nowISO(): string {
  return '2026-12-19T21:57:00-08:00';
}

export function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seeded = cloneSeed();
      saveDatabase(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    // Restore bundled avatar URLs from seed so hashed Vite paths stay valid across rebuilds
    const seedAvatars = new Map(SEED_DATABASE.users.map((u) => [u.id, u.avatarUrl]));
    parsed.users = parsed.users.map((u) => ({
      ...u,
      avatarUrl: u.avatarUrl || seedAvatars.get(u.id),
    }));
    return parsed;
  } catch {
    return cloneSeed();
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors (e.g. very large attached files)
  }
}

export function resetDatabase(): AppDatabase {
  const seeded = cloneSeed();
  saveDatabase(seeded);
  return seeded;
}

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === null) {
      // First-visit default active session for immediate workspace exploration
      const defaultSession: AuthSession = {
        userId: 'u_ananya',
        accessToken: 'local.jwt.access.ananya',
        refreshToken: 'local.jwt.refresh.ananya',
        expiresAt: '2027-01-19T00:00:00Z',
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(defaultSession));
      return defaultSession;
    }
    if (raw === 'null') return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return {
      userId: 'u_ananya',
      accessToken: 'local.jwt.access.ananya',
      refreshToken: 'local.jwt.refresh.ananya',
      expiresAt: '2027-01-19T00:00:00Z',
    };
  }
}

export function saveSession(session: AuthSession | null): void {
  try {
    localStorage.setItem(SESSION_KEY, session ? JSON.stringify(session) : 'null');
  } catch {
    // Ignore
  }
}

export function loadActiveWorkspaceId(): string {
  try {
    return localStorage.getItem(WORKSPACE_KEY) || 'ws_northstar';
  } catch {
    return 'ws_northstar';
  }
}

export function saveActiveWorkspaceId(id: string): void {
  try {
    localStorage.setItem(WORKSPACE_KEY, id);
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Ignore
  }
}

export function loadNotificationPrefs(): NotificationPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw
      ? { ...DEFAULT_NOTIFICATION_PREFS, ...(JSON.parse(raw) as Partial<NotificationPreferences>) }
      : DEFAULT_NOTIFICATION_PREFS;
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPrefs(prefs: NotificationPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

function appendActivity(
  db: AppDatabase,
  params: {
    workspaceId: string;
    type: ActivityType;
    actorId: string;
    summary: string;
    detail?: string;
    projectId?: string;
    taskId?: string;
  }
): ActivityItem {
  const item: ActivityItem = {
    id: generateId('act'),
    createdAt: new Date().toISOString().startsWith('2026') ? new Date().toISOString() : nowISO(),
    ...params,
  };
  db.activities = [item, ...db.activities].slice(0, 120);
  return item;
}

function appendNotification(
  db: AppDatabase,
  params: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
): void {
  const item: NotificationItem = {
    id: generateId('n'),
    read: false,
    createdAt: new Date().toISOString().startsWith('2026') ? new Date().toISOString() : nowISO(),
    ...params,
  };
  db.notifications = [item, ...db.notifications].slice(0, 80);
}

export const mockRepository = {
  login(email: string, password: string): { session: AuthSession; user: User } {
    if (!email.trim() || password.trim().length < 4) {
      throw new Error('Enter a valid email address and password (at least 4 characters).');
    }
    const db = loadDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      throw new Error('No account matches that email. Use one of the demo accounts or register.');
    }
    const session: AuthSession = {
      userId: user.id,
      accessToken: `local.jwt.access.${user.id}.${Date.now()}`,
      refreshToken: `local.jwt.refresh.${user.id}`,
      expiresAt: '2027-01-19T00:00:00Z',
    };
    saveSession(session);
    return { session, user };
  },

  register(input: { name: string; email: string; password: string; title?: string }): {
    db: AppDatabase;
    session: AuthSession;
    user: User;
  } {
    const db = loadDatabase();
    const exists = db.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const user: User = {
      id: generateId('u'),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      title: input.title?.trim() || 'Team Member',
      avatarTone: AVATAR_TONES[db.users.length % AVATAR_TONES.length],
      timezone: 'America/Los_Angeles',
      bio: '',
      lastActiveAt: nowISO(),
    };
    db.users.push(user);
    if (db.workspaces[0]) {
      db.workspaces[0].members.push({
        userId: user.id,
        role: 'Member',
        joinedAt: getTodayISO(),
      });
    }
    saveDatabase(db);
    const session: AuthSession = {
      userId: user.id,
      accessToken: `local.jwt.access.${user.id}`,
      refreshToken: `local.jwt.refresh.${user.id}`,
      expiresAt: '2027-01-19T00:00:00Z',
    };
    saveSession(session);
    return { db, session, user };
  },

  updateProfile(db: AppDatabase, userId: string, patch: Partial<Pick<User, 'name' | 'title' | 'timezone' | 'bio'>>): AppDatabase {
    const next = { ...db, users: db.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)) };
    saveDatabase(next);
    return next;
  },

  createWorkspace(db: AppDatabase, actorId: string, input: { name: string; description: string }): { db: AppDatabase; workspace: Workspace } {
    const workspace: Workspace = {
      id: generateId('ws'),
      name: input.name.trim(),
      slug: slugify(input.name),
      description: input.description.trim(),
      createdAt: nowISO(),
      members: [{ userId: actorId, role: 'Owner', joinedAt: getTodayISO() }],
    };
    const next: AppDatabase = { ...db, workspaces: [...db.workspaces, workspace] };
    saveDatabase(next);
    return { db: next, workspace };
  },

  updateWorkspace(db: AppDatabase, workspaceId: string, patch: Partial<Pick<Workspace, 'name' | 'description'>>): AppDatabase {
    const next: AppDatabase = {
      ...db,
      workspaces: db.workspaces.map((w) =>
        w.id === workspaceId
          ? {
              ...w,
              ...patch,
              slug: patch.name ? slugify(patch.name) : w.slug,
            }
          : w
      ),
    };
    saveDatabase(next);
    return next;
  },

  deleteWorkspace(db: AppDatabase, workspaceId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      workspaces: db.workspaces.filter((w) => w.id !== workspaceId),
      projects: db.projects.filter((p) => p.workspaceId !== workspaceId),
      tasks: db.tasks.filter((t) => t.workspaceId !== workspaceId),
      activities: db.activities.filter((a) => a.workspaceId !== workspaceId),
      notifications: db.notifications.filter((n) => n.workspaceId !== workspaceId),
      calendarEvents: db.calendarEvents.filter((e) => e.workspaceId !== workspaceId),
    };
    saveDatabase(next);
    return next;
  },

  inviteMember(
    db: AppDatabase,
    workspaceId: string,
    actorId: string,
    input: { name: string; email: string; role: Role; title?: string; projectId?: string }
  ): { db: AppDatabase; user: User } {
    const copy: AppDatabase = {
      ...db,
      users: [...db.users],
      workspaces: db.workspaces.map((w) => ({ ...w, members: [...w.members] })),
      projects: db.projects.map((p) => ({ ...p, memberIds: [...p.memberIds] })),
      activities: [...db.activities],
      notifications: [...db.notifications],
    };
    const email = input.email.trim().toLowerCase();
    let user = copy.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      user = {
        id: generateId('u'),
        name: input.name.trim(),
        email,
        title: input.title?.trim() || 'Contributor',
        avatarTone: AVATAR_TONES[copy.users.length % AVATAR_TONES.length],
        timezone: 'America/Los_Angeles',
        bio: '',
        lastActiveAt: nowISO(),
      };
      copy.users.push(user);
    }
    const ws = copy.workspaces.find((w) => w.id === workspaceId);
    if (!ws) throw new Error('Workspace not found');
    if (ws.members.some((m) => m.userId === user!.id)) {
      throw new Error('This person is already a member of the workspace.');
    }
    ws.members.push({ userId: user.id, role: input.role, joinedAt: getTodayISO() });
    if (input.projectId) {
      const proj = copy.projects.find((p) => p.id === input.projectId);
      if (proj && !proj.memberIds.includes(user.id)) {
        proj.memberIds.push(user.id);
      }
    }
    appendActivity(copy, {
      workspaceId,
      type: 'member_invited',
      actorId,
      summary: `invited ${user.name} to ${ws.name} as ${input.role}`,
    });
    appendNotification(copy, {
      workspaceId,
      userId: actorId,
      category: 'invitation',
      title: `Invitation sent to ${user.name}`,
      body: `Added to ${ws.name} as ${input.role}.`,
    });
    saveDatabase(copy);
    return { db: copy, user };
  },

  updateMemberRole(db: AppDatabase, workspaceId: string, actorId: string, userId: string, role: Role): AppDatabase {
    const copy: AppDatabase = {
      ...db,
      workspaces: db.workspaces.map((w) =>
        w.id === workspaceId
          ? { ...w, members: w.members.map((m) => (m.userId === userId ? { ...m, role } : m)) }
          : w
      ),
      activities: [...db.activities],
    };
    const target = db.users.find((u) => u.id === userId);
    if (target) {
      appendActivity(copy, {
        workspaceId,
        type: 'member_role_changed',
        actorId,
        summary: `changed ${target.name}'s role to ${role}`,
      });
    }
    saveDatabase(copy);
    return copy;
  },

  removeMember(db: AppDatabase, workspaceId: string, userId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      workspaces: db.workspaces.map((w) =>
        w.id === workspaceId
          ? { ...w, members: w.members.filter((m) => m.userId !== userId) }
          : w
      ),
      projects: db.projects.map((p) =>
        p.workspaceId === workspaceId
          ? { ...p, memberIds: p.memberIds.filter((id) => id !== userId) }
          : p
      ),
    };
    saveDatabase(next);
    return next;
  },

  createProject(
    db: AppDatabase,
    workspaceId: string,
    actorId: string,
    input: {
      name: string;
      description: string;
      startDate: string;
      deadline: string;
      priority: Priority;
      status: ProjectStatus;
      ownerId: string;
      memberIds: string[];
    }
  ): { db: AppDatabase; project: Project } {
    const memberSet = Array.from(new Set([input.ownerId, ...input.memberIds]));
    const project: Project = {
      id: generateId('p'),
      workspaceId,
      key: makeProjectKey(input.name),
      name: input.name.trim(),
      description: input.description.trim(),
      startDate: input.startDate,
      deadline: input.deadline,
      priority: input.priority,
      status: input.status,
      ownerId: input.ownerId,
      memberIds: memberSet,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    const copy: AppDatabase = {
      ...db,
      projects: [project, ...db.projects],
      activities: [...db.activities],
    };
    appendActivity(copy, {
      workspaceId,
      type: 'project_created',
      actorId,
      projectId: project.id,
      summary: `created project ${project.name}`,
    });
    saveDatabase(copy);
    return { db: copy, project };
  },

  updateProject(
    db: AppDatabase,
    actorId: string,
    projectId: string,
    patch: Partial<
      Pick<
        Project,
        'name' | 'description' | 'startDate' | 'deadline' | 'priority' | 'status' | 'ownerId' | 'memberIds'
      >
    >
  ): AppDatabase {
    const existing = db.projects.find((p) => p.id === projectId);
    if (!existing) return db;
    const copy: AppDatabase = {
      ...db,
      projects: db.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: nowISO() } : p
      ),
      activities: [...db.activities],
    };
    if (patch.deadline && patch.deadline !== existing.deadline) {
      appendActivity(copy, {
        workspaceId: existing.workspaceId,
        type: 'deadline_changed',
        actorId,
        projectId,
        summary: `updated ${existing.name} deadline to ${patch.deadline}`,
      });
    } else if (patch.status && patch.status !== existing.status) {
      appendActivity(copy, {
        workspaceId: existing.workspaceId,
        type: 'project_updated',
        actorId,
        projectId,
        summary: `changed ${existing.name} status to ${patch.status}`,
      });
    }
    saveDatabase(copy);
    return copy;
  },

  deleteProject(db: AppDatabase, projectId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      projects: db.projects.filter((p) => p.id !== projectId),
      tasks: db.tasks.filter((t) => t.projectId !== projectId),
      calendarEvents: db.calendarEvents.filter((e) => e.projectId !== projectId),
    };
    saveDatabase(next);
    return next;
  },

  createTask(
    db: AppDatabase,
    workspaceId: string,
    actorId: string,
    input: {
      projectId: string;
      title: string;
      description: string;
      assigneeId: string | null;
      priority: Priority;
      dueDate: string;
      status: TaskStatus;
      labels: string[];
    }
  ): { db: AppDatabase; task: Task } {
    const task: Task = {
      id: generateId('t'),
      workspaceId,
      projectId: input.projectId,
      key: `TF-${db.nextTaskNumber}`,
      title: input.title.trim(),
      description: input.description.trim(),
      assigneeId: input.assigneeId,
      reporterId: actorId,
      priority: input.priority,
      dueDate: input.dueDate,
      status: input.status,
      labels: input.labels,
      comments: [],
      attachments: [],
      createdAt: nowISO(),
      updatedAt: nowISO(),
      completedAt: input.status === 'Done' ? nowISO() : undefined,
    };
    const copy: AppDatabase = {
      ...db,
      nextTaskNumber: db.nextTaskNumber + 1,
      tasks: [task, ...db.tasks],
      activities: [...db.activities],
      notifications: [...db.notifications],
    };
    appendActivity(copy, {
      workspaceId,
      type: 'task_created',
      actorId,
      projectId: task.projectId,
      taskId: task.id,
      summary: `created ${task.key} ${task.title}`,
    });
    if (task.assigneeId) {
      const assignee = db.users.find((u) => u.id === task.assigneeId);
      if (assignee) {
        appendNotification(copy, {
          workspaceId,
          userId: actorId,
          category: 'assignment',
          title: `Assigned ${task.key} to ${assignee.name}`,
          body: task.title,
          projectId: task.projectId,
          taskId: task.id,
        });
      }
    }
    saveDatabase(copy);
    return { db: copy, task };
  },

  updateTask(
    db: AppDatabase,
    actorId: string,
    taskId: string,
    patch: Partial<
      Pick<
        Task,
        'title' | 'description' | 'assigneeId' | 'priority' | 'dueDate' | 'status' | 'projectId' | 'labels'
      >
    >
  ): AppDatabase {
    const existing = db.tasks.find((t) => t.id === taskId);
    if (!existing) return db;
    const nextStatus = patch.status ?? existing.status;
    const copy: AppDatabase = {
      ...db,
      tasks: db.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              ...patch,
              updatedAt: nowISO(),
              completedAt:
                nextStatus === 'Done'
                  ? t.completedAt || nowISO()
                  : undefined,
            }
          : t
      ),
      activities: [...db.activities],
    };
    if (patch.status && patch.status !== existing.status) {
      appendActivity(copy, {
        workspaceId: existing.workspaceId,
        type: patch.status === 'Done' ? 'task_completed' : 'task_status_changed',
        actorId,
        projectId: existing.projectId,
        taskId,
        summary:
          patch.status === 'Done'
            ? `completed ${existing.key} ${existing.title}`
            : `moved ${existing.key} ${existing.title} to ${patch.status}`,
      });
    } else if (patch.assigneeId !== undefined && patch.assigneeId !== existing.assigneeId) {
      const assignee = db.users.find((u) => u.id === patch.assigneeId);
      appendActivity(copy, {
        workspaceId: existing.workspaceId,
        type: 'task_assigned',
        actorId,
        projectId: existing.projectId,
        taskId,
        summary: assignee
          ? `assigned ${existing.key} ${existing.title} to ${assignee.name}`
          : `unassigned ${existing.key} ${existing.title}`,
      });
    } else if (patch.dueDate && patch.dueDate !== existing.dueDate) {
      appendActivity(copy, {
        workspaceId: existing.workspaceId,
        type: 'deadline_changed',
        actorId,
        projectId: existing.projectId,
        taskId,
        summary: `changed due date on ${existing.key} to ${patch.dueDate}`,
      });
    }
    saveDatabase(copy);
    return copy;
  },

  deleteTask(db: AppDatabase, taskId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      tasks: db.tasks.filter((t) => t.id !== taskId),
    };
    saveDatabase(next);
    return next;
  },

  addComment(
    db: AppDatabase,
    actorId: string,
    taskId: string,
    body: string,
    parentId?: string
  ): AppDatabase {
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) return db;
    const comment: TaskComment = {
      id: generateId('c'),
      taskId,
      authorId: actorId,
      body: body.trim(),
      parentId,
      createdAt: nowISO(),
    };
    const copy: AppDatabase = {
      ...db,
      tasks: db.tasks.map((t) =>
        t.id === taskId ? { ...t, comments: [...t.comments, comment], updatedAt: nowISO() } : t
      ),
      activities: [...db.activities],
    };
    appendActivity(copy, {
      workspaceId: task.workspaceId,
      type: 'comment_added',
      actorId,
      projectId: task.projectId,
      taskId,
      summary: parentId
        ? `replied on ${task.key} ${task.title}`
        : `commented on ${task.key} ${task.title}`,
      detail: body.trim().slice(0, 120),
    });
    saveDatabase(copy);
    return copy;
  },

  addAttachment(
    db: AppDatabase,
    actorId: string,
    taskId: string,
    file: { name: string; size: number; mimeType: string; dataUrl?: string }
  ): AppDatabase {
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) return db;
    const attachment: Attachment = {
      id: generateId('a'),
      name: file.name,
      size: file.size,
      mimeType: file.mimeType || 'application/octet-stream',
      uploadedById: actorId,
      uploadedAt: nowISO(),
      dataUrl: file.dataUrl,
    };
    const copy: AppDatabase = {
      ...db,
      tasks: db.tasks.map((t) =>
        t.id === taskId
          ? { ...t, attachments: [attachment, ...t.attachments], updatedAt: nowISO() }
          : t
      ),
      activities: [...db.activities],
    };
    appendActivity(copy, {
      workspaceId: task.workspaceId,
      type: 'file_uploaded',
      actorId,
      projectId: task.projectId,
      taskId,
      summary: `attached ${file.name} to ${task.key}`,
    });
    saveDatabase(copy);
    return copy;
  },

  removeAttachment(db: AppDatabase, taskId: string, attachmentId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      tasks: db.tasks.map((t) =>
        t.id === taskId
          ? { ...t, attachments: t.attachments.filter((a) => a.id !== attachmentId) }
          : t
      ),
    };
    saveDatabase(next);
    return next;
  },

  markNotificationRead(db: AppDatabase, notificationId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      notifications: db.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    };
    saveDatabase(next);
    return next;
  },

  markAllNotificationsRead(db: AppDatabase, workspaceId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      notifications: db.notifications.map((n) =>
        n.workspaceId === workspaceId ? { ...n, read: true } : n
      ),
    };
    saveDatabase(next);
    return next;
  },

  createCalendarEvent(
    db: AppDatabase,
    workspaceId: string,
    actorId: string,
    input: Omit<CalendarEvent, 'id' | 'workspaceId' | 'createdById'>
  ): { db: AppDatabase; event: CalendarEvent } {
    const event: CalendarEvent = {
      id: generateId('ev'),
      workspaceId,
      createdById: actorId,
      ...input,
    };
    const next: AppDatabase = {
      ...db,
      calendarEvents: [...db.calendarEvents, event],
    };
    saveDatabase(next);
    return { db: next, event };
  },

  deleteCalendarEvent(db: AppDatabase, eventId: string): AppDatabase {
    const next: AppDatabase = {
      ...db,
      calendarEvents: db.calendarEvents.filter((e) => e.id !== eventId),
    };
    saveDatabase(next);
    return next;
  },
};
