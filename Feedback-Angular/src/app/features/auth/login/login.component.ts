import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-950 via-surface-900 to-surface-800 p-4">
      <div class="w-full max-w-md">
        <!-- Logo -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 shadow-lg mb-4">
            <svg class="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h1 class="text-2xl font-semibold text-white">SurveyFlow</h1>
          <p class="text-surface-400 text-sm mt-1">Sign in to your account</p>
        </div>

        <!-- Card -->
        <div class="card p-8 shadow-modal">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div>
              <label class="label" for="username">Username</label>
              <input
                id="username"
                type="text"
                formControlName="username"
                class="input"
                [class.input-error]="isInvalid('username')"
                placeholder="Enter your username"
                autocomplete="username"
              />
              @if (isInvalid('username')) {
                <p class="text-xs text-red-500 mt-1">Username is required.</p>
              }
            </div>

            <div>
              <label class="label" for="password">Password</label>
              <div class="relative">
                <input
                  id="password"
                  [type]="showPwd() ? 'text' : 'password'"
                  formControlName="password"
                  class="input pr-10"
                  [class.input-error]="isInvalid('password')"
                  placeholder="••••••••"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  (click)="showPwd.set(!showPwd())"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                >
                  {{ showPwd() ? '🙈' : '👁️' }}
                </button>
              </div>
              @if (isInvalid('password')) {
                <p class="text-xs text-red-500 mt-1">Password is required.</p>
              }
            </div>

            <button
              type="submit"
              class="btn-primary w-full py-2.5"
              [disabled]="loading()"
            >
              @if (loading()) {
                <span class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Signing in...
              } @else {
                Sign In
              }
            </button>
          </form>

          <p class="text-center text-sm text-surface-500 mt-5">
            Don't have an account?
            <a [routerLink]="['/auth/register']" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}" class="text-brand-600 font-medium hover:text-brand-700">Create one</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly showPwd = signal(false);
  readonly returnUrl = signal<string | null>(null);

  constructor() {
    this.returnUrl.set(this.route.snapshot.queryParamMap.get('returnUrl'));
  }

  readonly form = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });

  isInvalid(field: string): boolean {
    const ctrl = this.form.get(field);
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { username, password } = this.form.value;
    this.auth.login({ username: username!, password: password! }).subscribe({
      next: () => {
        this.toast.success('Welcome back!');
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: () => this.loading.set(false),
      complete: () => this.loading.set(false)
    });
  }
}