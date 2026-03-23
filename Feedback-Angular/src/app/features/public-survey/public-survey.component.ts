import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SurveyService } from '../../core/services/survey.service';
import { ResponseService } from '../../core/services/response.service';
import { AuthService } from '../../core/services/auth.service';
import { PublicSurvey, PublicQuestion, SubmitResponseRequest } from '../../shared/models';

@Component({
  selector: 'app-public-survey',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-brand-950 via-surface-900 to-surface-800 py-10 px-4">
      @if (loading()) {
        <div class="max-w-2xl mx-auto text-center py-20 text-white">
          <div class="inline-block w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin mb-4"></div>
          <p>Loading survey…</p>
        </div>
      } @else if (error()) {
        <div class="max-w-md mx-auto text-center py-20">
          <div class="card p-8">
            <div class="text-4xl mb-4">⚠️</div>
            <h2 class="text-lg font-semibold text-surface-900 mb-2">Survey Unavailable</h2>
            <p class="text-surface-500 text-sm">{{ errorMessage() }}</p>
          </div>
        </div>
      } @else if (alreadySubmitted()) {
        <div class="max-w-md mx-auto text-center py-20">
          <div class="card p-10 slide-up">
            <div class="text-5xl mb-4">🔒</div>
            <h2 class="text-xl font-semibold text-surface-900 mb-2">Already Submitted</h2>
            <p class="text-surface-500 text-sm">You have already submitted a response for this survey.</p>
          </div>
        </div>
      } @else if (submitted()) {
        <div class="max-w-md mx-auto text-center py-20">
          <div class="card p-10 slide-up">
            <div class="text-5xl mb-4">✅</div>
            <h2 class="text-xl font-semibold text-surface-900 mb-2">Thanks for your response!</h2>
            <p class="text-surface-500 text-sm">Your feedback has been recorded.</p>
          </div>
        </div>
      } @else if (survey()) {
        <div class="max-w-2xl mx-auto space-y-6 slide-up">
          <!-- Survey Header -->
          <div class="card p-8">
            <h1 class="text-2xl font-semibold text-surface-900">{{ survey()!.title }}</h1>
            @if (survey()!.description) {
              <p class="text-surface-500 mt-2">{{ survey()!.description }}</p>
            }
            <!-- Progress bar -->
            <div class="mt-5">
              <div class="flex justify-between text-xs text-surface-400 mb-1.5">
                <span>Progress</span>
                <span>{{ currentQuestion() + 1 }} / {{ survey()!.questions.length }}</span>
              </div>
              <div class="h-1.5 bg-surface-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-brand-500 rounded-full transition-all duration-500"
                  [style.width.%]="progressPercent()"
                ></div>
              </div>
            </div>
          </div>

          <!-- Current Question -->
          <form [formGroup]="responseForm" (ngSubmit)="submit()">
            @let q = survey()!.questions[currentQuestion()];
            <div class="card p-8 fade-in">
              <div class="flex items-center gap-2 mb-4">
                <span class="text-xs font-bold text-surface-400 bg-surface-100 px-2 py-0.5 rounded-lg">Q{{ currentQuestion() + 1 }}</span>
                @if (q.isRequired) {
                  <span class="text-red-400 text-xs">Required</span>
                }
              </div>
              <p class="text-base font-semibold text-surface-900 mb-5">{{ q.text }}</p>

              @if (q.type === 'ShortText') {
                <input type="text" class="input" [formControlName]="'q_' + q.id" placeholder="Your answer..." />
              }
              @if (q.type === 'LongText') {
                <textarea class="input resize-none" rows="4" [formControlName]="'q_' + q.id" placeholder="Your answer..."></textarea>
              }
              @if (q.type === 'SingleChoice') {
                <div class="space-y-2">
                  @for (opt of q.options; track opt.id) {
                    <label class="flex items-center gap-3 p-3 rounded-xl border border-surface-200 hover:border-brand-300 hover:bg-brand-50 cursor-pointer transition-all">
                      <input type="radio" [formControlName]="'q_' + q.id" [value]="opt.id" class="text-brand-600" />
                      <span class="text-sm text-surface-700">{{ opt.text }}</span>
                    </label>
                  }
                </div>
              }
              @if (q.type === 'MultipleChoice') {
                <div class="space-y-2">
                  @for (opt of q.options; track opt.id) {
                    <label class="flex items-center gap-3 p-3 rounded-xl border border-surface-200 hover:border-brand-300 hover:bg-brand-50 cursor-pointer transition-all">
                      <input type="checkbox" [checked]="isChecked(q.id, opt.id)" (change)="toggleCheckbox(q.id, opt.id)" class="rounded text-brand-600" />
                      <span class="text-sm text-surface-700">{{ opt.text }}</span>
                    </label>
                  }
                </div>
              }
              @if (q.type === 'RatingScale') {
                <div class="flex gap-2 flex-wrap">
                  @for (star of [1,2,3,4,5]; track star) {
                    <button type="button" (click)="setRating(q.id, star)"
                      class="w-12 h-12 rounded-xl border-2 text-lg font-semibold transition-all"
                      [class]="getRatingClass(q.id, star)">{{ star }}</button>
                  }
                </div>
              }

              @if (showErrors() && !isAnswered(q)) {
                <p class="text-xs text-red-500 mt-2">This question is required.</p>
              }
            </div>

            <!-- Navigation -->
            <div class="flex items-center gap-3 justify-between">
              @if (currentQuestion() > 0) {
                <button type="button" (click)="prevQuestion()" class="btn-secondary">← Back</button>
              } @else { <div></div> }

              @if (currentQuestion() < survey()!.questions.length - 1) {
                <button type="button" (click)="nextQuestion()" class="btn-primary">Next →</button>
              } @else {
                <button type="submit" class="btn-primary" [disabled]="submitting()">
                  @if (submitting()) {
                    <span class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  }
                  Submit Response
                </button>
              }
            </div>
          </form>
        </div>
      }
    </div>
  `
})
export class PublicSurveyComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly surveyService = inject(SurveyService);
  private readonly responseService = inject(ResponseService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly alreadySubmitted = signal(false);
  readonly error = signal(false);
  readonly errorMessage = signal('');
  readonly survey = signal<PublicSurvey | null>(null);
  readonly currentQuestion = signal(0);
  readonly showErrors = signal(false);

  readonly responseForm: FormGroup = this.fb.group({});
  private checkboxAnswers = new Map<number, Set<number>>();
  private ratingAnswers = new Map<number, number>();

  // localStorage key scoped to user + survey version
  private submissionKey(versionId: number): string {
    const userId = this.authService.user()?.userId ?? 'anon';
    return `survey_submitted_${userId}_${versionId}`;
  }

  private markSubmitted(versionId: number): void {
    localStorage.setItem(this.submissionKey(versionId), '1');
  }

  private hasSubmitted(versionId: number): boolean {
    return !!localStorage.getItem(this.submissionKey(versionId));
  }

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('publicToken')!;
    this.surveyService.getPublic(token).subscribe({
      next: (s) => {
        // 🔒 Authenticated survey — redirect to login if not logged in
        if (!s.allowAnonymous && !this.authService.isAuthenticated()) {
          this.router.navigate(['/auth/login'], {
            queryParams: { returnUrl: `/survey/${token}/respond` }
          });
          return;
        }
        // ✅ Already submitted — show duplicate screen immediately on load/refresh
        if (this.hasSubmitted(s.versionId)) {
          this.alreadySubmitted.set(true);
          this.loading.set(false);
          return;
        }
        this.survey.set(s);
        this.buildForm(s);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(true);
        const body = err.error;
        const msg = body?.message || '';
        if (msg === 'SURVEY_NOT_PUBLISHED') this.errorMessage.set('This survey is not published yet.');
        else if (msg === 'SURVEY_CLOSED') this.errorMessage.set('This survey is closed.');
        else if (msg === 'SURVEY_NOT_STARTED') this.errorMessage.set('This survey has not started yet.');
        else if (msg === 'SURVEY_EXPIRED') this.errorMessage.set('This survey has expired.');
        else if (err.status === 404) this.errorMessage.set('Survey not found.');
        else this.errorMessage.set('Unable to load survey.');
      }
    });
  }

  private buildForm(s: PublicSurvey): void {
    s.questions.forEach(q => {
      if (q.type !== 'MultipleChoice' && q.type !== 'RatingScale') {
        this.responseForm.addControl(
          'q_' + q.id,
          this.fb.control('', q.isRequired ? Validators.required : null)
        );
      }
      if (q.type === 'MultipleChoice') {
        this.checkboxAnswers.set(q.id, new Set());
      }
    });
  }

  progressPercent(): number {
    const total = this.survey()?.questions.length ?? 1;
    return ((this.currentQuestion() + 1) / total) * 100;
  }

  isChecked(qId: number, optId: number): boolean {
    return this.checkboxAnswers.get(qId)?.has(optId) ?? false;
  }

  toggleCheckbox(qId: number, optId: number): void {
    const set = this.checkboxAnswers.get(qId) ?? new Set<number>();
    if (set.has(optId)) set.delete(optId); else set.add(optId);
    this.checkboxAnswers.set(qId, set);
  }

  setRating(qId: number, value: number): void {
    this.ratingAnswers.set(qId, value);
  }

  getRatingClass(qId: number, value: number): string {
    const selected = this.ratingAnswers.get(qId) ?? 0;
    return selected >= value
      ? 'bg-brand-600 text-white border-brand-600'
      : 'bg-white text-surface-500 border-surface-200 hover:border-brand-400';
  }

  isAnswered(q: PublicQuestion): boolean {
    if (!q.isRequired) return true;
    if (q.type === 'MultipleChoice') return (this.checkboxAnswers.get(q.id)?.size ?? 0) > 0;
    if (q.type === 'RatingScale') return this.ratingAnswers.has(q.id);
    return !!this.responseForm.get('q_' + q.id)?.value;
  }

  nextQuestion(): void {
    const q = this.survey()!.questions[this.currentQuestion()];
    if (!this.isAnswered(q)) { this.showErrors.set(true); return; }
    this.showErrors.set(false);
    this.currentQuestion.update(n => n + 1);
  }

  prevQuestion(): void {
    this.showErrors.set(false);
    this.currentQuestion.update(n => n - 1);
  }

  submit(): void {
    const s = this.survey()!;
    const invalid = s.questions.find(q => !this.isAnswered(q));
    if (invalid) { this.showErrors.set(true); return; }

    const answers = s.questions.map(q => {
      if (q.type === 'MultipleChoice') {
        return { questionId: q.id, selectedOptionIds: [...(this.checkboxAnswers.get(q.id) ?? [])] };
      }
      if (q.type === 'RatingScale') {
        return { questionId: q.id, ratingValue: this.ratingAnswers.get(q.id) };
      }
      if (q.type === 'SingleChoice') {
        const val = this.responseForm.get('q_' + q.id)?.value;
        return { questionId: q.id, selectedOptionId: val ? Number(val) : undefined };
      }
      return { questionId: q.id, textValue: this.responseForm.get('q_' + q.id)?.value };
    });

    const payload: SubmitResponseRequest = {
      surveyVersionId: s.versionId,
      answers
    };

    const token = this.route.snapshot.paramMap.get('publicToken')!;
    this.submitting.set(true);
    this.responseService.submit(token, payload).subscribe({
      next: () => {
        this.markSubmitted(s.versionId);   // 💾 persist so refresh shows duplicate screen
        this.submitted.set(true);
        this.submitting.set(false);
      },
      error: (err) => {
        // 409 = backend duplicate check (e.g. localStorage was cleared)
        if (err.status === 409) {
          this.markSubmitted(s.versionId); // re-stamp so next refresh works too
          this.alreadySubmitted.set(true);
        }
        this.submitting.set(false);
      }
    });
  }
}