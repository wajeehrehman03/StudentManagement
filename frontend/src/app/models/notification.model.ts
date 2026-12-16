export interface AdminNotification {
  id: number;
  title: string;
  message: string;
  actorEmail: string;
  createdAtUtc: string;
  isRead: boolean;
  userName?: string;
  userEmail?: string;
  userRole?: string;
}

export interface AdminNotificationsResponse {
  items: AdminNotification[];
  unreadCount: number;
}
