import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PortalComponent } from './portal.component';
import { authInterceptor } from '../../interceptors/auth.interceptor';

describe('PortalComponent', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('sms_auth_session', JSON.stringify({
      token: 'test-jwt-token',
      fullName: 'Super Admin',
      email: 'superadmin@example.com',
      role: 'SuperAdmin'
    }));

    await TestBed.configureTestingModule({
      imports: [PortalComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.removeItem('sms_auth_session');
  });

  it('loads student and user data with the persisted bearer token and renders student fields', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.componentInstance.activeView = 'students';
    fixture.detectChanges();

    const studentsRequest = httpTesting.expectOne('http://localhost:5139/api/students');
    const coursesRequest = httpTesting.expectOne('http://localhost:5139/api/courses');
    const usersRequest = httpTesting.expectOne('http://localhost:5139/api/users');
    const auditRequest = httpTesting.expectOne('http://localhost:5139/api/audit-logs');
    const notificationsRequest = httpTesting.expectOne('http://localhost:5139/api/notifications');
    expect(studentsRequest.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    expect(usersRequest.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    expect(notificationsRequest.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    expect(studentsRequest.request.cache).toBe('no-store');
    expect(usersRequest.request.cache).toBe('no-store');

    coursesRequest.flush([]);
    auditRequest.flush([]);
    notificationsRequest.flush([]);
    studentsRequest.flush([{
      id: 21,
      fullName: 'Avery Student',
      email: 'avery@example.com',
      course: 'Computer Science',
      enrollmentDate: '2025-01-15',
      enrollments: []
    }]);
    usersRequest.flush([{
      id: 5,
      fullName: 'Jordan Admin',
      email: 'jordan@example.com',
      role: 'Admin'
    }]);
    await fixture.whenStable();
    fixture.detectChanges();

    let pageText = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(pageText).toContain('Avery Student');
    expect(pageText).toContain('avery@example.com');
    expect(fixture.componentInstance.students).toHaveLength(1);

    expect(fixture.componentInstance.users).toContainEqual({
      id: 5,
      fullName: 'Jordan Admin',
      email: 'jordan@example.com',
      role: 'Admin'
    });
  });

  it('shows loading, empty, and request error states rather than a blank list', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.componentInstance.activeView = 'students';
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('.skeleton-stack')).not.toBeNull();

    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').error(new ProgressEvent('error'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('No students found');
    expect(fixture.componentInstance.usersErrorMessage).toContain('Unable to load users.');
    expect(page.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  it('creates a user with the selected role and adds the response to the table', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.componentInstance.activeView = 'users';
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    await fixture.whenStable();
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.newUserModel = {
      fullName: 'Alex Admin',
      email: 'alex@example.com',
      password: 'temporary-password',
      role: 'Admin'
    };
    component.createUser();

    const request = httpTesting.expectOne({
      method: 'POST',
      url: 'http://localhost:5139/api/users'
    });
    expect(request.request.body).toEqual(component.newUserModel);
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    request.flush({
      id: 8,
      fullName: 'Alex Admin',
      email: 'alex@example.com',
      role: 'Admin'
    });
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([{
        id: 1,
        title: 'New user created',
        message: 'Alex Admin was created with Admin access.',
        actorEmail: 'superadmin@example.com',
        createdAtUtc: '2026-12-16T08:00:00Z',
        isRead: false
    }]);
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Alex Admin');
    expect(page.querySelector('.pill-role-admin')?.textContent).toContain('Admin');
    expect(component.toastService.toasts().some((toast) => toast.title === 'User Created')).toBe(true);
    expect(component.notifications).toHaveLength(1);
    expect(component.unreadCount).toBe(1);
    expect(component.newUserModel).toEqual({
      fullName: '',
      email: '',
      password: '',
      role: 'Viewer'
    });
  });

  it('allows showing and hiding the temporary user password', () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);
    fixture.componentInstance.openCreateUserDrawer();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const passwordInput = page.querySelector<HTMLInputElement>('#dUserPass');
    const toggle = page.querySelector<HTMLButtonElement>('.drawer-password-toggle');
    expect(passwordInput?.type).toBe('password');
    toggle?.click();
    fixture.detectChanges();
    expect(passwordInput?.type).toBe('text');
    toggle?.click();
    fixture.detectChanges();
    expect(passwordInput?.type).toBe('password');
  });

  it('displays user notifications and marks them read through the notification API', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    const initialNotifications = {
      items: [
        {
        id: 1,
        title: 'New user created',
        message: 'Admin access requested.',
        actorEmail: 'superadmin@example.com',
        createdAtUtc: '2026-12-16T08:00:00Z',
        userName: 'New Admin',
        userEmail: 'new.admin@example.com',
        userRole: 'Admin',
        isRead: false
        },
        {
        id: 2,
        title: 'New user created',
        message: 'Viewer access requested.',
        actorEmail: 'superadmin@example.com',
        createdAtUtc: '2026-12-16T08:05:00Z',
        userName: 'New Viewer',
        userEmail: 'viewer@example.com',
        userRole: 'Viewer',
        isRead: false
        }
      ],
      unreadCount: 2
    };
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush(initialNotifications);
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('.notif-count')?.textContent?.trim()).toBe('2');
    page.querySelector<HTMLButtonElement>('[aria-label="Notifications"]')?.click();
    fixture.detectChanges();
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush(initialNotifications);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Notifications');
    expect(page.textContent).toContain('New User Registered — Access Needed');
    expect(page.textContent).toContain('New Admin');
    expect(page.textContent).toContain('new.admin@example.com');
    expect(page.textContent).toContain('Review & grant role →');

    page.querySelector<HTMLButtonElement>('.notification-item.unread')?.click();
    fixture.detectChanges();
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne({
      method: 'PATCH',
      url: 'http://localhost:5139/api/notifications/1/read'
    }).flush(null);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.unreadCount).toBe(1);
    expect(fixture.componentInstance.activeView).toBe('users');
    expect(fixture.componentInstance.userRoleFilter).toBe('Viewer');
  });

  it('marks all notifications as read', () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([
      {
        id: 1,
        title: 'New user created',
        message: 'Viewer access requested.',
        actorEmail: 'superadmin@example.com',
        createdAtUtc: '2026-12-16T08:05:00Z',
        isRead: false
      }
    ]);

    fixture.componentInstance.markAllNotificationsAsRead();
    httpTesting.expectOne({
      method: 'PATCH',
      url: 'http://localhost:5139/api/notifications/read-all'
    }).flush(null);

    expect(fixture.componentInstance.unreadCount).toBe(0);
    expect(fixture.componentInstance.notifications.every((notification) => notification.isRead)).toBe(true);
  });

  it('refreshes audit activity after a SuperAdmin changes a user role', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([{
      id: 8,
      fullName: 'Alex Admin',
      email: 'alex@example.com',
      role: 'Viewer'
    }]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);
    await fixture.whenStable();

    fixture.componentInstance.updateRole(fixture.componentInstance.users[0], 'Admin');
    httpTesting.expectOne({
      method: 'PUT',
      url: 'http://localhost:5139/api/users/8/role'
    }).flush({
      id: 8,
      fullName: 'Alex Admin',
      email: 'alex@example.com',
      role: 'Admin'
    });
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([{
      id: 12,
      actorEmail: 'superadmin@example.com',
      actorRole: 'SuperAdmin',
      action: 'ACCESS_GRANTED',
      targetEntity: 'UserAccess',
      details: 'Admin access granted to Alex Admin.',
      timestampUtc: '2026-12-16T08:00:00Z'
    }]);
    await fixture.whenStable();

    expect(fixture.componentInstance.auditLogs[0].action).toBe('ACCESS_GRANTED');
  });

  it('logs the notification HTTP status and shows a clear toast on load failure', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush(
      { message: 'Unavailable.' },
      { status: 503, statusText: 'Service Unavailable' }
    );

    expect(consoleError).toHaveBeenCalledWith(
      'GET /api/notifications failed with HTTP status 503',
      expect.anything()
    );
    expect(fixture.componentInstance.notificationErrorMessage).toContain('HTTP 503');
    expect(fixture.componentInstance.toastService.toasts().some((toast) =>
      toast.variant === 'error' && toast.message?.includes('HTTP 503')
    )).toBe(true);
    consoleError.mockRestore();
  });

  it('filters audit events to academic entities and supports entity chips', () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();
    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);

    const component = fixture.componentInstance;
    component.auditLogs = [
      { id: 1, actorEmail: 'admin@example.com', actorRole: 'Admin', action: 'Created', targetEntity: 'Student', details: 'Student record', timestampUtc: '2026-12-16T08:00:00Z' },
      { id: 2, actorEmail: 'admin@example.com', actorRole: 'Admin', action: 'Updated', targetEntity: 'Course', details: 'Course record', timestampUtc: '2026-12-16T08:01:00Z' },
      { id: 3, actorEmail: 'admin@example.com', actorRole: 'Admin', action: 'Enrolled', targetEntity: 'Enrollment', details: 'Enrollment record', timestampUtc: '2026-12-16T08:02:00Z' },
      { id: 4, actorEmail: 'admin@example.com', actorRole: 'SuperAdmin', action: 'ACCESS_GRANTED', targetEntity: 'UserAccess', details: 'Admin access granted', timestampUtc: '2026-12-16T08:03:00Z' },
      { id: 5, actorEmail: 'admin@example.com', actorRole: 'SuperAdmin', action: 'ACCESS_REVOKED', targetEntity: 'UserAccess', details: 'Admin access revoked', timestampUtc: '2026-12-16T08:04:00Z' },
      { id: 6, actorEmail: 'admin@example.com', actorRole: 'SuperAdmin', action: 'Created', targetEntity: 'User', details: 'User account', timestampUtc: '2026-12-16T08:05:00Z' }
    ];

    expect(component.filteredAuditLogs).toHaveLength(5);
    component.auditEntityFilter = 'access';
    expect(component.filteredAuditLogs.map((log) => log.action)).toEqual(['ACCESS_GRANTED', 'ACCESS_REVOKED']);
    expect(component.auditActionClass(component.auditLogs[3])).toBe('audit-access-granted');
    expect(component.auditActionClass(component.auditLogs[4])).toBe('audit-access-revoked');
    component.auditEntityFilter = 'Course';
    expect(component.filteredAuditLogs.map((log) => log.targetEntity)).toEqual(['Course']);
  });

  it('shows a success toast after registering a student', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.formModel = { fullName: 'Avery Student', email: 'avery@example.com' };
    component.submitStudent();

    httpTesting.expectOne({
      method: 'POST',
      url: 'http://localhost:5139/api/students'
    }).flush({
      id: 21,
      fullName: 'Avery Student',
      email: 'avery@example.com',
      enrollments: []
    });
    await fixture.whenStable();

    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);

    expect(component.toastService.toasts().some((toast) =>
      toast.title === 'Student registered successfully' && toast.variant === 'success'
    )).toBe(true);
  });

  it('shows the backend duplicate-email error when creation fails', async () => {
    const fixture = TestBed.createComponent(PortalComponent);
    fixture.componentInstance.activeView = 'users';
    fixture.detectChanges();

    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/audit-logs').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/notifications').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/users').flush([]);
    await fixture.whenStable();
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.newUserModel = {
      fullName: 'Alex Admin',
      email: 'alex@example.com',
      password: 'temporary-password',
      role: 'Admin'
    };
    component.createUser();
    httpTesting.expectOne('http://localhost:5139/api/users').flush(
      { message: 'A user with this email already exists.' },
      { status: 409, statusText: 'Conflict' }
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.toastService.toasts().some((toast) =>
      toast.variant === 'error' && toast.message === 'A user with this email already exists.'
    )).toBe(true);
    expect(component.isCreatingUser).toBe(false);
  });

  it.each(['Admin', 'Viewer'] as const)('hides user creation controls for %s accounts', (role) => {
    localStorage.setItem('sms_auth_session', JSON.stringify({
      token: 'test-jwt-token',
      fullName: 'Restricted User',
      email: 'restricted@example.com',
      role
    }));

    const fixture = TestBed.createComponent(PortalComponent);
    fixture.componentInstance.activeView = 'users';
    fixture.detectChanges();
    httpTesting.expectOne('http://localhost:5139/api/students').flush([]);
    httpTesting.expectOne('http://localhost:5139/api/courses').flush([]);

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).not.toContain('Platform Accounts');
    expect([...page.querySelectorAll('button')].some((button) => button.textContent?.includes('Invite User'))).toBe(false);
    expect(page.querySelector('[aria-label="Notifications"]')).toBeNull();
  });
});
