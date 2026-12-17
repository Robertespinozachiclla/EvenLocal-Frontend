import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const anonymousGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated) {
    return true;
  }

  if (authService.isAdmin || authService.isPropietario) {
    return router.createUrlTree(['/panel']);
  }

  return router.createUrlTree(['/']);
};
