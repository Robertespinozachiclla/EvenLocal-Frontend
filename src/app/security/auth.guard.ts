import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { EnumRole } from '../api/models/models';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url }
    });
  }

  const requiredRoles = route.data?.['roles'] as EnumRole[] | undefined;
  if (requiredRoles && requiredRoles.length > 0 && !authService.hasRole(...requiredRoles)) {
    return router.createUrlTree(['/']);
  }

  return true;
};