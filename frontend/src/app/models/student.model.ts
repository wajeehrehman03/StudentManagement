export type EnrollmentStatus = 'Enrolled' | 'Completed' | 'Dropped';

export interface StudentEnrollment {
  id: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  instructor: string;
  status: EnrollmentStatus;
  grade?: string | null;
  enrolledAtUtc: string;
}

export interface Student {
  id: number;
  fullName: string;
  email: string;
  enrollmentDate?: string;
  enrollments: StudentEnrollment[];
}

export interface StudentPayload {
  fullName: string;
  email: string;
  courseIds?: number[];
}