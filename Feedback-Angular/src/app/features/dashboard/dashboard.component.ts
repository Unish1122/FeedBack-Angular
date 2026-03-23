import {
  Component, inject, signal, OnInit,
  AfterViewInit, ViewChild, ElementRef, OnDestroy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SurveyService } from '../../core/services/survey.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { AuthService } from '../../core/services/auth.service';
import { SurveyListItem } from '../../shared/models';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styles: [`
    .stat-value {
      font-variant-numeric: tabular-nums;
      transition: all 0.1s;
    }
    @keyframes countUp {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .count-anim {
      animation: countUp 0.4s ease-out forwards;
    }
  `],
  template: `
    <div class="space-y-6 slide-up">
      <!-- Sticky Page Header -->
      <div class="sticky top-0 z-10 -mx-4 lg:-mx-6 px-4 lg:px-6 py-3 bg-surface-50/95 backdrop-blur-sm border-b border-surface-100 mb-2">
        <div class="flex items-center justify-between max-w-7xl mx-auto">
          <div>
            <h1 class="text-xl font-bold text-surface-900 leading-none">Dashboard</h1>
            <p class="text-surface-400 text-xs mt-1">
              Good {{ greeting() }}, <span class="font-medium text-surface-600">{{ auth.user()?.username }}</span>
            </p>
          </div>
          <a routerLink="/surveys/new" class="btn-primary hidden sm:inline-flex">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
            </svg>
            New Survey
          </a>
        </div>
      </div>

      <!-- Stat Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        @for (stat of stats(); track stat.label; let i = $index) {
          <div class="card p-5 border-l-4" [class]="stat.accent">
            @if (loading()) {
              <div class="skeleton h-3.5 w-24 mb-3 rounded"></div>
              <div class="skeleton h-9 w-16 rounded"></div>
              <div class="skeleton h-3 w-20 mt-2 rounded"></div>
            } @else {
              <div class="flex items-start justify-between">
                <div>
                  <p class="text-xs font-semibold text-surface-400 uppercase tracking-widest mb-1">{{ stat.label }}</p>
                  <p class="text-3xl font-bold text-surface-900 stat-value count-anim">
                    {{ displayValues()[i] }}
                  </p>
                  <p class="text-xs text-surface-400 mt-1.5">{{ stat.sub }}</p>
                </div>
                <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xl" [class]="stat.iconBg">
                  {{ stat.icon }}
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Chart + Recent Surveys -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Line Chart -->
        <div class="lg:col-span-2 card p-6">
          <div class="flex items-center justify-between mb-5">
            <div>
              <h2 class="text-sm font-semibold text-surface-800">Response Activity</h2>
              <p class="text-xs text-surface-400 mt-0.5">Submissions over time</p>
            </div>
            <div class="w-2.5 h-2.5 rounded-full bg-brand-500 ring-4 ring-brand-100"></div>
          </div>
          @if (loading()) {
            <div class="skeleton h-64 rounded-xl"></div>
          } @else if (!hasChartData()) {
            <!-- Empty state: no chart data -->
            <div class="flex flex-col items-center justify-center h-64 gap-3">
              <svg class="w-14 h-14 text-surface-200" viewBox="0 0 64 64" fill="none">
                <rect x="4" y="40" width="10" height="20" rx="2" fill="currentColor"/>
                <rect x="18" y="28" width="10" height="32" rx="2" fill="currentColor" opacity=".6"/>
                <rect x="32" y="16" width="10" height="44" rx="2" fill="currentColor" opacity=".4"/>
                <rect x="46" y="8" width="10" height="52" rx="2" fill="currentColor" opacity=".2"/>
              </svg>
              <p class="text-sm font-medium text-surface-500">No response data yet</p>
              <p class="text-xs text-surface-400">Publish a survey to start collecting responses</p>
              <a routerLink="/surveys" class="btn-secondary btn-sm mt-1">Go to Surveys →</a>
            </div>
          } @else {
            <div class="chart-container">
              <canvas #lineChart></canvas>
            </div>
          }
        </div>

        <!-- Recent Surveys -->
        <div class="card p-6 flex flex-col">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-sm font-semibold text-surface-800">Recent Surveys</h2>
              <p class="text-xs text-surface-400 mt-0.5">Latest activity</p>
            </div>
            <a routerLink="/surveys" class="text-xs text-brand-600 hover:text-brand-700 font-medium">View all →</a>
          </div>

          @if (loading()) {
            <div class="space-y-3 flex-1">
              @for (i of [1,2,3,4]; track i) {
                <div class="skeleton h-14 rounded-xl"></div>
              }
            </div>
          } @else if (recentSurveys().length === 0) {
            <!-- Empty state: no surveys -->
            <div class="flex-1 flex flex-col items-center justify-center py-8 gap-3">
              <svg class="w-12 h-12 text-surface-200" viewBox="0 0 48 48" fill="none">
                <rect x="6" y="6" width="36" height="36" rx="4" stroke="currentColor" stroke-width="2.5"/>
                <path d="M14 18h20M14 24h14M14 30h10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
              </svg>
              <p class="text-sm font-medium text-surface-500">No surveys yet</p>
              <a routerLink="/surveys/new" class="btn-primary btn-sm">Create your first →</a>
            </div>
          } @else {
            <div class="space-y-1 flex-1">
              @for (s of recentSurveys(); track s.id) {
                <a
                  [routerLink]="['/surveys', s.id, 'analytics']"
                  class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-50 transition-colors group"
                >
                  <div class="w-2 h-2 rounded-full flex-shrink-0 mt-0.5" [class]="statusDot(s.status)"></div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-surface-800 truncate group-hover:text-brand-700 transition-colors">
                      {{ s.title }}
                    </p>
                    <p class="text-xs text-surface-400">{{ s.responseCount }} responses · v{{ s.currentVersion }}</p>
                  </div>
                  <span class="text-xs badge flex-shrink-0" [class]="badgeClass(s.status)">{{ s.status }}</span>
                </a>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly surveyService = inject(SurveyService);
  private readonly analyticsService = inject(AnalyticsService);
  readonly auth = inject(AuthService);

  @ViewChild('lineChart') lineChartRef!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;
  private animFrame: number | null = null;

  readonly loading = signal(true);
  readonly recentSurveys = signal<SurveyListItem[]>([]);
  readonly hasChartData = signal(false);
  readonly displayValues = signal<string[]>(['0', '0', '0', '0']);

  private targetValues = [0, 0, 0, 0];
  private dateWiseCounts: { date: string; count: number }[] = [];

  readonly stats = signal([
    { label: 'Total Surveys',    value: 0, sub: 'All time',           icon: '📋', accent: 'border-brand-500',   iconBg: 'bg-brand-50' },
    { label: 'Active Surveys',   value: 0, sub: 'Currently live',     icon: '🟢', accent: 'border-emerald-500', iconBg: 'bg-emerald-50' },
    { label: 'Total Responses',  value: 0, sub: 'Across all surveys', icon: '📨', accent: 'border-violet-500',  iconBg: 'bg-violet-50' },
    { label: 'Draft Surveys',    value: 0, sub: 'Not published',      icon: '✏️', accent: 'border-surface-300', iconBg: 'bg-surface-50' }
  ]);

  greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  ngOnInit(): void { this.loadData(); }
  ngAfterViewInit(): void {}
  ngOnDestroy(): void {
    this.chart?.destroy();
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
  }

  private loadData(): void {
    this.surveyService.getAll(1, 100).subscribe({
      next: (page) => {
        const surveys = page.items;
        const active   = surveys.filter(s => s.status === 'Active').length;
        const draft    = surveys.filter(s => s.status === 'Draft').length;
        const totalRes = surveys.reduce((sum, s) => sum + s.responseCount, 0);

        this.targetValues = [page.totalCount, active, totalRes, draft];
        this.animateCounters();

        const sorted = [...surveys].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        this.recentSurveys.set(sorted.slice(0, 5));

        const activeSurveys = surveys.filter(s => s.status === 'Active' || s.status === 'Closed');
        if (activeSurveys.length > 0) {
          this.loadChartData(activeSurveys[0].id);
        } else {
          this.loading.set(false);
        }
      },
      error: () => this.loading.set(false)
    });
  }

  private animateCounters(): void {
    const duration = 1200;
    const start = performance.now();
    const startVals = [0, 0, 0, 0];

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);

      const current = this.targetValues.map((target, i) =>
        Math.round(startVals[i] + (target - startVals[i]) * eased)
      );
      this.displayValues.set(current.map(v => v.toLocaleString()));

      if (progress < 1) {
        this.animFrame = requestAnimationFrame(step);
      }
    };

    this.loading.set(false);
    this.animFrame = requestAnimationFrame(step);
  }

  private loadChartData(surveyId: number): void {
    this.analyticsService.get(surveyId).subscribe({
      next: (analytics) => {
        this.dateWiseCounts = analytics.dateWiseCounts ?? [];
        if (this.dateWiseCounts.length > 0) {
          this.hasChartData.set(true);
          setTimeout(() => this.buildChart(), 0);
        }
      },
      error: () => {}
    });
  }

  private buildChart(): void {
    if (!this.lineChartRef) return;
    const ctx = this.lineChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    this.chart?.destroy();

    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.dateWiseCounts.map(d =>
          new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        ),
        datasets: [{
          label: 'Responses',
          data: this.dateWiseCounts.map(d => d.count),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.06)',
          borderWidth: 2,
          pointBackgroundColor: '#4f46e5',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            titleColor: '#94a3b8',
            bodyColor: '#f1f5f9',
            padding: 12,
            cornerRadius: 8,
            titleFont: { size: 11 },
            bodyFont: { size: 13, weight: 'bold' },
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 11 }, color: '#94a3b8' }
          },
          y: {
            beginAtZero: true,
            border: { display: false, dash: [4, 4] },
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { font: { size: 11 }, color: '#94a3b8', precision: 0 }
          }
        }
      }
    });
  }

  statusDot(status: string): string {
    return { Draft: 'bg-surface-300', Active: 'bg-emerald-500', Closed: 'bg-red-400' }[status] ?? 'bg-surface-300';
  }

  badgeClass(status: string): string {
    return { Draft: 'badge-draft', Active: 'badge-active', Closed: 'badge-closed' }[status] ?? 'badge-draft';
  }
}
