import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-950 via-surface-900 to-surface-800 p-4">
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 shadow-lg mb-4">
            <svg class="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h1 class="text-2xl font-semibold text-white">Create Account</h1>
          <p class="text-surface-400 text-sm mt-1">Join SurveyFlow as a Creator</p>
        </div>

        <div class="card p-8 shadow-modal">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div>
              <label class="label">Username</label>
              <input
                type="text"
                formControlName="username"
                class="input"
                [class.input-error]="isInvalid('username')"
                placeholder="johndoe"
                autocomplete="username"
              />
              @if (isInvalid('username')) {
                <p class="text-xs text-red-500 mt-1">Username is required (min 3 chars).</p>
              }
            </div>

            <div>
              <label class="label">Email</label>
              <input
                type="email"
                formControlName="email"
                class="input"
                [class.input-error]="isInvalid('email')"
                placeholder="you@example.com"
                autocomplete="email"
              />
              @if (isInvalid('email')) {
                <p class="text-xs text-red-500 mt-1">Valid email is required.</p>
              }
            </div>

            <div>
              <label class="label">Password</label>
              <div class="relative">
                <input
                  [type]="showPwd() ? 'text' : 'password'"
                  formControlName="password"
                  class="input pr-10"
                  [class.input-error]="isInvalid('password')"
                  placeholder="Min. 6 characters"
                  autocomplete="new-password"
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
                <p class="text-xs text-red-500 mt-1">Password must be at least 6 characters.</p>
              }
            </div>

            <button
              type="submit"
              class="btn-primary w-full py-2.5"
              [disabled]="loading()"
            >
              @if (loading()) {
                <span class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Creating account...
              } @else {
                Create Account
              }
            </button>
          </form>

          <p class="text-center text-sm text-surface-500 mt-5">
            Already have an account?
            <a [routerLink]="['/auth/login']" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}" class="text-brand-600 font-medium hover:text-brand-700">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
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
    username: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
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
    const { username, email, password } = this.form.value;
    this.auth.register({ username: username!, email: email!, password: password! }).subscribe({
      next: () => {
        this.toast.success('Account created! Welcome to SurveyFlow.');
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: () => this.loading.set(false),
      complete: () => this.loading.set(false)
    });
  }
}