import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * JWT Interceptor — Attaches Bearer token to all API requests.
 * 401 handling is delegated to errorInterceptor to avoid duplication.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  // Set headers for JSON API requests
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  // Add Content-Type for POST/PUT/PATCH requests with body
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
    headers['Content-Type'] = 'application/json';
  }

  let clonedReq = req.clone({ setHeaders: headers });

  if (token) {
    clonedReq = clonedReq.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(clonedReq);
};
