import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse, PaginatedResult, AuditLog, AuditMeta } from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/audit`;

  getLogs(page = 1, pageSize = 20, search = '', action = '', entity = ''): Observable<PaginatedResult<AuditLog>> {
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize);
    if (search) params = params.set('search', search);
    if (action) params = params.set('action', action);
    if (entity) params = params.set('entity', entity);
    return this.http.get<ApiResponse<PaginatedResult<AuditLog>>>(this.base, { params })
      .pipe(map(r => r.data));
  }

  getMeta(): Observable<AuditMeta> {
    return this.http.get<ApiResponse<AuditMeta>>(`${this.base}/meta`)
      .pipe(map(r => r.data));
  }
}