import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface AuthUser {
  idUser: number;
  nom: string;
  prenom: string;
  role: string;
}

export interface AuthResponse {
  access_token: string;
  user: AuthUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = '/api/auth';

  constructor(private readonly http: HttpClient) {}

  register(data: {
    nom: string;
    prenom: string;
    sexe: string;
    role: string;
    telephone: string;
    email: string;
    password: string;
    password_confirmation: string;
    lieuNaissance?: string;
    dateNaissance?: string;
    specialite?: string;
    idService?: number;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data).pipe(
      tap((response) => {
        if (!this.canUseStorage()) return;
        localStorage.setItem('access_token', response.access_token);
        localStorage.setItem('user', JSON.stringify(response.user));
      })
    );
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => {
        if (!this.canUseStorage()) {
          return;
        }

        localStorage.setItem('access_token', response.access_token);
        localStorage.setItem('user', JSON.stringify(response.user));
      })
    );
  }

  logout(): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/logout`, {}).pipe(
      tap({
        next: () => this.clearSession(),
        error: () => this.clearSession(),
      })
    );
  }

  private clearSession(): void {
    if (!this.canUseStorage()) return;
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
  }

  getToken(): string | null {
    if (!this.canUseStorage()) {
      return null;
    }

    return localStorage.getItem('access_token');
  }

  getCurrentUser(): AuthUser | null {
    if (!this.canUseStorage()) {
      return null;
    }

    const user = localStorage.getItem('user');

    return user ? (JSON.parse(user) as AuthUser) : null;
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  getUserRole(): string {
    return this.getCurrentUser()?.role ?? '';
  }

  private canUseStorage(): boolean {
    return typeof globalThis.localStorage !== 'undefined';
  }
}
