import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AppUser, UpdateRoleRequest, ApiResponse } from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/user`;

  // GET /api/user → { success, data: UserResponseDto[] }
  getAll(): Observable<AppUser[]> {
    return this.http.get<ApiResponse<AppUser[]>>(this.base)
      .pipe(map(r => r.data));
  }

  // PATCH /api/user/{id}/role → { success, data: UserResponseDto }
  // Backend UpdateUserRoleDto: { role: string }
  updateRole(id: number, req: UpdateRoleRequest): Observable<AppUser> {
    return this.http.patch<ApiResponse<AppUser>>(`${this.base}/${id}/role`, req)
      .pipe(map(r => r.data));
  }

  // DELETE /api/user/{id} → { success, message }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
