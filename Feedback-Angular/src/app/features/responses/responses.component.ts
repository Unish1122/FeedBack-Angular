import { Component, inject, signal, OnInit, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ResponseService } from '../../core/services/response.service';
import { SurveyService } from '../../core/services/survey.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { ToastService } from '../../core/services/toast.service';
import { SurveyResponseRecord, Survey, AnswerDto } from '../../shared/models';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-responses',
  standalone: true,
  imports: [CommonModule, RouterLink, EmptyStateComponent],
  template: `
    <div class="space-y-6 slide-up">
      <!-- Sticky Page Header -->
      <div class="sticky top-0 z-10 -mx-4 lg:-mx-6 px-4 lg:px-6 py-3 bg-surface-50/95 backdrop-blur-sm border-b border-surface-100 mb-2">
        <div class="flex items-center justify-between gap-3 flex-wrap max-w-7xl mx-auto">
          <div>
            <div class="flex items-center gap-1.5 text-xs text-surface-400 mb-0.5">
              <a routerLink="/surveys" class="hover:text-brand-600 transition-colors">Surveys</a>
              <span>›</span>
              <span class="text-surface-600 font-medium truncate max-w-[160px]">{{ survey()?.title || '…' }}</span>
            </div>
            <div class="flex items-center gap-3">
              <h1 class="text-xl font-bold text-surface-900 leading-none">Responses</h1>
              @if (!loading() && totalCount() > 0) {
                <span class="badge badge-draft text-xs">{{ totalCount() }} total</span>
              }
            </div>
          </div>
          <div class="flex gap-2">
            <button (click)="exportCsv()" [disabled]="exporting()" class="btn-secondary btn-sm">📥 CSV</button>
            <button (click)="exportExcel()" [disabled]="exporting()" class="btn-secondary btn-sm">📊 Excel</button>
            <a [routerLink]="['/surveys', id(), 'analytics']" class="btn-ghost btn-sm">📈 Analytics</a>
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="card">
          <table class="w-full">
            <thead><tr><th>Respondent</th><th>Submitted</th><th>Answers</th></tr></thead>
            <tbody>
              @for (i of [1,2,3,4,5]; track i) {
                <tr>
                  <td><div class="skeleton h-4 w-32 rounded"></div></td>
                  <td><div class="skeleton h-4 w-24 rounded"></div></td>
                  <td><div class="skeleton h-4 w-16 rounded"></div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (responses().length === 0) {
        <div class="card">
          <app-empty-state type="responses" />
        </div>
      } @else {
        <div class="table-wrapper">
          <table class="w-full">
            <thead>
              <tr>
                <th>Respondent</th>
                <th>Version</th>
                <th>Submitted At</th>
                <th>Answers</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (r of responses(); track r.id) {
                <tr class="cursor-pointer" (click)="toggleExpand(r.id)">
                  <td class="font-medium text-surface-900">{{ r.username || 'Anonymous' }}</td>
                  <td class="text-surface-500 text-xs">v{{ r.versionNumber }}</td>
                  <td>{{ r.submittedAt | date:'MMM d, yyyy h:mm a' }}</td>
                  <td>{{ r.answers.length }}</td>
                  <td class="text-right text-surface-400 text-sm">{{ expandedId() === r.id ? '▲' : '▼' }}</td>
                </tr>
                @if (expandedId() === r.id) {
                  <tr>
                    <td colspan="5" class="bg-surface-50 px-4 py-4">
                      <div class="space-y-3">
                        @for (ans of r.answers; track ans.questionId) {
                          <div class="text-sm">
                            <p class="font-medium text-surface-600 mb-1">{{ ans.questionText }}</p>
                            @if (ans.textValue) {
                              <p class="text-surface-800">{{ ans.textValue }}</p>
                            }
                            @if (ans.selectedOptionText) {
                              <span class="badge badge-draft">{{ ans.selectedOptionText }}</span>
                            }
                            @if (ans.selectedOptionIds && ans.selectedOptionIds.length > 0) {
                              <p class="text-surface-500 text-xs">Selected option IDs: {{ ans.selectedOptionIds.join(', ') }}</p>
                            }
                            @if (ans.ratingValue) {
                              <div class="flex items-center gap-1">
                                @for (s of [1,2,3,4,5]; track s) {
                                  <span [class]="s <= ans.ratingValue! ? 'text-amber-400' : 'text-surface-200'">★</span>
                                }
                                <span class="text-surface-500 text-xs ml-1">{{ ans.ratingValue }}/5</span>
                              </div>
                            }
                          </div>
                        }
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        @if (totalPages() > 1) {
          <div class="flex items-center justify-center gap-2">
            <button (click)="changePage(currentPage() - 1)" [disabled]="currentPage() === 1" class="btn-secondary btn-sm">← Prev</button>
            <span class="text-sm text-surface-600">Page {{ currentPage() }} of {{ totalPages() }}</span>
            <button (click)="changePage(currentPage() + 1)" [disabled]="currentPage() === totalPages()" class="btn-secondary btn-sm">Next →</button>
          </div>
        }
      }
    </div>
  `
})
export class ResponsesComponent implements OnInit {
  private readonly responseService = inject(ResponseService);
  private readonly surveyService = inject(SurveyService);
  private readonly analyticsService = inject(AnalyticsService);
  private readonly toast = inject(ToastService);

  readonly id = input<string>('');
  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly responses = signal<SurveyResponseRecord[]>([]);
  readonly survey = signal<Survey | null>(null);
  readonly expandedId = signal<number | null>(null);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);
  readonly pageSize = 20;

  ngOnInit(): void {
    const surveyId = Number(this.id());
    this.surveyService.getById(surveyId).subscribe({ next: s => this.survey.set(s) });
    this.loadResponses();
  }

  private loadResponses(): void {
    this.loading.set(true);
    this.responseService.getAll(Number(this.id()), this.currentPage(), this.pageSize).subscribe({
      next: (page) => {
        this.responses.set(page.items);
        this.totalCount.set(page.totalCount);
        this.totalPages.set(page.totalPages || 1);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  toggleExpand(id: number): void {
    this.expandedId.set(this.expandedId() === id ? null : id);
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadResponses();
  }

  exportCsv(): void {
    this.exporting.set(true);
    this.analyticsService.exportCsv(Number(this.id())).subscribe({
      next: (blob) => { this.downloadBlob(blob, 'responses.csv'); this.exporting.set(false); },
      error: () => this.exporting.set(false)
    });
  }

  exportExcel(): void {
    this.exporting.set(true);
    this.analyticsService.exportExcel(Number(this.id())).subscribe({
      next: (blob) => { this.downloadBlob(blob, 'responses.xlsx'); this.exporting.set(false); },
      error: () => this.exporting.set(false)
    });
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
}
