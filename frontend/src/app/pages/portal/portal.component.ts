import { ChangeDetectorRef, Component, HostListener, OnInit, ViewChild, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIconComponent } from '@ng-icons/core';
import { AuthService } from '../../services/auth.service';
import { StudentService } from '../../services/student.service';
import { UserService } from '../../services/user.service';
import { NotificationService } from '../../services/notification.service';
import { CourseService } from '../../services/course.service';
import { EnrollmentService } from '../../services/enrollment.service';
import { ThemeService } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';
import { LocalDatePipe, parseUtcDate } from '../../shared/pipes/local-date.pipe';
import {
  EnrollmentStatus,
  Student,
  StudentEnrollment,
  StudentPayload
} from '../../models/student.model';
import { Course, CoursePayload } from '../../models/course.model';
import { AuditLog, CreateUserPayload, UserRole, UserSummary } from '../../models/auth.model';
import { AdminNotification } from '../../models/notification.model';
import { CardComponent } from '../../shared/ui/card.component';
import { ButtonComponent } from '../../shared/ui/button.component';
import { ConfirmModalComponent } from '../../shared/ui/confirm-modal.component';
import { FormFieldComponent } from '../../shared/ui/form-field.component';
import { IconButtonComponent } from '../../shared/ui/icon-button.component';
import { SlideOverComponent } from '../../shared/ui/slide-over.component';
import { TableComponent } from '../../shared/ui/table.component';

export type WorkspaceView = 'dashboard' | 'students' | 'courses' | 'users' | 'audit';

interface PendingConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
}

@Component({
  selector: 'app-portal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgIconComponent,
    RouterLink,
    LocalDatePipe,
    CardComponent,
    ButtonComponent,
    ConfirmModalComponent,
    FormFieldComponent,
    IconButtonComponent,
    SlideOverComponent,
    TableComponent
  ],
  templateUrl: './portal.component.html',
  styleUrl: './portal.component.css'
})
export class PortalComponent implements OnInit {
  private studentService = inject(StudentService);
  private courseService = inject(CourseService);
  private enrollmentService = inject(EnrollmentService);
  private userService = inject(UserService);
  private notificationService = inject(NotificationService);
  private changeDetector = inject(ChangeDetectorRef);

  authService = inject(AuthService);
  themeService = inject(ThemeService);
  toastService = inject(ToastService);

  readonly passwordPattern = '^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$';

  // App Shell Navigation & Floating Bar State
  activeView: WorkspaceView = 'dashboard';
  sidebarCollapsed = false;
  commandPaletteOpen = false;
  commandQuery = '';
  notificationsOpen = false;
  notifications: AdminNotification[] = [];
  unreadCount = 0;
  isNotificationsLoading = false;
  notificationErrorMessage = '';
  isMarkingAllNotificationsRead = false;
  readonly pendingNotificationReads = new Set<number>();
  profileMenuOpen = false;

  // Confirmation Modal State
  pendingConfirm: PendingConfirmation | null = null;

  // Students State + Pagination + SlideOver Drawers
  students: Student[] = [];
  searchTerm = '';
  studentFilter: 'all' | 'enrolled' | 'unassigned' = 'all';
  studentPage = 1;
  readonly pageSize = 8;
  isLoading = false;
  isSavingStudent = false;
  studentsErrorMessage = '';

  studentDrawerOpen = false;
  editingId: number | null = null;
  selectedInitialCourseIds: number[] = [];
  formModel: StudentPayload = { fullName: '', email: '' };

  selectedStudentDetail: Student | null = null;
  detailTab: 'enrollments' | 'overview' = 'enrollments';
  pendingCourseSelection: Record<number, number | null> = {};

  // Courses State + Pagination + SlideOver Drawer
  courses: Course[] = [];
  courseSearchTerm = '';
  courseFilter: 'all' | 'available' | 'full' = 'all';
  coursePage = 1;
  isCoursesLoading = false;
  isSavingCourse = false;
  coursesErrorMessage = '';

  courseDrawerOpen = false;
  editingCourseId: number | null = null;
  courseFormModel: CoursePayload = this.emptyCoursePayload();

