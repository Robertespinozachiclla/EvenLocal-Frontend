import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ResponseGeneric } from '../api/models/models';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const isAuthEndpoint =
    req.url.includes('/usuario/login') || req.url.includes('/usuario/registrar');

  let authReq = req;
  if (!isAuthEndpoint && authService.token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${authService.token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isAuthEndpoint) {
        authService.logout(false);
      }

      const body = error.error as Partial<ResponseGeneric> | string | null;
      let messages: string[] = [];

      if (body && typeof body === 'object' && Array.isArray(body.listMessage) && body.listMessage.length > 0) {
        messages = body.listMessage;
      } else if (typeof body === 'string' && body.trim().length > 0) {
        messages = [body];
      } else if (error.status === 0) {
        messages = ['No se pudo conectar con el servidor backend. Verifica que Spring Boot esté activo.'];
      } else {
        messages = [error.message || 'Ocurrió un error inesperado en la solicitud.'];
      }

      return throwError(() => ({
        status: error.status,
        messages,
        raw: error
      }));
    })
  );
};