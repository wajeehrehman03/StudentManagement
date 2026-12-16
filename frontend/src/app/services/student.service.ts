import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Student, StudentPayload } from '../models/student.model';

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5139/api/students';

  getStudents(): Observable<Student[]> {
    return this.http.get<Student[]>(this.apiUrl, { cache: 'no-store' });
  }

  createStudent(payload: StudentPayload): Observable<Student> {
    return this.http.post<Student>(this.apiUrl, payload);
  }

  updateStudent(id: number, payload: StudentPayload): Observable<Student> {
    return this.http.put<Student>(`${this.apiUrl}/${id}`, payload);
  }

  deleteStudent(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}