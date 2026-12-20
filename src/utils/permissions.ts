import { Role } from '../types/models';

export interface PermissionSet {
  canEditWorkspace: boolean;
  canDeleteWorkspace: boolean;
  canInviteMembers: boolean;
  canManageRoles: boolean;
  canRemoveMembers: boolean;
  canCreateProject: boolean;
  canEditProject: boolean;
  canDeleteProject: boolean;
  canCreateTask: boolean;
  canEditTask: boolean;
  canDeleteTask: boolean;
  canManageEvents: boolean;
}

export function getPermissions(role: Role): PermissionSet {
  if (role === 'Owner') {
    return {
      canEditWorkspace: true,
      canDeleteWorkspace: true,
      canInviteMembers: true,
      canManageRoles: true,
      canRemoveMembers: true,
      canCreateProject: true,
      canEditProject: true,
      canDeleteProject: true,
      canCreateTask: true,
      canEditTask: true,
      canDeleteTask: true,
      canManageEvents: true,
    };
  }
  if (role === 'Manager') {
    return {
      canEditWorkspace: false,
      canDeleteWorkspace: false,
      canInviteMembers: true,
      canManageRoles: true,
      canRemoveMembers: true,
      canCreateProject: true,
      canEditProject: true,
      canDeleteProject: false,
      canCreateTask: true,
      canEditTask: true,
      canDeleteTask: true,
      canManageEvents: true,
    };
  }
  return {
    canEditWorkspace: false,
    canDeleteWorkspace: false,
    canInviteMembers: false,
    canManageRoles: false,
    canRemoveMembers: false,
    canCreateProject: false,
    canEditProject: false,
    canDeleteProject: false,
    canCreateTask: true,
    canEditTask: true,
    canDeleteTask: false,
    canManageEvents: true,
  };
}

export function canAssignRole(actorRole: Role, targetCurrentRole: Role, nextRole: Role): boolean {
  if (actorRole === 'Owner') return true;
  if (actorRole === 'Manager') {
    return targetCurrentRole === 'Member' && nextRole !== 'Owner';
  }
  return false;
}

export function canRemoveTarget(
  actorRole: Role,
  actorId: string,
  targetRole: Role,
  targetId: string
): boolean {
  if (actorId === targetId) return false;
  if (actorRole === 'Owner') return true;
  if (actorRole === 'Manager') return targetRole === 'Member';
  return false;
}

export const ROLE_MATRIX: Array<{
  capability: string;
  owner: boolean;
  manager: boolean;
  member: boolean;
}> = [
  { capability: 'Edit or delete workspace settings', owner: true, manager: false, member: false },
  { capability: 'Transfer ownership & manage all roles', owner: true, manager: false, member: false },
  { capability: 'Invite new members & manage Members', owner: true, manager: true, member: false },
  { capability: 'Create and edit projects', owner: true, manager: true, member: false },
  { capability: 'Delete projects', owner: true, manager: false, member: false },
  { capability: 'Delete tasks', owner: true, manager: true, member: false },
  { capability: 'Create, edit, and move tasks', owner: true, manager: true, member: true },
  { capability: 'Comment, reply, and upload attachments', owner: true, manager: true, member: true },
  { capability: 'Schedule calendar events & milestones', owner: true, manager: true, member: true },
];
