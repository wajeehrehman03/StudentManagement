import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EnrollmentStatus, StudentEnrollment } from '../models/student.model';

@Injectable({
  providedIn: 'root'
})
export class EnrollmentService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5139/api/enrollments';

  enrollStudent(studentId: number, courseId: number): Observable<StudentEnrollment> {
    return this.http.post<StudentEnrollment>(this.apiUrl, { studentId, courseId });
  }

  updateEnrollment(
    enrollmentId: number,
    payload: { status: EnrollmentStatus; grade?: string | null }
  ): Observable<StudentEnrollment> {
    return this.http.put<StudentEnrollment>(`${this.apiUrl}/${enrollmentId}`, payload);
  }

  removeEnrollment(enrollmentId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${enrollmentId}`);
  }
}