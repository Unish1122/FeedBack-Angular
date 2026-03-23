import {
  Component, inject, signal, OnInit, AfterViewInit, OnDestroy,
  ViewChild, ElementRef, input
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../../core/services/analytics.service';
import { ToastService } from '../../core/services/toast.service';
import { SurveyAnalytics, QuestionAnalytic } from '../../shared/models';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-analytics',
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
              <span class="text-surface-600 font-medium truncate max-w-[160px]">{{ analytics()?.surveyTitle || '…' }}</span>
            </div>
            <h1 class="text-xl font-bold text-surface-900 leading-none">Analytics</h1>
          </div>
          <div class="flex gap-2">
            <button (click)="exportCsv()" [disabled]="exporting()" class="btn-secondary btn-sm">📥 CSV</button>
            <button (click)="exportExcel()" [disabled]="exporting()" class="btn-secondary btn-sm">📊 Excel</button>
            <a [routerLink]="['/surveys', id(), 'responses']" class="btn-ghost btn-sm">📋 Responses</a>
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          @for (i of [1,2,3]; track i) { <div class="skeleton h-24 rounded-2xl"></div> }
        </div>
        <div class="skeleton h-72 rounded-2xl"></div>
        <div class="skeleton h-48 rounded-2xl"></div>
      } @else if (!analytics()) {
        <div class="card">
          <app-empty-state type="analytics" />
        </div>
      } @else {
        <!-- Summary Stats -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="card p-5">
            <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Total Responses</p>
            <p class="text-3xl font-bold text-brand-600">{{ analytics()!.totalResponses }}</p>
          </div>
          <div class="card p-5">
            <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Questions Tracked</p>
            <p class="text-3xl font-bold text-surface-900">{{ analytics()!.questions.length }}</p>
          </div>
          <div class="card p-5">
            <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Avg. Rating</p>
            <p class="text-3xl font-bold text-amber-500">
              {{ avgRating() !== null ? (avgRating()! | number:'1.1-1') : '—' }}
              @if (avgRating() !== null) { <span class="text-base text-surface-400">/ 5</span> }
            </p>
          </div>
        </div>

        <!-- Response Timeline -->
        @if ((analytics()!.dateWiseCounts ).length > 0) {
          <div class="card p-6">
            <h2 class="text-sm font-semibold text-surface-700 mb-4">Response Timeline</h2>
            <div class="chart-container">
              <canvas #lineChart></canvas>
            </div>
          </div>
        }

        <!-- Per-Question Analytics -->
        <!-- Backend field: questions (not questionAnalytics) -->
        <div class="space-y-4">
          @for (qa of analytics()!.questions; track qa.questionId; let qi = $index) {
            <div class="card p-6">
              <div class="flex items-start gap-2 mb-4">
                <span class="badge badge-draft text-xs flex-shrink-0">{{ qa.questionType }}</span>
                <h3 class="text-sm font-semibold text-surface-800 leading-snug">{{ qa.questionText }}</h3>
              </div>

              <!-- Option Distribution (Pie/Doughnut) -->
              <!-- Backend field: optionDistributions (not optionDistribution) -->
              @if (qa.optionDistributions && qa.optionDistributions.length > 0) {
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                  <div style="height:200px; position:relative;">
                    <canvas [attr.data-qi]="qi" class="pie-chart"></canvas>
                  </div>
                  <div class="space-y-2">
                    @for (opt of qa.optionDistributions; track opt.optionText) {
                      <div>
                        <div class="flex justify-between text-xs text-surface-600 mb-1">
                          <span>{{ opt.optionText }}</span>
                          <span class="font-semibold">{{ opt.count }} ({{ opt.percentage | number:'1.0-1' }}%)</span>
                        </div>
                        <div class="h-1.5 bg-surface-100 rounded-full overflow-hidden">
                          <div
                            class="h-full bg-brand-500 rounded-full transition-all duration-700"
                            [style.width.%]="opt.percentage"
                          ></div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Rating Average -->
              <!-- Backend: averageRating (double?) -->
              @if (qa.averageRating !== null && qa.averageRating !== undefined) {
                <div class="flex items-center gap-3">
                  <div class="flex">
                    @for (s of [1,2,3,4,5]; track s) {
                      <span class="text-2xl" [class]="s <= mathRound(qa.averageRating!) ? 'text-amber-400' : 'text-surface-200'">★</span>
                    }
                  </div>
                  <span class="text-2xl font-bold text-surface-900">{{ qa.averageRating | number:'1.1-1' }}</span>
                  <span class="text-surface-400 text-sm">average rating</span>
                </div>
              }

              <!-- Text Responses -->
              <!-- Backend field: textResponses (not textAnswers) -->
              @if (qa.textResponses && qa.textResponses.length > 0) {
                <div class="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                  @for (ans of qa.textResponses; track $index) {
                    <div class="bg-surface-50 rounded-xl px-3 py-2 text-sm text-surface-700 border border-surface-100">
                      {{ ans }}
                    </div>
                  }
                </div>
                <p class="text-xs text-surface-400 mt-2">
                  {{ qa.textResponses.length }} text response{{ qa.textResponses.length !== 1 ? 's' : '' }}
                </p>
              }
            </div>
          }
        </div>
      }
    </div>
  `
})
export class AnalyticsComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly analyticsService = inject(AnalyticsService);
  private readonly toast = inject(ToastService);

  readonly id = input<string>('');
  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly analytics = signal<SurveyAnalytics | null>(null);

  @ViewChild('lineChart') lineChartRef!: ElementRef<HTMLCanvasElement>;

  private charts: Chart[] = [];

  // Expose Math.round to template
  mathRound = Math.round;

  avgRating(): number | null {
    const rqs = this.analytics()?.questions.filter(
      q => q.averageRating !== null && q.averageRating !== undefined
    ) ?? [];
    if (rqs.length === 0) return null;
    return rqs.reduce((s, q) => s + q.averageRating!, 0) / rqs.length;
  }

  ngOnInit(): void {
    this.analyticsService.get(Number(this.id())).subscribe({
      next: (data) => {
        this.analytics.set(data);
        this.loading.set(false);
        // Defer chart building until Angular has rendered the canvas elements
        setTimeout(() => this.buildCharts(), 100);
      },
      error: () => this.loading.set(false)
    });
  }

  ngAfterViewInit(): void {}

  ngOnDestroy(): void {
    this.charts.forEach(c => c.destroy());
  }

  private buildCharts(): void {
    const a = this.analytics();
    if (!a) return;

    // ── Line chart (response timeline) ────────────────────
    if (this.lineChartRef && (a.dateWiseCounts ?? []).length > 0) {
      const ctx = this.lineChartRef.nativeElement.getContext('2d');
      if (ctx) {
        const c = new Chart(ctx, {
          type: 'line',
          data: {
            labels: a.dateWiseCounts.map(d =>
              new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            ),
            datasets: [{
              label: 'Responses',
              data: a.dateWiseCounts.map(d => d.count),
              borderColor: '#6366f1',
              backgroundColor: 'rgba(99,102,241,0.08)',
              borderWidth: 2,
              pointRadius: 4,
              fill: true,
              tension: 0.4
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#94a3b8' } },
              y: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 }, color: '#94a3b8' } }
            }
          }
        });
        this.charts.push(c);
      }
    }

    // ── Doughnut charts per question ───────────────────────
    const pieCanvases = document.querySelectorAll('canvas.pie-chart');
    pieCanvases.forEach((canvas) => {
      const qi = Number((canvas as HTMLElement).getAttribute('data-qi'));
      const qa = a.questions[qi];
      // Backend: optionDistributions
      if (!qa?.optionDistributions?.length) return;
      const ctx = (canvas as HTMLCanvasElement).getContext('2d');
      if (!ctx) return;

      const colors = ['#6366f1','#22c55e','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899'];
      const c = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: qa.optionDistributions.map(o => o.optionText),
          datasets: [{
            data: qa.optionDistributions.map(o => o.count),
            backgroundColor: colors.slice(0, qa.optionDistributions.length),
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10 } }
          }
        }
      });
      this.charts.push(c);
    });
  }

  exportCsv(): void {
    this.exporting.set(true);
    this.analyticsService.exportCsv(Number(this.id())).subscribe({
      next: (blob) => { this.downloadBlob(blob, 'survey-responses.csv'); this.exporting.set(false); },
      error: () => this.exporting.set(false)
    });
  }

  exportExcel(): void {
    this.exporting.set(true);
    this.analyticsService.exportExcel(Number(this.id())).subscribe({
      next: (blob) => { this.downloadBlob(blob, 'survey-responses.xlsx'); this.exporting.set(false); },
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
