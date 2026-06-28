import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable, retry, timer } from 'rxjs';

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly apiUrl = '/api';

  constructor(private readonly http: HttpClient) {}

  /** GET single resource or custom endpoint */
  get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/${path}`, { params });
  }

  /**
   * GET paginated list — handles both direct arrays and Laravel paginator.
   * Supports optional mapping function to normalize API field names.
   */
  getList<T>(path: string, params?: HttpParams, mapFn?: (item: Record<string, unknown>) => T): Observable<T[]> {
    return this.http.get<PaginatedResponse<Record<string, unknown>> | Record<string, unknown>[]>(
      `${this.apiUrl}/${path}`, { params }
    ).pipe(
      map((res) => {
        let items: Record<string, unknown>[];
        if (Array.isArray(res)) {
          items = res;
        } else if (Array.isArray((res as PaginatedResponse<Record<string, unknown>>).data)) {
          items = (res as PaginatedResponse<Record<string, unknown>>).data;
        } else {
          items = [];
        }
        return mapFn ? items.map(mapFn) : (items as unknown as T[]);
      })
    );
  }

  /** GET by ID */
  getById<T>(path: string, id: number | string): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/${path}/${id}`);
  }

  /** POST — create */
  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.apiUrl}/${path}`, body);
  }

  /** PUT — replace */
  put<T>(path: string, id?: number | string | null, body?: unknown): Observable<T> {
    const url = id != null ? `${this.apiUrl}/${path}/${id}` : `${this.apiUrl}/${path}`;
    return this.http.put<T>(url, body ?? {});
  }

  /** PATCH — partial update */
  patch<T>(path: string, id?: number | string | null, body?: unknown): Observable<T> {
    const url = id != null ? `${this.apiUrl}/${path}/${id}` : `${this.apiUrl}/${path}`;
    return this.http.patch<T>(url, body ?? {});
  }

  /** DELETE */
  delete<T = void>(path: string, id?: number | string): Observable<T> {
    const url = id !== undefined ? `${this.apiUrl}/${path}/${id}` : `${this.apiUrl}/${path}`;
    return this.http.delete<T>(url);
  }

  /** POST to a sub-action endpoint e.g. /prescripteur/hospitalisations/5/sortie */
  action<T>(path: string, id: number | string, action: string, body?: unknown): Observable<T> {
    return this.http.post<T>(`${this.apiUrl}/${path}/${id}/${action}`, body ?? {});
  }

  /** GET as Blob for file downloads (PDF, images, etc.) */
  downloadBlob(path: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${path}`, {
      responseType: 'blob',
      headers: new HttpHeaders({ 'Accept': 'application/pdf' }),
    });
  }
}
