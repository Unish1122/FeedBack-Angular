import { Component, inject, signal, OnInit, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormArray, Validators, FormGroup } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { SurveyService } from '../../../core/services/survey.service';
import { QuestionService } from '../../../core/services/question.service';
import { ToastService } from '../../../core/services/toast.service';
import { Survey, Question, SurveyListItem } from '../../../shared/models';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

const QUESTION_TYPES = [
  { value: 'ShortText',      label: 'Short Text',      icon: '📝' },
  { value: 'LongText',       label: 'Long Text',       icon: '📄' },
  { value: 'SingleChoice',   label: 'Single Choice',   icon: '⚪' },
  { value: 'MultipleChoice', label: 'Multiple Choice', icon: '☑️' },
  { value: 'RatingScale',    label: 'Rating Scale',    icon: '⭐' }
];

@Component({
  selector: 'app-survey-builder',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, EmptyStateComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-4 pb-28 slide-up">
      <!-- Header -->
      <div class="flex items-center gap-3">
        <a routerLink="/surveys" class="btn-ghost btn-icon">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </a>
        <div>
          <h1 class="text-xl font-semibold text-surface-900">Survey Builder</h1>
          @if (survey()) {
            <p class="text-sm text-surface-500">{{ survey()!.title }}</p>
          }
        </div>
        <div class="ml-auto">
          @if (!isDraft()) {
            <span class="badge badge-active text-xs">Read-only — not Draft</span>
          }
        </div>
      </div>

      @if (loading()) {
        <div class="space-y-4">
          @for (i of [1,2,3]; track i) { <div class="skeleton h-32 rounded-2xl"></div> }
        </div>
      } @else {
        @if (questions().length === 0) {
          <div class="card">
            <app-empty-state type="questions" />
          </div>
        }

        <!-- Questions List -->
        <div class="space-y-3">
          @for (q of questions(); track q.id; let qi = $index) {
            <div class="card p-5 group">
              @if (editingId() === q.id) {
                <form [formGroup]="editFormGroup" (ngSubmit)="saveEdit(q.id)" class="space-y-4">
                  <div class="grid grid-cols-2 gap-3">
                    <div class="col-span-2">
                      <label class="label text-xs">Question Text</label>
                      <input type="text" formControlName="text" class="input text-sm" placeholder="Enter question..." />
                    </div>
                    <div>
                      <label class="label text-xs">Type</label>
                      <select formControlName="type" class="input text-sm" (change)="onEditTypeChange()">
                        @for (t of questionTypes; track t.value) {
                          <option [value]="t.value">{{ t.icon }} {{ t.label }}</option>
                        }
                      </select>
                    </div>
                    <div class="flex items-end pb-1">
                      <label class="flex items-center gap-2 text-sm cursor-pointer">
                        <input type="checkbox" formControlName="isRequired" class="rounded text-brand-600" />
                        Required
                      </label>
                    </div>
                  </div>

                  @if (isChoiceType(editFormGroup.get('type')?.value)) {
                    <div>
                      <label class="label text-xs">Options</label>
                      <div formArrayName="options" class="space-y-2">
                        @for (opt of editOptions.controls; track $index; let oi = $index) {
                          <div class="flex gap-2" [formGroupName]="oi">
                            <input type="text" formControlName="text" class="input text-sm flex-1" [placeholder]="'Option ' + (oi + 1)" />
                            <button type="button" (click)="removeEditOption(oi)" class="btn-ghost btn-icon btn-sm text-red-400">×</button>
                          </div>
                        }
                      </div>
                      <button type="button" (click)="addEditOption()" class="btn-secondary btn-sm mt-2">+ Add Option</button>
                    </div>
                  }

                  <div class="flex gap-2">
                    <button type="submit" [disabled]="editFormGroup.invalid || saving()" class="btn-primary btn-sm">
                      @if (saving()) { <span class="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> }
                      Save
                    </button>
                    <button type="button" (click)="cancelEdit()" class="btn-secondary btn-sm">Cancel</button>
                  </div>
                </form>
              } @else {
                <div class="flex items-start gap-3">
                  <div class="flex-1">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-xs font-semibold text-surface-400">Q{{ qi + 1 }}</span>
                      <span class="badge badge-draft text-xs">{{ q.type }}</span>
                      @if (q.isRequired) {
                        <span class="text-red-400 text-xs font-medium">Required</span>
                      }
                    </div>
                    <p class="text-sm font-medium text-surface-900">{{ q.text }}</p>
                    @if (q.options && q.options.length > 0) {
                      <div class="mt-2 space-y-1">
                        @for (opt of q.options; track opt.id) {
                          <div class="flex items-center gap-2 text-xs text-surface-500">
                            <span class="w-3 h-3 rounded-full border border-surface-300 flex-shrink-0"></span>
                            {{ opt.text }}
                          </div>
                        }
                      </div>
                    }
                  </div>
                  @if (isDraft()) {
                    <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button (click)="startEdit(q)" class="btn-ghost btn-icon btn-sm text-brand-600" title="Edit">✏️</button>
                      <button (click)="deleteQuestion(q)" class="btn-ghost btn-icon btn-sm text-red-500" title="Delete">🗑️</button>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Add Question Form -->
        @if (isDraft() && showAddForm()) {
          <div class="card p-5 border-2 border-brand-200">
            <h3 class="text-sm font-semibold text-surface-700 mb-4">Add Question</h3>
            <form [formGroup]="addFormGroup" (ngSubmit)="addQuestion()" class="space-y-4">
              <div class="grid grid-cols-2 gap-3">
                <div class="col-span-2">
                  <label class="label text-xs">Question Text</label>
                  <input type="text" formControlName="text" class="input text-sm" placeholder="e.g. How would you rate our service?" />
                </div>
                <div>
                  <label class="label text-xs">Type</label>
                  <select formControlName="type" class="input text-sm" (change)="onAddTypeChange()">
                    @for (t of questionTypes; track t.value) {
                      <option [value]="t.value">{{ t.icon }} {{ t.label }}</option>
                    }
                  </select>
                </div>
                <div class="flex items-end pb-1">
                  <label class="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" formControlName="isRequired" class="rounded text-brand-600" />
                    Required
                  </label>
                </div>
              </div>

              @if (isChoiceType(addFormGroup.get('type')?.value)) {
                <div>
                  <label class="label text-xs">Options</label>
                  <div formArrayName="options" class="space-y-2">
                    @for (opt of addOptions.controls; track $index; let oi = $index) {
                      <div class="flex gap-2" [formGroupName]="oi">
                        <input type="text" formControlName="text" class="input text-sm flex-1" [placeholder]="'Option ' + (oi + 1)" />
                        @if (addOptions.length > 2) {
                          <button type="button" (click)="removeAddOption(oi)" class="btn-ghost btn-icon btn-sm text-red-400">×</button>
                        }
                      </div>
                    }
                  </div>
                  <button type="button" (click)="addAddOption()" class="btn-secondary btn-sm mt-2">+ Add Option</button>
                </div>
              }

              <div class="flex gap-2">
                <button type="submit" [disabled]="addFormGroup.invalid || saving()" class="btn-primary btn-sm">
                  @if (saving()) { <span class="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> }
                  Add Question
                </button>
                <button type="button" (click)="showAddForm.set(false)" class="btn-secondary btn-sm">Cancel</button>
              </div>
            </form>
          </div>
        }
      }
    </div>

      <!-- ── Clone Questions Modal ───────────────────── -->
      @if (showCloneModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 fade-in">
          <div class="card p-6 w-full max-w-md shadow-modal slide-up">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="font-semibold text-surface-900">Clone Questions</h3>
                <p class="text-xs text-surface-400 mt-0.5">Copy all questions from another survey into this one</p>
              </div>
              <button (click)="showCloneModal.set(false)" class="btn-ghost btn-icon text-surface-400 text-xl leading-none">×</button>
            </div>

            @if (loadingSurveys()) {
              <div class="space-y-2">
                @for (i of [1,2,3]; track i) {
                  <div class="skeleton h-14 rounded-xl"></div>
                }
              </div>
            } @else if (otherSurveys().length === 0) {
              <div class="text-center py-8">
                <p class="text-surface-400 text-sm">No other surveys available to clone from.</p>
              </div>
            } @else {
              <div class="space-y-2 max-h-72 overflow-y-auto scrollbar-thin pr-1">
                @for (s of otherSurveys(); track s.id) {
                  <button
                    (click)="cloneFrom(s)"
                    [disabled]="cloning()"
                    class="w-full text-left flex items-center gap-3 p-3 rounded-xl border border-surface-200 hover:border-brand-300 hover:bg-brand-50 transition-all group"
                  >
                    <div class="w-9 h-9 rounded-lg bg-surface-100 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-100 transition-colors">
                      <svg class="w-4 h-4 text-surface-400 group-hover:text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                      </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-medium text-surface-800 truncate group-hover:text-brand-700">{{ s.title }}</p>
                      <p class="text-xs text-surface-400">v{{ s.currentVersion }} · {{ s.status }}</p>
                    </div>
                    @if (cloning() && cloningFromId() === s.id) {
                      <span class="inline-block w-4 h-4 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin flex-shrink-0"></span>
                    } @else {
                      <span class="text-xs text-brand-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">Clone →</span>
                    }
                  </button>
                }
              </div>
            }

            <div class="flex justify-end mt-4 pt-4 border-t border-surface-100">
              <button (click)="showCloneModal.set(false)" class="btn-secondary btn-sm">Cancel</button>
            </div>
          </div>
        </div>
      }

    <!-- Sticky Bottom Bar -->
    @if (isDraft()) {
      <div class="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-surface-200 px-4 py-3 flex items-center gap-3 lg:left-[260px]">
        <div class="flex-1 text-sm text-surface-500">
          {{ questions().length }} question{{ questions().length !== 1 ? 's' : '' }}
        </div>
        @if (!showAddForm() && !editingId()) {
          <button (click)="showAddForm.set(true)" class="btn-primary btn-sm">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Question
          </button>
        }
        <button
          (click)="openCloneModal()"
          class="btn-secondary btn-sm"
          title="Clone questions from another survey"
        >
          📋 Clone
        </button>
        <button (click)="publishSurvey()" [disabled]="publishing() || questions().length === 0" class="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50">
          @if (publishing()) {
            <span class="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
          }
          Publish Survey
        </button>
      </div>
    }
  `
})
export class SurveyBuilderComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly surveyService = inject(SurveyService);
  private readonly questionService = inject(QuestionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly id = input<string>('');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly publishing = signal(false);
  readonly survey = signal<Survey | null>(null);
  readonly questions = signal<Question[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly showAddForm = signal(false);
  readonly questionTypes = QUESTION_TYPES;

  // ── Clone Questions ────────────────────────────────
  readonly showCloneModal = signal(false);
  readonly loadingSurveys = signal(false);
  readonly cloning = signal(false);
  readonly cloningFromId = signal<number | null>(null);
  readonly otherSurveys = signal<SurveyListItem[]>([]);

  readonly addFormGroup: FormGroup = this.fb.group({
    text: ['', Validators.required],
    type: ['ShortText'],
    isRequired: [false],
    options: this.fb.array([])
  });

  readonly editFormGroup: FormGroup = this.fb.group({
    text: ['', Validators.required],
    type: ['ShortText'],
    isRequired: [false],
    options: this.fb.array([])
  });

  get addOptions(): FormArray { return this.addFormGroup.get('options') as FormArray; }
  get editOptions(): FormArray { return this.editFormGroup.get('options') as FormArray; }

  isDraft(): boolean { return this.survey()?.status === 'Draft'; }
  isChoiceType(type: string): boolean {
    return type === 'SingleChoice' || type === 'MultipleChoice';
  }

  ngOnInit(): void {
    const idNum = Number(this.id());
    this.surveyService.getById(idNum).subscribe({
      next: (s) => { this.survey.set(s); this.loadQuestions(idNum); },
      error: () => { this.loading.set(false); this.router.navigate(['/surveys']); }
    });
  }

  private loadQuestions(surveyId: number): void {
    this.questionService.getAll(surveyId).subscribe({
      next: (qs) => { this.questions.set(qs.sort((a, b) => a.order - b.order)); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  // ─── Add Form ──────────────────────────────────────────
  onAddTypeChange(): void {
    this.clearArray(this.addOptions);
    if (this.isChoiceType(this.addFormGroup.get('type')?.value)) {
      this.addAddOption(); this.addAddOption();
    }
  }

  addAddOption(): void {
    this.addOptions.push(this.fb.group({ text: ['', Validators.required] }));
  }
  removeAddOption(i: number): void { this.addOptions.removeAt(i); }

  addQuestion(): void {
    if (this.addFormGroup.invalid) { this.addFormGroup.markAllAsTouched(); return; }
    const { text, type, isRequired, options } = this.addFormGroup.value;

    // Backend CreateQuestionDto — options are CreateOptionDto { text, order }
    const payload = {
      text, type, isRequired,
      order: this.questions().length + 1,
      options: (options as { text: string }[]).map((o, i) => ({ text: o.text, order: i + 1 }))
    };

    this.saving.set(true);
    this.questionService.create(Number(this.id()), payload).subscribe({
      next: (q) => {
        this.questions.update(qs => [...qs, q]);
        this.addFormGroup.reset({ text: '', type: 'ShortText', isRequired: false });
        this.clearArray(this.addOptions);
        this.showAddForm.set(false);
        this.saving.set(false);
        this.toast.success('Question added.');
      },
      error: () => this.saving.set(false)
    });
  }

  // ─── Edit Form ─────────────────────────────────────────
  startEdit(q: Question): void {
    this.editingId.set(q.id);
    this.clearArray(this.editOptions);
    this.editFormGroup.patchValue({ text: q.text, type: q.type, isRequired: q.isRequired });
    q.options?.forEach(opt => {
      this.editOptions.push(this.fb.group({ text: [opt.text, Validators.required] }));
    });
  }

  onEditTypeChange(): void {
    this.clearArray(this.editOptions);
    if (this.isChoiceType(this.editFormGroup.get('type')?.value)) {
      this.addEditOption(); this.addEditOption();
    }
  }

  addEditOption(): void { this.editOptions.push(this.fb.group({ text: ['', Validators.required] })); }
  removeEditOption(i: number): void { this.editOptions.removeAt(i); }

  saveEdit(questionId: number): void {
    if (this.editFormGroup.invalid) { this.editFormGroup.markAllAsTouched(); return; }
    const { text, type, isRequired, options } = this.editFormGroup.value;
    const q = this.questions().find(q => q.id === questionId)!;

    // Backend UpdateQuestionDto — same shape as CreateQuestionDto, uses CreateOptionDto (no id)
    const payload = {
      text, type, isRequired,
      order: q.order,
      options: (options as { text: string }[]).map((o, i) => ({ text: o.text, order: i + 1 }))
    };

    this.saving.set(true);
    this.questionService.update(Number(this.id()), questionId, payload).subscribe({
      next: (updated) => {
        this.questions.update(qs => qs.map(q => q.id === questionId ? updated : q));
        this.editingId.set(null);
        this.saving.set(false);
        this.toast.success('Question updated.');
      },
      error: () => this.saving.set(false)
    });
  }

  cancelEdit(): void { this.editingId.set(null); }

  deleteQuestion(q: Question): void {
    if (!confirm(`Delete "${q.text}"?`)) return;
    this.questionService.delete(Number(this.id()), q.id).subscribe({
      next: () => { this.questions.update(qs => qs.filter(x => x.id !== q.id)); this.toast.success('Question deleted.'); }
    });
  }

  publishSurvey(): void {
    this.publishing.set(true);
    this.surveyService.publish(Number(this.id())).subscribe({
      next: () => { this.toast.success('Survey is now live!'); this.router.navigate(['/surveys']); },
      error: () => this.publishing.set(false)
    });
  }

  openCloneModal(): void {
    this.showCloneModal.set(true);
    this.loadingSurveys.set(true);
    this.surveyService.getAll(1, 100).subscribe({
      next: (page) => {
        // Exclude current survey and non-existent question surveys
        const others = page.items.filter(s => s.id !== Number(this.id()));
        this.otherSurveys.set(others);
        this.loadingSurveys.set(false);
      },
      error: () => this.loadingSurveys.set(false)
    });
  }

  cloneFrom(source: SurveyListItem): void {
    if (this.cloning()) return;
    this.cloning.set(true);
    this.cloningFromId.set(source.id);
    this.surveyService.cloneQuestions(source.id, Number(this.id())).subscribe({
      next: () => {
        this.toast.success(`Questions cloned from "${source.title}"`);
        this.showCloneModal.set(false);
        this.cloning.set(false);
        this.cloningFromId.set(null);
        // Reload questions to show cloned ones
        this.loadQuestions(Number(this.id()));
      },
      error: () => {
        this.cloning.set(false);
        this.cloningFromId.set(null);
      }
    });
  }

  private clearArray(arr: FormArray): void {
    while (arr.length > 0) arr.removeAt(0);
  }
}
