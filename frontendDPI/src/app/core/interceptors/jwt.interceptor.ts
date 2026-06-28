import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * JWT Interceptor — Attaches Bearer token to API requests.
 * Skips auth endpoints (login, register) to avoid 401 redirect loops.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  const headers: Record<string, string> = {};

  if (!req.headers.has('Accept')) {
    headers['Accept'] = 'application/json';
  }

  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
    headers['Content-Type'] = 'application/json';
  }

  let clonedReq = req.clone({ setHeaders: headers });

  const isAuthEndpoint = req.url.includes('auth/login')
    || req.url.includes('auth/register')
    || req.url.includes('auth/forgot-password')
    || req.url.includes('auth/reset-password');

  if (!isAuthEndpoint) {
    const token = authService.getToken();
    if (token) {
      clonedReq = clonedReq.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      });
    }
  }

  return next(clonedReq);
};
