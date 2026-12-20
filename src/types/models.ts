export type Role = 'Owner' | 'Manager' | 'Member';

export type ProjectStatus = 'Planning' | 'Active' | 'On Hold' | 'Completed';

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskStatus = 'Backlog' | 'To Do' | 'In Progress' | 'In Review' | 'Done';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface NotificationPreferences {
  taskAssigned: boolean;
  deadlineAlerts: boolean;
  projectUpdates: boolean;
  commentsAndMentions: boolean;
  teamInvitations: boolean;
  weeklyDigest: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  title: string;
  avatarUrl?: string;
  avatarTone: string;
  timezone: string;
  bio: string;
  lastActiveAt: string;
}

export interface WorkspaceMember {
  userId: string;
  role: Role;
  joinedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
  members: WorkspaceMember[];
}

export interface Project {
  id: string;
  workspaceId: string;
  key: string;
  name: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  priority: Priority;
  status: ProjectStatus;
  ownerId: string;
  memberIds: string[];
  manualProgress?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  uploadedById: string;
  uploadedAt: string;
  dataUrl?: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: string;
  parentId?: string;
}

export interface Task {
  id: string;
  workspaceId: string;
  projectId: string;
  key: string;
  title: string;
  description: string;
  assigneeId: string | null;
  reporterId: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  labels: string[];
  comments: TaskComment[];
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export type ActivityType =
  | 'project_created'
  | 'project_updated'
  | 'task_created'
  | 'task_assigned'
  | 'task_completed'
  | 'task_status_changed'
  | 'deadline_changed'
  | 'member_invited'
  | 'member_role_changed'
  | 'comment_added'
  | 'file_uploaded';

export interface ActivityItem {
  id: string;
  workspaceId: string;
  type: ActivityType;
  actorId: string;
  summary: string;
  detail?: string;
  projectId?: string;
  taskId?: string;
  createdAt: string;
}

export type NotificationCategory =
  | 'assignment'
  | 'deadline'
  | 'project'
  | 'comment'
  | 'invitation';

export interface NotificationItem {
  id: string;
  workspaceId: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  read: boolean;
  projectId?: string;
  taskId?: string;
  createdAt: string;
}

export type CalendarEventType = 'meeting' | 'milestone';

export interface CalendarEvent {
  id: string;
  workspaceId: string;
  projectId?: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  type: CalendarEventType;
  attendeeIds: string[];
  createdById: string;
}

export interface AuthSession {
  userId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface AppDatabase {
  users: User[];
  workspaces: Workspace[];
  projects: Project[];
  tasks: Task[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  calendarEvents: CalendarEvent[];
  nextTaskNumber: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export const TASK_STATUSES: TaskStatus[] = [
  'Backlog',
  'To Do',
  'In Progress',
  'In Review',
  'Done',
];

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Planning',
  'Active',
  'On Hold',
  'Completed',
];

export const PRIORITIES: Priority[] = ['Urgent', 'High', 'Medium', 'Low'];

export const ROLES: Role[] = ['Owner', 'Manager', 'Member'];

export const REFERENCE_TODAY = '2026-12-19';