  // SuperAdmin Users State + SlideOver Drawer
  users: UserSummary[] = [];
  userRoleFilter: 'ALL' | UserRole = 'ALL';
  isUsersLoading = false;
  usersErrorMessage = '';
  userDrawerOpen = false;
  isCreatingUser = false;
  showTemporaryPassword = false;
  newUserModel: CreateUserPayload = this.emptyCreateUserPayload();
  @ViewChild('userCreateForm') private userCreateForm?: NgForm;

  // SuperAdmin Audit Logs State + Pagination
  auditLogs: AuditLog[] = [];
  auditSearchTerm = '';
  auditEntityFilter: 'all' | 'access' | 'Student' | 'Course' | 'Enrollment' = 'all';
  auditPage = 1;
  isAuditLoading = false;
  auditErrorMessage = '';

  ngOnInit(): void {
    this.loadStudents();
    this.loadCourses();
    if (this.authService.isSuperAdmin()) {
      this.loadUsers();
      this.loadNotifications();
      this.loadAuditLogs();
    }
  }

  @HostListener('document:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.commandPaletteOpen = !this.commandPaletteOpen;
      this.commandQuery = '';
    }
    if (event.key === 'Escape') {
      this.commandPaletteOpen = false;
      this.notificationsOpen = false;
      this.profileMenuOpen = false;
    }
  }

  navigateTo(view: WorkspaceView): void {
    this.activeView = view;
    this.commandPaletteOpen = false;
    this.notificationsOpen = false;
    this.profileMenuOpen = false;
    if (view === 'audit' && this.authService.isSuperAdmin()) {
      this.loadAuditLogs();
    }
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleNotifications(): void {
    this.notificationsOpen = !this.notificationsOpen;
    this.profileMenuOpen = false;
    if (this.notificationsOpen) {
      this.loadNotifications();
    }
  }

  get currentViewTitle(): string {
    const map: Record<WorkspaceView, string> = {
      dashboard: 'Dashboard Overview',
      students: 'Students Directory',
      courses: 'Courses Catalog',
      users: 'User Access & Roles',
      audit: 'Activity Audit Log'
    };
    return map[this.activeView];
  }

  get userInitials(): string {
    const name = this.authService.currentUser()?.fullName || 'Admin';
    return this.getInitials(name);
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return parts
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  // --- Dashboard Metrics & Charts ---

  get totalEnrollmentsCount(): number {
    return this.students.reduce((sum, s) => sum + (s.enrollments?.length ?? 0), 0);
  }

  get totalSeatCapacity(): number {
    return this.courses.reduce((sum, c) => sum + c.capacity, 0);
  }

  get seatUtilizationPercent(): number {
    if (this.totalSeatCapacity === 0) return 0;
    const active = this.courses.reduce((sum, c) => sum + c.enrolledCount, 0);
    return Math.min(100, Math.round((active / this.totalSeatCapacity) * 100));
  }

  get commandResults(): { label: string; category: string; action: () => void }[] {
    const q = this.commandQuery.trim().toLowerCase();
    const base: { label: string; category: string; action: () => void }[] = [
      { label: 'Go to Dashboard Overview', category: 'Navigation', action: () => this.navigateTo('dashboard') },
      { label: 'Go to Students Directory', category: 'Navigation', action: () => this.navigateTo('students') },
      { label: 'Go to Courses Catalog', category: 'Navigation', action: () => this.navigateTo('courses') },
      {
        label: 'Register New Student',
        category: 'Quick Action',
        action: () => {
          this.navigateTo('students');
          this.openCreateStudentDrawer();
        }
      },
      {
        label: 'Create New Course',
        category: 'Quick Action',
        action: () => {
          this.navigateTo('courses');
          this.openCreateCourseDrawer();
        }
      }
    ];

    if (this.authService.isSuperAdmin()) {
      base.push(
        { label: 'Manage User Roles', category: 'SuperAdmin', action: () => this.navigateTo('users') },
        { label: 'Inspect System Audit Log', category: 'SuperAdmin', action: () => this.navigateTo('audit') }
      );
    }

    const matchingStudents = this.students
      .filter((s) => !q || s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
      .slice(0, 4)
      .map((s) => ({
        label: `${s.fullName} (${s.email})`,
        category: 'Student',
        action: () => {
          this.navigateTo('students');
          this.openStudentDetail(s);
        }
      }));

    const filteredBase = !q ? base : base.filter((b) => b.label.toLowerCase().includes(q));
    return [...filteredBase, ...matchingStudents];
  }

  // --- Filtered & Paginated Lists (with automatic page bounds clamping) ---

  get filteredStudents(): Student[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.students.filter((s) => {
      const matchesFilter =
        this.studentFilter === 'all' ||
        (this.studentFilter === 'enrolled' && s.enrollments.length > 0) ||
        (this.studentFilter === 'unassigned' && s.enrollments.length === 0);

      const matchesSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.id.toString() === q ||
        s.enrollments.some((e) => e.courseCode.toLowerCase().includes(q));

      return matchesFilter && matchesSearch;
    });
  }

  get totalStudentPages(): number {
    return Math.max(1, Math.ceil(this.filteredStudents.length / this.pageSize));
  }

  get paginatedStudents(): Student[] {
    const safePage = Math.min(this.studentPage, this.totalStudentPages);
    const start = (safePage - 1) * this.pageSize;
    return this.filteredStudents.slice(start, start + this.pageSize);
  }

  get filteredCourses(): Course[] {
    const q = this.courseSearchTerm.trim().toLowerCase();
    return this.courses.filter((c) => {
      const matchesFilter =
        this.courseFilter === 'all' ||
        (this.courseFilter === 'available' && c.enrolledCount < c.capacity) ||
        (this.courseFilter === 'full' && c.enrolledCount >= c.capacity);

      const matchesSearch =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }

  get totalCoursePages(): number {
    return Math.max(1, Math.ceil(this.filteredCourses.length / this.pageSize));
  }

  get paginatedCourses(): Course[] {
    const safePage = Math.min(this.coursePage, this.totalCoursePages);
    const start = (safePage - 1) * this.pageSize;
    return this.filteredCourses.slice(start, start + this.pageSize);
  }

  get filteredUsers(): UserSummary[] {
    if (this.userRoleFilter === 'ALL') return this.users;
    return this.users.filter((u) => u.role === this.userRoleFilter);
  }

  get filteredAuditLogs(): AuditLog[] {
    const q = this.auditSearchTerm.trim().toLowerCase();
    return this.auditLogs.filter((log) => {
      const isAcademicChange = ['Student', 'Course', 'Enrollment'].includes(log.targetEntity);
      const isAccessChange = this.isAccessChange(log);
      const matchesEntity = this.auditEntityFilter === 'all' ||
        (this.auditEntityFilter === 'access' && isAccessChange) ||
        this.auditEntityFilter === log.targetEntity;
      const matchesSearch =
        !q ||
        log.actorEmail.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.targetEntity.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q);
      return (isAcademicChange || isAccessChange) && matchesEntity && matchesSearch;
    });
  }

  isAccessChange(log: AuditLog): boolean {
    return log.targetEntity === 'UserAccess' &&
      (log.action === 'ACCESS_GRANTED' || log.action === 'ACCESS_REVOKED');
  }

  auditActionClass(log: AuditLog): string {
    if (log.targetEntity !== 'UserAccess') return '';
    if (log.action === 'ACCESS_GRANTED') return 'audit-access-granted';
    if (log.action === 'ACCESS_REVOKED') return 'audit-access-revoked';
    return '';
  }

  get totalAuditPages(): number {
    return Math.max(1, Math.ceil(this.filteredAuditLogs.length / this.pageSize));
  }

  get paginatedAuditLogs(): AuditLog[] {
    const safePage = Math.min(this.auditPage, this.totalAuditPages);
    const start = (safePage - 1) * this.pageSize;
    return this.filteredAuditLogs.slice(start, start + this.pageSize);
  }

  // --- Confirmation Modal Handlers ---

  onConfirmAccepted(): void {
    const fn = this.pendingConfirm?.action;
    this.pendingConfirm = null;
    if (fn) fn();
  }

  onConfirmCancelled(): void {
    this.pendingConfirm = null;
  }

  // --- Students CRUD & Slide-Overs ---

  loadStudents(): void {
    this.isLoading = true;
    this.studentsErrorMessage = '';
    this.studentService.getStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.studentPage = Math.min(this.studentPage, this.totalStudentPages);
        this.isLoading = false;
        if (this.selectedStudentDetail) {
          this.selectedStudentDetail =
            students.find((s) => s.id === this.selectedStudentDetail?.id) ?? null;
        }
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        const msg = this.getBackendError(err, 'Unable to load students.');
        this.studentsErrorMessage = msg;
        this.toastService.error('Load Failed', msg);
        this.changeDetector.markForCheck();
      }
    });
  }

  openCreateStudentDrawer(): void {
    this.editingId = null;
    this.selectedInitialCourseIds = [];
    this.formModel = { fullName: '', email: '' };
    this.studentDrawerOpen = true;
  }

  openEditStudentDrawer(student: Student): void {
    this.editingId = student.id;
    this.selectedInitialCourseIds = [];
    this.formModel = { fullName: student.fullName, email: student.email };
    this.studentDrawerOpen = true;
  }

  closeStudentDrawer(): void {
    this.studentDrawerOpen = false;
    this.editingId = null;
  }

  openStudentDetail(student: Student): void {
    this.selectedStudentDetail = student;
    this.detailTab = 'enrollments';
  }

  toggleInitialCourse(courseId: number): void {
    const exists = this.selectedInitialCourseIds.includes(courseId);
    this.selectedInitialCourseIds = exists
      ? this.selectedInitialCourseIds.filter((id) => id !== courseId)
      : [...this.selectedInitialCourseIds, courseId];
  }

  submitStudent(): void {
    if (this.isSavingStudent) return;
    this.isSavingStudent = true;

    if (this.editingId !== null) {
      const id = this.editingId;
      this.studentService.updateStudent(id, this.formModel).subscribe({
        next: () => {
          this.isSavingStudent = false;
          this.toastService.success('Student Updated', `Record #${id} saved successfully.`);
          this.closeStudentDrawer();
          this.loadStudents();
          this.refreshAuditLogsAfterAcademicMutation();
          this.changeDetector.markForCheck();
        },
        error: (err) => {
          this.isSavingStudent = false;
          this.toastService.error('Update Failed', this.getBackendError(err, 'Failed to update student.'));
          this.changeDetector.markForCheck();
        }
      });
    } else {
      const payload: StudentPayload = {
        ...this.formModel,
        courseIds: this.selectedInitialCourseIds
      };
      this.studentService.createStudent(payload).subscribe({
        next: (created) => {
          this.isSavingStudent = false;
          this.toastService.success(
            'Student registered successfully',
            `${created.fullName} has been added to the roster.`
          );
          this.closeStudentDrawer();
          this.loadStudents();
          this.loadCourses();
          this.refreshAuditLogsAfterAcademicMutation();
          this.changeDetector.markForCheck();
        },
        error: (err) => {
          this.isSavingStudent = false;
          this.toastService.error('Registration Failed', this.getBackendError(err, 'Failed to register student.'));
          this.changeDetector.markForCheck();
        }
      });
    }
  }

  confirmDeleteStudent(student: Student): void {
    this.pendingConfirm = {
      title: 'Delete Student Record',
      message: `Remove ${student.fullName} (#${student.id})? All associated course enrollments will be permanently deleted.`,
      confirmLabel: 'Delete Student',
      action: () => {
        this.studentService.deleteStudent(student.id).subscribe({
          next: () => {
            this.toastService.success('Student Deleted', `${student.fullName} was removed.`);
            if (this.selectedStudentDetail?.id === student.id) this.selectedStudentDetail = null;
            this.loadStudents();
            this.loadCourses();
            this.refreshAuditLogsAfterAcademicMutation();
            this.changeDetector.markForCheck();
          },
          error: (err) => {
            this.toastService.error('Delete Failed', this.getBackendError(err, 'Could not delete student.'));
          }
        });
      }
    };
  }

  availableCoursesForStudent(student: Student): Course[] {
    const enrolledIds = new Set(student.enrollments.map((e) => e.courseId));
    return this.courses.filter((c) => !enrolledIds.has(c.id));
  }

  enrollStudentInCourse(student: Student): void {
    const courseId = this.pendingCourseSelection[student.id];
    if (!courseId) return;

    this.enrollmentService.enrollStudent(student.id, Number(courseId)).subscribe({
      next: (created) => {
        student.enrollments = [...student.enrollments, created];
        this.pendingCourseSelection[student.id] = null;
        this.toastService.success('Enrolled', `${student.fullName} enrolled in ${created.courseCode}.`);
        this.loadCourses();
        this.refreshAuditLogsAfterAcademicMutation();
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.toastService.error('Enrollment Failed', this.getBackendError(err, 'Could not enroll student.'));
      }
    });
  }

  updateEnrollmentRecord(
    student: Student,
    enrollment: StudentEnrollment,
    status: EnrollmentStatus,
    grade?: string | null
  ): void {
    const normalizedGrade = (grade ?? enrollment.grade ?? '').trim() || null;
    if (status === enrollment.status && normalizedGrade === (enrollment.grade ?? null)) {
      return;
    }

    this.enrollmentService
      .updateEnrollment(enrollment.id, { status, grade: normalizedGrade })
      .subscribe({
        next: (updated) => {
          student.enrollments = student.enrollments.map((e) =>
            e.id === updated.id ? updated : e
          );
          this.toastService.success('Enrollment Updated', `${updated.courseCode} updated.`);
          this.loadCourses();
          this.refreshAuditLogsAfterAcademicMutation();
          this.changeDetector.markForCheck();
        },
        error: (err) => {
          this.toastService.error('Update Failed', this.getBackendError(err, 'Could not update enrollment.'));
          this.loadStudents();
        }
      });
  }

  confirmRemoveEnrollment(student: Student, enrollment: StudentEnrollment): void {
    this.pendingConfirm = {
      title: 'Unenroll Student',
      message: `Remove ${student.fullName} from ${enrollment.courseCode} (${enrollment.courseTitle})?`,
      confirmLabel: 'Remove Enrollment',
      action: () => {
        this.enrollmentService.removeEnrollment(enrollment.id).subscribe({
          next: () => {
            student.enrollments = student.enrollments.filter((e) => e.id !== enrollment.id);
            this.toastService.success('Unenrolled', `Removed from ${enrollment.courseCode}.`);
            this.loadCourses();
            this.refreshAuditLogsAfterAcademicMutation();
            this.changeDetector.markForCheck();
          },
          error: (err) => {
            this.toastService.error('Action Failed', this.getBackendError(err, 'Failed to remove enrollment.'));
          }
        });
      }
    };
  }

  // --- Courses CRUD & Slide-Over ---

  loadCourses(): void {
    this.isCoursesLoading = true;
    this.coursesErrorMessage = '';
    this.courseService.getCourses().subscribe({
      next: (courses) => {
        this.courses = courses;
        this.coursePage = Math.min(this.coursePage, this.totalCoursePages);
        this.isCoursesLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.isCoursesLoading = false;
        const msg = this.getBackendError(err, 'Unable to load courses.');
        this.coursesErrorMessage = msg;
        this.toastService.error('Load Failed', msg);
        this.changeDetector.markForCheck();
      }
    });
  }

  openCreateCourseDrawer(): void {
    this.editingCourseId = null;
    this.courseFormModel = this.emptyCoursePayload();
    this.courseDrawerOpen = true;
  }

  openEditCourseDrawer(course: Course): void {
    this.editingCourseId = course.id;
    this.courseFormModel = {
      code: course.code,
      title: course.title,
      instructor: course.instructor,
      capacity: course.capacity
    };
    this.courseDrawerOpen = true;
  }

  closeCourseDrawer(): void {
    this.courseDrawerOpen = false;
    this.editingCourseId = null;
  }

  submitCourse(): void {
    if (this.isSavingCourse) return;
    this.isSavingCourse = true;

    if (this.editingCourseId !== null) {
      const id = this.editingCourseId;
      this.courseService.updateCourse(id, this.courseFormModel).subscribe({
        next: (updated) => {
          this.isSavingCourse = false;
          this.toastService.success('Course Updated', `${updated.code} saved.`);
          this.closeCourseDrawer();
          this.loadCourses();
          this.loadStudents();
          this.refreshAuditLogsAfterAcademicMutation();
          this.changeDetector.markForCheck();
        },
        error: (err) => {
          this.isSavingCourse = false;
          this.toastService.error('Update Failed', this.getBackendError(err, 'Failed to update course.'));
          this.changeDetector.markForCheck();
        }
      });
    } else {
      this.courseService.createCourse(this.courseFormModel).subscribe({
        next: (created) => {
          this.isSavingCourse = false;
          this.toastService.success('Course Created', `${created.code} added to catalog.`);
          this.closeCourseDrawer();
          this.loadCourses();
          this.refreshAuditLogsAfterAcademicMutation();
          this.changeDetector.markForCheck();
        },
        error: (err) => {
          this.isSavingCourse = false;
          this.toastService.error('Creation Failed', this.getBackendError(err, 'Failed to create course.'));
          this.changeDetector.markForCheck();
        }
      });
    }
  }

  confirmDeleteCourse(course: Course): void {
    this.pendingConfirm = {
      title: 'Delete Course',
      message: `Delete ${course.code} (${course.title})? Active enrollments in this course will be removed.`,
      confirmLabel: 'Delete Course',
      action: () => {
        this.courseService.deleteCourse(course.id).subscribe({
          next: () => {
            this.toastService.success('Course Deleted', `${course.code} removed.`);
            this.loadCourses();
            this.loadStudents();
            this.refreshAuditLogsAfterAcademicMutation();
            this.changeDetector.markForCheck();
          },
          error: (err) => {
            this.toastService.error('Delete Failed', this.getBackendError(err, 'Failed to delete course.'));
          }
        });
      }
    };
  }

  private emptyCoursePayload(): CoursePayload {
    return { code: '', title: '', instructor: '', capacity: 30 };
  }

  // --- SuperAdmin Users & Audit Logs ---

  loadUsers(): void {
    this.isUsersLoading = true;
    this.usersErrorMessage = '';
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.isUsersLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.isUsersLoading = false;
        const msg = this.getBackendError(err, 'Unable to load users.');
        this.usersErrorMessage = msg;
        this.toastService.error('Load Failed', msg);
        this.changeDetector.markForCheck();
      }
    });
  }

  openCreateUserDrawer(): void {
    this.newUserModel = this.emptyCreateUserPayload();
    this.showTemporaryPassword = false;
    this.userDrawerOpen = true;
  }

  createUser(): void {
    if (this.isCreatingUser) return;
    this.isCreatingUser = true;
    this.userService.createUser(this.newUserModel).subscribe({
      next: (user) => {
        this.users = [...this.users, user];
        this.isCreatingUser = false;
        this.userDrawerOpen = false;
        this.toastService.success('User Created', `${user.fullName} granted ${user.role} access.`);
        this.loadNotifications();
        this.newUserModel = this.emptyCreateUserPayload();
        this.userCreateForm?.resetForm(this.newUserModel);
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.isCreatingUser = false;
        this.toastService.error('Creation Failed', this.getBackendError(err, 'Failed to create user.'));
        this.changeDetector.markForCheck();
      }
    });
  }

  updateRole(user: UserSummary, role: UserRole): void {
    if (this.isCurrentSuperAdmin(user) || user.role === role) return;
    this.userService.updateUserRole(user.id, role).subscribe({
      next: (updated) => {
        this.users = this.users.map((item) => (item.id === updated.id ? updated : item));
        this.toastService.success('Role Updated', `${updated.fullName} is now ${updated.role}.`);
        if (this.authService.isSuperAdmin()) {
          this.loadAuditLogs();
        }
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.toastService.error('Role Change Failed', this.getBackendError(err, 'Failed to update role.'));
        this.changeDetector.markForCheck();
      }
    });
  }

  loadAuditLogs(): void {
    this.isAuditLoading = true;
    this.auditErrorMessage = '';
    this.userService.getAuditLogs().subscribe({
      next: (logs) => {
        this.auditLogs = logs.filter((log) =>
          ['Student', 'Course', 'Enrollment'].includes(log.targetEntity) ||
          this.isAccessChange(log)
        );
        this.auditPage = Math.min(this.auditPage, this.totalAuditPages);
        this.isAuditLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.isAuditLoading = false;
        const msg = this.getBackendError(err, 'Unable to load audit logs.');
        this.auditErrorMessage = msg;
        this.toastService.error('Load Failed', msg);
        this.changeDetector.markForCheck();
      }
    });
  }

  loadNotifications(): void {
    this.isNotificationsLoading = true;
    this.notificationErrorMessage = '';
    this.notificationService.getNotifications().subscribe({
      next: (response) => {
        this.notifications = response.items;
        this.unreadCount = response.unreadCount;
        this.isNotificationsLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (err: HttpErrorResponse) => {
        this.isNotificationsLoading = false;
        const details = this.getBackendError(err, 'The notification request failed.');
        this.notificationErrorMessage = `Unable to load notifications (HTTP ${err.status}): ${details}`;
        console.error(`GET /api/notifications failed with HTTP status ${err.status}`, err);
        this.toastService.error(
          'Notification Load Failed',
          this.notificationErrorMessage
        );
        this.changeDetector.markForCheck();
      }
    });
  }

  markNotificationAsRead(notification: AdminNotification): void {
    if (notification.isRead || this.pendingNotificationReads.has(notification.id)) return;

    this.pendingNotificationReads.add(notification.id);
    this.notificationService.markAsRead(notification.id).subscribe({
      next: () => {
        this.notifications = this.notifications.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        );
        this.unreadCount = this.notifications.filter((item) => !item.isRead).length;
        this.pendingNotificationReads.delete(notification.id);
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.pendingNotificationReads.delete(notification.id);
        this.toastService.error(
          'Notification Update Failed',
          this.getBackendError(err, 'Unable to mark the notification as read.')
        );
        this.changeDetector.markForCheck();
      }
    });
  }

  reviewNotification(notification: AdminNotification): void {
    this.activeView = 'users';
    this.userRoleFilter = 'Viewer';
    this.notificationsOpen = false;
    this.profileMenuOpen = false;
    this.commandPaletteOpen = false;
    this.loadUsers();
    this.markNotificationAsRead(notification);
  }

  markAllNotificationsAsRead(): void {
    if (this.unreadCount === 0 || this.isMarkingAllNotificationsRead) return;

    this.isMarkingAllNotificationsRead = true;
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications = this.notifications.map((item) => ({ ...item, isRead: true }));
        this.unreadCount = 0;
        this.isMarkingAllNotificationsRead = false;
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.isMarkingAllNotificationsRead = false;
        this.toastService.error(
          'Notification Update Failed',
          this.getBackendError(err, 'Unable to mark all notifications as read.')
        );
        this.changeDetector.markForCheck();
      }
    });
  }

  relativeTimestamp(timestampUtc: string): string {
    const timestamp = parseUtcDate(timestampUtc)?.getTime();
    if (timestamp === undefined) return 'Unknown time';

    const elapsedSeconds = Math.round((timestamp - Date.now()) / 1000);
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
    const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
      ['year', 60 * 60 * 24 * 365],
      ['month', 60 * 60 * 24 * 30],
      ['week', 60 * 60 * 24 * 7],
      ['day', 60 * 60 * 24],
      ['hour', 60 * 60],
      ['minute', 60],
      ['second', 1]
    ];
    const unit = units.find(([, seconds]) => Math.abs(elapsedSeconds) >= seconds) ?? units[units.length - 1];
    return formatter.format(Math.round(elapsedSeconds / unit[1]), unit[0]);
  }

  isCurrentSuperAdmin(user: UserSummary): boolean {
    return this.authService.currentUser()?.email.toLowerCase() === user.email.toLowerCase();
  }

  private emptyCreateUserPayload(): CreateUserPayload {
    return { fullName: '', email: '', password: '', role: 'Viewer' };
  }

  private refreshAuditLogsAfterAcademicMutation(): void {
    if (this.authService.isSuperAdmin()) {
      this.loadAuditLogs();
    }
  }

  private getBackendError(error: unknown, fallback: string): string {
    if (typeof error !== 'object' || error === null) return fallback;
    const httpError = error as { status?: number; error?: { message?: string; title?: string } };
    if (httpError.status === 403) return 'Access denied: insufficient permissions.';
    if (httpError.status === 0) return fallback;
    return httpError.error?.message || httpError.error?.title || fallback;
  }
}