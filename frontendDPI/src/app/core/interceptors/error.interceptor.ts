import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';

/**
 * Error Interceptor — Handles all HTTP errors centrally.
 * Fixes: was removing 'token' key instead of 'access_token' key.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const notification = inject(NotificationService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Ignore errors on logout
      if (req.url.includes('auth/logout')) {
        return throwError(() => error);
      }

      // Skip error handling for blob downloads (PDF, files)
      if (req.responseType === 'blob') {
        return throwError(() => error);
      }

      // Timeout error from timeout interceptor
      if (error && (error as any).name === 'TimeoutError') {
        notification.show('Délai dépassé', 'Le serveur met trop de temps à répondre', 'warning');
        return throwError(() => error);
      }

      // Network errors — no response from server
      if (error.status === 0) {
        notification.show('Erreur réseau', 'Vérifiez votre connexion internet ou que le serveur est démarré', 'error');
        return throwError(() => error);
      }

      const isAuthEndpoint = req.url.includes('auth/login')
        || req.url.includes('auth/register')
        || req.url.includes('auth/forgot-password')
        || req.url.includes('auth/reset-password');

      switch (error.status) {
        case 401:
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
          if (!isAuthEndpoint) {
            router.navigate(['/auth/login']);
            notification.show('Session expirée', 'Veuillez vous reconnecter', 'warning');
          }
          break;

        case 403:
          notification.show('Accès refusé', 'Vous n\'avez pas les permissions nécessaires', 'error');
          break;

        case 404:
          notification.show('Introuvable', 'La ressource demandée n\'existe pas', 'warning');
          break;

        case 409:
          notification.show('Conflit', error.error?.message || 'Cette ressource existe déjà', 'warning');
          break;

        case 422: {
          if (error.error?.errors) {
            const messages = Object.values(error.error.errors).flat() as string[];
            messages.slice(0, 3).forEach(msg => {
              notification.show('Erreur de validation', msg as string, 'warning');
            });
          } else if (error.error?.message) {
            notification.show('Erreur de validation', error.error.message, 'warning');
          }
          break;
        }

        case 429:
          notification.show('Trop de requêtes', 'Veuillez patienter avant de réessayer', 'warning');
          break;

        case 500:
          notification.show('Erreur serveur', 'Une erreur interne est survenue. Contactez l\'administrateur.', 'error');
          break;

        default:
          notification.show('Erreur', error.error?.message || error.message || 'Une erreur est survenue', 'error');
      }

      return throwError(() => error);
    })
  );
};
