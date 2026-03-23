import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { AuthUser, LoginRequest, RegisterRequest, AuthResponse, ApiResponse } from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly TOKEN_KEY = 'fsm_token';

  // ─── Signals ──────────────────────────────────────────
  private readonly _user = signal<AuthUser | null>(null);

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._user());
  readonly isAdmin = computed(() => this._user()?.role === 'Admin');
  readonly isCreator = computed(() => this._user()?.role === 'Creator');

  constructor() {
    this.initFromStorage();
  }

  // ─── Init from localStorage ────────────────────────────
  private initFromStorage(): void {
    const token = localStorage.getItem(this.TOKEN_KEY);
    if (token) {
      const user = this.decodeToken(token);
      if (user && !this.isTokenExpired(user.exp)) {
        this._user.set(user);
      } else {
        this.clearStorage();
      }
    }
  }

  // ─── JWT Decode ────────────────────────────────────────
  // Backend uses ClaimTypes which map to long URN strings
  private decodeToken(token: string): AuthUser | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));

      // .NET ClaimTypes.NameIdentifier
      const userId = parseInt(
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
        payload['nameid'] || payload['sub'] || '0'
      );
      // .NET ClaimTypes.Name
      const username =
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
        payload['unique_name'] || payload['name'] || '';
      // .NET ClaimTypes.Email
      const email =
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ||
        payload['email'] || '';
      // .NET ClaimTypes.Role
      const role =
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
        payload['role'] || 'Creator';

      return { userId, username, email, role, exp: payload['exp'] || 0 };
    } catch {
      return null;
    }
  }

  private isTokenExpired(exp: number): boolean {
    return Date.now() / 1000 > exp;
  }

  private clearStorage(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  // ─── API Methods ───────────────────────────────────────
  // Backend returns: { success: true, data: { token: "..." } }
  login(req: LoginRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(
      `${environment.apiUrl}/auth/login`, req
    ).pipe(
      map(res => res.data),
      tap(data => {
        localStorage.setItem(this.TOKEN_KEY, data.token);
        const user = this.decodeToken(data.token);
        if (user) this._user.set(user);
      })
    );
  }

  register(req: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(
      `${environment.apiUrl}/auth/register`, req
    ).pipe(
      map(res => res.data),
      tap(data => {
        localStorage.setItem(this.TOKEN_KEY, data.token);
        const user = this.decodeToken(data.token);
        if (user) this._user.set(user);
      })
    );
  }

  logout(): void {
    this.clearStorage();
    this._user.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  checkTokenExpiry(): void {
    const user = this._user();
    if (user && this.isTokenExpired(user.exp)) {
      this.logout();
    }
  }
}
