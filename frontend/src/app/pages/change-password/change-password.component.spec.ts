import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ToastService } from '../../core/toast.service';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { ChangePasswordComponent } from './change-password.component';

describe('ChangePasswordComponent', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('sms_auth_session', JSON.stringify({
      token: 'test-jwt-token',
      fullName: 'Test User',
      email: 'user@example.com',
      role: 'Viewer'
    }));

    await TestBed.configureTestingModule({
      imports: [ChangePasswordComponent],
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

  it('toggles visibility independently for each password field', () => {
    const fixture = TestBed.createComponent(ChangePasswordComponent);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const inputs = [
      page.querySelector<HTMLInputElement>('#currentPassword'),
      page.querySelector<HTMLInputElement>('#newPassword'),
      page.querySelector<HTMLInputElement>('#confirmNewPassword')
    ];
    const toggles = page.querySelectorAll<HTMLButtonElement>('.password-toggle');

    expect(inputs.map((input) => input?.type)).toEqual(['password', 'password', 'password']);
    toggles[1].click();
    fixture.detectChanges();

    expect(inputs.map((input) => input?.type)).toEqual(['password', 'text', 'password']);
  });

  it('updates the password with the authenticated request and resets the form on success', async () => {
    const fixture = TestBed.createComponent(ChangePasswordComponent);
    fixture.componentInstance.formModel = {
      currentPassword: 'old-password',
      newPassword: 'new-password',
      confirmNewPassword: 'new-password'
    };
    fixture.detectChanges();
    fixture.componentInstance.submit();

    const request = httpTesting.expectOne('http://localhost:5139/api/auth/change-password');
    expect(request.request.method).toBe('PUT');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    expect(request.request.body).toEqual({
      currentPassword: 'old-password',
      newPassword: 'new-password',
      confirmNewPassword: 'new-password'
    });
    request.flush({ message: 'Password changed.' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Password updated successfully.');
    expect(fixture.componentInstance.formModel).toEqual({
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: ''
    });
    expect(TestBed.inject(ToastService).toasts().some((toast) =>
      toast.title === 'Password changed successfully' && toast.variant === 'success'
    )).toBe(true);
  });

  it('blocks mismatched passwords before sending a request', () => {
    const fixture = TestBed.createComponent(ChangePasswordComponent);
    fixture.componentInstance.formModel = {
      currentPassword: 'old-password',
      newPassword: 'new-password',
      confirmNewPassword: 'different-password'
    };
    fixture.detectChanges();
    expect(fixture.componentInstance.passwordsMatch).toBe(false);
    fixture.componentInstance.submit();
    fixture.detectChanges();

    httpTesting.expectNone('http://localhost:5139/api/auth/change-password');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Passwords do not match.');
  });

  it('shows backend errors without clearing the entered form values', async () => {
    const fixture = TestBed.createComponent(ChangePasswordComponent);
    fixture.componentInstance.formModel = {
      currentPassword: 'wrong-password',
      newPassword: 'new-password',
      confirmNewPassword: 'new-password'
    };
    fixture.detectChanges();
    fixture.componentInstance.submit();
    httpTesting.expectOne('http://localhost:5139/api/auth/change-password').flush(
      { message: 'Your current password is incorrect.' },
      { status: 400, statusText: 'Bad Request' }
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Your current password is incorrect.');
    expect(fixture.componentInstance.formModel.currentPassword).toBe('wrong-password');
  });
});
