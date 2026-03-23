import { Component, inject, signal, OnInit, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { SurveyService } from '../../../core/services/survey.service';
import { ToastService } from '../../../core/services/toast.service';
import { Survey } from '../../../shared/models';

@Component({
  selector: 'app-survey-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="max-w-2xl mx-auto slide-up">
      <!-- Breadcrumb -->
      <div class="flex items-center gap-2 text-sm text-surface-400 mb-6">
        <a routerLink="/surveys" class="hover:text-surface-700">Surveys</a>
        <span>›</span>
        <span class="text-surface-700">{{ isEdit() ? 'Edit Survey' : 'New Survey' }}</span>
      </div>

      <div class="card p-8">
        <h1 class="text-xl font-semibold text-surface-900 mb-6">
          {{ isEdit() ? 'Edit Survey' : 'Create New Survey' }}
        </h1>

        @if (loadingData()) {
          <div class="space-y-4">
            @for (i of [1,2,3,4]; track i) {
              <div class="skeleton h-12 rounded-xl"></div>
            }
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-6">
            <div>
              <label class="label">Title <span class="text-red-500">*</span></label>
              <input
                type="text"
                formControlName="title"
                class="input"
                [class.input-error]="isInvalid('title')"
                placeholder="e.g. Customer Satisfaction Survey"
              />
              @if (isInvalid('title')) {
                <p class="text-xs text-red-500 mt-1">Title is required.</p>
              }
            </div>

            <div>
              <label class="label">Description</label>
              <textarea
                formControlName="description"
                rows="3"
                class="input resize-none"
                placeholder="Brief description of this survey..."
              ></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="label">Start Date</label>
                <input type="datetime-local" formControlName="startDate" class="input" />
              </div>
              <div>
                <label class="label">End Date</label>
                <input type="datetime-local" formControlName="endDate" class="input" />
              </div>
            </div>

            <div class="flex items-center gap-3 p-4 bg-surface-50 rounded-xl">
              <input
                id="allowAnonymous"
                type="checkbox"
                formControlName="allowAnonymous"
                class="w-4 h-4 rounded text-brand-600 border-surface-300 focus:ring-brand-500"
              />
              <label for="allowAnonymous" class="text-sm text-surface-700 cursor-pointer">
                <span class="font-medium">Allow Anonymous Responses</span>
                <span class="block text-xs text-surface-400 mt-0.5">Respondents can submit without logging in</span>
              </label>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                type="submit"
                class="btn-primary"
                [disabled]="loading()"
              >
                @if (loading()) {
                  <span class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                }
                {{ isEdit() ? 'Save Changes' : 'Create Survey' }}
              </button>
              <a routerLink="/surveys" class="btn-secondary">Cancel</a>
            </div>
          </form>
        }
      </div>
    </div>
  `
})
export class SurveyDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly surveyService = inject(SurveyService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly id = input<string>('');
  readonly loading = signal(false);
  readonly loadingData = signal(false);
  readonly isEdit = signal(false);

  readonly form = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    allowAnonymous: [false],
    startDate: [''],
    endDate: ['']
  });

  ngOnInit(): void {
    const idVal = this.id();
    if (idVal) {
      this.isEdit.set(true);
      this.loadSurvey(Number(idVal));
    }
  }

  private loadSurvey(id: number): void {
    this.loadingData.set(true);
    this.surveyService.getById(id).subscribe({
      next: (survey) => {
        this.form.patchValue({
          title: survey.title,
          description: survey.description,
          allowAnonymous: survey.allowAnonymous,
          startDate: survey.startDate ? this.toLocalDatetime(survey.startDate) : '',
          endDate: survey.endDate ? this.toLocalDatetime(survey.endDate) : ''
        });
        this.loadingData.set(false);
      },
      error: () => {
        this.loadingData.set(false);
        this.router.navigate(['/surveys']);
      }
    });
  }

  private toLocalDatetime(iso: string): string {
    const d = new Date(iso);
    return d.toISOString().slice(0, 16);
  }

  isInvalid(field: string): boolean {
    const ctrl = this.form.get(field);
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { title, description, allowAnonymous, startDate, endDate } = this.form.value;
    const payload = {
      title: title!,
      description: description ?? '',
      allowAnonymous: !!allowAnonymous,
      startDate: startDate || undefined,
      endDate: endDate || undefined
    };

    this.loading.set(true);
    const req$ = this.isEdit()
      ? this.surveyService.update(Number(this.id()), payload)
      : this.surveyService.create(payload);

    req$.subscribe({
      next: (survey) => {
        const msg = this.isEdit() ? 'Survey updated.' : 'Survey created!';
        this.toast.success(msg);
        if (!this.isEdit()) {
          this.router.navigate(['/surveys', survey.id, 'builder']);
        } else {
          this.router.navigate(['/surveys']);
        }
      },
      error: () => this.loading.set(false),
      complete: () => this.loading.set(false)
    });
  }
}
