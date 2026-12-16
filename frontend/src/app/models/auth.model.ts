export type UserRole = 'SuperAdmin' | 'Admin' | 'Viewer';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface CreateUserPayload {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface AuditLog {
  id: number;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetEntity: string;
  details: string;
  timestampUtc: string;
}