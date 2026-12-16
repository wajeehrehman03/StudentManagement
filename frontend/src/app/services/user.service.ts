import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuditLog, CreateUserPayload, UserRole, UserSummary } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5139/api/users';

  getUsers(): Observable<UserSummary[]> {
    return this.http.get<UserSummary[]>(this.apiUrl, { cache: 'no-store' });
  }

  createUser(payload: CreateUserPayload): Observable<UserSummary> {
    return this.http.post<UserSummary>(this.apiUrl, payload);
  }

  updateUserRole(userId: number, role: UserRole): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${this.apiUrl}/${userId}/role`, { role });
  }

  getAuditLogs(): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>('http://localhost:5139/api/audit-logs', { cache: 'no-store' });
  }
}