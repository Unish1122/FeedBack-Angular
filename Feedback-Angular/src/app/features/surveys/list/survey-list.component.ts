import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SurveyService } from '../../../core/services/survey.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { SurveyListItem } from '../../../shared/models';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-survey-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, EmptyStateComponent],
  template: `
    <div class="space-y-6 slide-up">
      <!-- Sticky Page Header -->
      <div class="sticky top-0 z-10 -mx-4 lg:-mx-6 px-4 lg:px-6 py-3 bg-surface-50/95 backdrop-blur-sm border-b border-surface-100 mb-2">
        <div class="flex items-center justify-between gap-4 max-w-7xl mx-auto">
          <div>
            <h1 class="text-xl font-bold text-surface-900 leading-none">Surveys</h1>
            <p class="text-surface-400 text-xs mt-1">Manage your feedback surveys</p>
          </div>
          <a routerLink="/surveys/new" class="btn-primary">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span class="hidden sm:inline">New Survey</span>
            <span class="sm:hidden">New</span>
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="card p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          [(ngModel)]="searchTerm"
          (input)="applyFilter()"
          placeholder="Search surveys..."
          class="input flex-1"
        />
        <select [(ngModel)]="statusFilter" (change)="applyFilter()" class="input sm:w-40">
          <option value="">All Status</option>
          <option value="Draft">Draft</option>
          <option value="Active">Active</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <!-- Survey Cards -->
      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="card p-5 space-y-3">
              <div class="skeleton h-5 w-3/4 rounded"></div>
              <div class="skeleton h-4 w-full rounded"></div>
              <div class="skeleton h-4 w-1/2 rounded"></div>
              <div class="flex gap-2 pt-2">
                <div class="skeleton h-8 w-20 rounded-lg"></div>
                <div class="skeleton h-8 w-20 rounded-lg"></div>
              </div>
            </div>
          }
        </div>
      } @else if (filteredSurveys().length === 0) {
        <app-empty-state type="surveys" />
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (survey of filteredSurveys(); track survey.id) {
            <div class="card-hover p-5 group">
              <!-- Card Header -->
              <div class="flex items-start justify-between gap-2 mb-3">
                <h3 class="font-semibold text-surface-900 text-sm leading-snug line-clamp-2 flex-1">
                  {{ survey.title }}
                </h3>
                <span [class]="badgeClass(survey.status)">{{ survey.status }}</span>
              </div>

              <!-- Stats -->
              <div class="flex items-center gap-4 text-xs text-surface-400 mb-4">
                <span>📊 {{ survey.responseCount }} responses</span>
                <span>v{{ survey.currentVersion }}</span>
                <span>{{ survey.createdAt | date:'MMM d' }}</span>
                @if (auth.user()?.role === 'Admin') {
                  <span class="ml-auto flex items-center gap-1 text-brand-500 font-medium">
                    👤 {{ survey.creatorName }}
                  </span>
                }
              </div>

              <!-- Actions -->
              <div class="flex flex-wrap gap-1.5">
                @if (survey.status === 'Draft') {
                  <a [routerLink]="['/surveys', survey.id, 'edit']" class="btn btn-secondary btn-sm">Edit</a>
                  <a [routerLink]="['/surveys', survey.id, 'builder']" class="btn btn-secondary btn-sm">Builder</a>
                  <button (click)="publish(survey)" class="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700">Publish</button>
                }
                @if (survey.status === 'Active') {
                  <button (click)="openShare(survey)" class="btn btn-sm bg-brand-600 text-white hover:bg-brand-700">
                    🔗 Share
                  </button>
                  <button (click)="unpublish(survey)" class="btn btn-secondary btn-sm">Unpublish</button>
                  <button (click)="close(survey)" class="btn btn-sm bg-amber-500 text-white hover:bg-amber-600">Close</button>
                }
                <a [routerLink]="['/surveys', survey.id, 'analytics']" class="btn btn-ghost btn-sm">Analytics</a>
                <a [routerLink]="['/surveys', survey.id, 'responses']" class="btn btn-ghost btn-sm">Responses</a>
                @if (survey.status === 'Draft') {
                  <button
                    (click)="confirmDelete(survey)"
                    class="btn btn-ghost btn-sm text-red-500 hover:text-red-700 hover:bg-red-50 ml-auto"
                  >Delete</button>
                }
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (totalPages() > 1) {
          <div class="flex items-center justify-center gap-2">
            <button (click)="changePage(currentPage() - 1)" [disabled]="currentPage() === 1" class="btn btn-secondary btn-sm">← Prev</button>
            <span class="text-sm text-surface-600">Page {{ currentPage() }} of {{ totalPages() }}</span>
            <button (click)="changePage(currentPage() + 1)" [disabled]="currentPage() === totalPages()" class="btn btn-secondary btn-sm">Next →</button>
          </div>
        }
      }

      <!-- ── Share Modal ────────────────────────────────── -->
      @if (shareTarget()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 fade-in">
          <div class="card p-6 w-full max-w-md shadow-modal slide-up">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-semibold text-surface-900">Share Survey</h3>
              <button (click)="shareTarget.set(null)" class="btn-ghost btn-icon text-surface-400 text-xl leading-none">×</button>
            </div>

            <p class="text-sm text-surface-500 mb-4">
              Share this link so respondents can fill out
              <strong class="text-surface-800">{{ shareTarget()!.title }}</strong>
            </p>

            <!-- Link display -->
            <div class="flex items-center gap-2 p-3 bg-surface-50 rounded-xl border border-surface-200 mb-5">
              <span class="flex-1 text-xs font-mono text-surface-700 truncate select-all">{{ shareUrl() }}</span>
            </div>

            <!-- Action buttons -->
            <div class="flex gap-3">
              <button (click)="copyShareLink()" class="btn-primary flex-1">
                @if (copied()) { ✅ Copied! } @else { 📋 Copy Link }
              </button>
              <a
                [href]="shareUrl()"
                target="_blank"
                rel="noopener"
                class="btn-secondary"
              >Open ↗</a>
              <button (click)="shareTarget.set(null)" class="btn-ghost">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- ── Delete Confirmation Modal ─────────────────── -->
      @if (deleteTarget()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 fade-in">
          <div class="card p-6 w-full max-w-sm shadow-modal slide-up">
            <h3 class="font-semibold text-surface-900 mb-2">Delete Survey?</h3>
            <p class="text-sm text-surface-500 mb-5">
              "<strong>{{ deleteTarget()?.title }}</strong>" will be permanently deleted.
            </p>
            <div class="flex gap-3 justify-end">
              <button (click)="deleteTarget.set(null)" class="btn-secondary">Cancel</button>
              <button (click)="doDelete()" [disabled]="actionLoading()" class="btn-danger">
                @if (actionLoading()) {
                  <span class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                } @else { Delete }
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class SurveyListComponent implements OnInit {
  private readonly surveyService = inject(SurveyService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly actionLoading = signal(false);
  readonly deleteTarget = signal<SurveyListItem | null>(null);
  readonly shareTarget = signal<SurveyListItem | null>(null);
  readonly copied = signal(false);

  private allSurveys = signal<SurveyListItem[]>([]);
  readonly filteredSurveys = signal<SurveyListItem[]>([]);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);
  readonly pageSize = 12;

  searchTerm = '';
  statusFilter = '';

  ngOnInit(): void { this.loadSurveys(); }

  private loadSurveys(): void {
    this.loading.set(true);
    this.surveyService.getAll(this.currentPage(), this.pageSize).subscribe({
      next: (page) => {
        this.allSurveys.set(page.items);
        this.totalCount.set(page.totalCount);
        this.totalPages.set(page.totalPages || 1);
        this.applyFilter();
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  applyFilter(): void {
    let surveys = this.allSurveys();
    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      surveys = surveys.filter(s => s.title.toLowerCase().includes(q));
    }
    if (this.statusFilter) {
      surveys = surveys.filter(s => s.status === this.statusFilter);
    }
    this.filteredSurveys.set(surveys);
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadSurveys();
  }

  publish(survey: SurveyListItem): void {
    this.surveyService.publish(survey.id).subscribe({
      next: () => { this.toast.success(`"${survey.title}" is now live!`); this.loadSurveys(); }
    });
  }

  unpublish(survey: SurveyListItem): void {
    this.surveyService.unpublish(survey.id).subscribe({
      next: () => { this.toast.success('Survey unpublished.'); this.loadSurveys(); }
    });
  }

  close(survey: SurveyListItem): void {
    this.surveyService.close(survey.id).subscribe({
      next: () => { this.toast.success('Survey closed.'); this.loadSurveys(); }
    });
  }

  confirmDelete(survey: SurveyListItem): void { this.deleteTarget.set(survey); }

  doDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.actionLoading.set(true);
    this.surveyService.delete(target.id).subscribe({
      next: () => {
        this.toast.success('Survey deleted.');
        this.deleteTarget.set(null);
        this.actionLoading.set(false);
        this.loadSurveys();
      },
      error: () => this.actionLoading.set(false)
    });
  }

  // ── Share ──────────────────────────────────────────────
  openShare(survey: SurveyListItem): void {
    this.shareTarget.set(survey);
    this.copied.set(false);
  }

  shareUrl(): string {
    return `${window.location.origin}/survey/${this.shareTarget()?.publicToken}/respond`;
  }

  copyShareLink(): void {
    const url = this.shareUrl();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2000);
      }).catch(() => this.fallbackCopy(url));
    } else {
      this.fallbackCopy(url);
    }
  }

  private fallbackCopy(text: string): void {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.focus();
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  badgeClass(status: string): string {
    const map: Record<string, string> = {
      Draft: 'badge-draft', Active: 'badge-active', Closed: 'badge-closed'
    };
    return `badge ${map[status] ?? 'badge-draft'}`;
  }
}
