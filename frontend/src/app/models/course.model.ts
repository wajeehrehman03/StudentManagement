export interface Course {
  id: number;
  code: string;
  title: string;
  instructor: string;
  capacity: number;
  enrolledCount: number;
}

export interface CoursePayload {
  code: string;
  title: string;
  instructor: string;
  capacity: number;
}