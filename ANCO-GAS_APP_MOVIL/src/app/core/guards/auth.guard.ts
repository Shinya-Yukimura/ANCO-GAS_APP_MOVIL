import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const session = authService.session$.getValue();

  if (session) {
    return true;
  }

  console.warn('[AuthGuard] Acceso denegado. Redirigiendo a /login');
  return router.createUrlTree(['/login']);
};