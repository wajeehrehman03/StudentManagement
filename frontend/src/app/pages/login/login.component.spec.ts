import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from '../../core/toast.service';
import { AuthService } from '../../services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  afterEach(() => {
    localStorage.removeItem('sms_auth_session');
  });

  it('shows a success toast and navigates after a permitted login', async () => {
    const authService = {
      login: vi.fn(() => of({
        token: 'test-token',
        fullName: 'Test Admin',
        email: 'admin@example.com',
        role: 'Admin' as const
      })),
      userRole: vi.fn(() => 'Admin' as const)
    };
    const toastService = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: ToastService, useValue: toastService }
      ]
    }).compileComponents();

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    fixture.componentInstance.loginModel = {
      email: 'admin@example.com',
      password: 'valid-password'
    };
    fixture.componentInstance.submitLogin();

    expect(toastService.success).toHaveBeenCalledWith(
      'Logged in successfully',
      'Welcome to your workspace.'
    );
    expect(navigate).toHaveBeenCalledWith(['/portal']);
  });
});
