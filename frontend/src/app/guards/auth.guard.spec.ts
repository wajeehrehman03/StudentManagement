import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()]
    });
  });

  afterEach(() => {
    localStorage.removeItem('sms_auth_session');
  });

  it.each(['Viewer', 'Admin', 'SuperAdmin'] as const)('allows logged-in %s users', (role) => {
    localStorage.setItem('sms_auth_session', JSON.stringify({
      token: 'test-jwt-token',
      fullName: 'Test User',
      email: 'user@example.com',
      role
    }));

    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() =>
      authGuard(router.routerState.snapshot.root, router.routerState.snapshot)
    );
    expect(result).toBe(true);
  });

  it('redirects guests to login', () => {
    localStorage.removeItem('sms_auth_session');
    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() =>
      authGuard(router.routerState.snapshot.root, router.routerState.snapshot)
    );

    expect(result).not.toBe(true);
    if (result !== true) {
      expect(result.toString()).toBe('/login?prompt=login');
    }
  });
});
