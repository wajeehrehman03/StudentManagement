import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const portalGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/login'], {
      queryParams: { prompt: 'login' }
    });
  }

  if (!authService.canAccessPortal()) {
    return router.createUrlTree(['/login'], {
      queryParams: { denied: 'viewer' }
    });
  }

  return true;
};
