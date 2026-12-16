import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminNotification, AdminNotificationsResponse } from '../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/notifications`;

  getNotifications(): Observable<AdminNotificationsResponse> {
    return this.http
      .get<AdminNotification[] | AdminNotificationsResponse>(this.apiUrl, { cache: 'no-store' })
      .pipe(
        map((response) => Array.isArray(response)
          ? {
              items: response,
              unreadCount: response.filter((notification) => !notification.isRead).length
            }
          : response)
      );
  }

  markAsRead(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/read`, null);
  }

  markAllAsRead(): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/read-all`, null);
  }
}
