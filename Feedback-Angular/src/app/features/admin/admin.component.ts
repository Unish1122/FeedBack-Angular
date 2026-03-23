import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { debounceTime, distinctUntilChanged, Subject, switchMap } from 'rxjs';
import { UserService } from '../../core/services/user.service';
import { SurveyService } from '../../core/services/survey.service';
import { AuditService } from '../../core/services/audit.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { AppUser, SurveyListItem, AuditLog, AuditMeta } from '../../shared/models';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

interface EnrichedUser extends AppUser {
  calculatedSurveyCount: number;
  calculatedResponseCount: number;
}

type AdminTab = 'users' | 'audit';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, EmptyStateComponent],
  template: `
    <div class="space-y-6 slide-up">

      <!-- Page Header -->
      <div class="sticky top-0 z-10 -mx-4 lg:-mx-6 px-4 lg:px-6 py-3 bg-surface-50/95 backdrop-blur-sm border-b border-surface-100 mb-2">
        <div class="max-w-7xl mx-auto">
          <h1 class="text-xl font-bold text-surface-900 leading-none">Admin Panel</h1>
          <p class="text-surface-400 text-xs mt-1">Manage users, roles, and audit logs</p>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div class="card p-4">
          <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Total Users</p>
          <p class="text-2xl font-bold text-surface-900">{{ enrichedUsers().length }}</p>
        </div>
        <div class="card p-4">
          <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Admins</p>
          <p class="text-2xl font-bold text-brand-600">{{ countRole('Admin') }}</p>
        </div>
        <div class="card p-4">
          <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Creators</p>
          <p class="text-2xl font-bold text-surface-900">{{ countRole('Creator') }}</p>
        </div>
        <div class="card p-4">
          <p class="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1">Total Surveys</p>
          <p class="text-2xl font-bold text-surface-900">{{ totalSurveys() }}</p>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex gap-1 border-b border-surface-200">
        <button
          (click)="activeTab.set('users')"
          class="px-4 py-2.5 text-sm font-medium transition-colors relative"
          [class]="activeTab() === 'users'
            ? 'text-brand-600 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-brand-600'
            : 'text-surface-500 hover:text-surface-700'"
        >
          👥 Users
        </button>
        <button
          (click)="switchToAudit()"
          class="px-4 py-2.5 text-sm font-medium transition-colors relative"
          [class]="activeTab() === 'audit'
            ? 'text-brand-600 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-brand-600'
            : 'text-surface-500 hover:text-surface-700'"
        >
          🗂️ Audit Logs
        </button>
      </div>

      <!-- ══════════════ USERS TAB ══════════════ -->
      @if (activeTab() === 'users') {
        @if (loading()) {
          <div class="card">
            <table class="w-full">
              <thead><tr><th>User</th><th>Role</th><th>Surveys</th><th>Joined</th><th>Actions</th></tr></thead>
              <tbody>
                @for (i of [1,2,3,4,5]; track i) {
                  <tr>
                    <td>
                      <div class="flex items-center gap-3">
                        <div class="skeleton w-9 h-9 rounded-xl"></div>
                        <div class="space-y-1.5">
                          <div class="skeleton h-3.5 w-28 rounded"></div>
                          <div class="skeleton h-3 w-36 rounded"></div>
                        </div>
                      </div>
                    </td>
                    <td><div class="skeleton h-5 w-16 rounded-full"></div></td>
                    <td><div class="skeleton h-4 w-20 rounded"></div></td>
                    <td><div class="skeleton h-4 w-20 rounded"></div></td>
                    <td><div class="skeleton h-8 w-24 rounded-lg"></div></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else if (enrichedUsers().length === 0) {
          <div class="card"><app-empty-state type="users" /></div>
        } @else {
          <div class="table-wrapper">
            <table class="w-full">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th class="hidden sm:table-cell">Surveys</th>
                  <th class="hidden sm:table-cell">Responses</th>
                  <th class="hidden sm:table-cell">Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (user of enrichedUsers(); track user.id) {
                  <tr>
                    <td>
                      <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                          [class]="user.role === 'Admin' ? 'bg-brand-100 text-brand-700' : 'bg-surface-100 text-surface-600'">
                          {{ user.username[0].toUpperCase() }}
                        </div>
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-surface-900 truncate flex items-center gap-1.5">
                            {{ user.username }}
                            @if (user.id === auth.user()?.userId) {
                              <span class="text-xs text-brand-500 font-normal">(you)</span>
                            }
                          </p>
                          <p class="text-xs text-surface-400 truncate">{{ user.email }}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span [class]="user.role === 'Admin' ? 'badge badge-active' : 'badge badge-draft'">
                        {{ user.role }}
                      </span>
                    </td>
                    <td class="hidden sm:table-cell">
                      <div class="flex items-center gap-1.5">
                        <span class="text-sm font-semibold text-surface-800">{{ user.calculatedSurveyCount }}</span>
                        <span class="text-xs text-surface-400">surveys</span>
                      </div>
                    </td>
                    <td class="hidden sm:table-cell">
                      <div class="flex items-center gap-1.5">
                        <span class="text-sm font-semibold text-surface-800">{{ user.calculatedResponseCount }}</span>
                        <span class="text-xs text-surface-400">responses</span>
                      </div>
                    </td>
                    <td class="hidden sm:table-cell text-surface-500 text-sm">
                      {{ user.createdAt | date:'MMM d, yyyy' }}
                    </td>
                    <td>
                      <div class="flex items-center gap-2">
                        @if (user.id !== auth.user()?.userId) {
                          <button (click)="toggleRole(user)" [disabled]="actionUserId() === user.id" class="btn-secondary btn-sm"
                            [title]="user.role === 'Admin' ? 'Demote to Creator' : 'Promote to Admin'">
                            @if (actionUserId() === user.id) {
                              <span class="inline-block w-3 h-3 border-2 border-surface-400/30 border-t-surface-400 rounded-full animate-spin"></span>
                            } @else {
                              {{ user.role === 'Admin' ? '↓ Creator' : '↑ Admin' }}
                            }
                          </button>
                          <button (click)="confirmDelete(user)" class="btn btn-ghost btn-sm text-red-500 hover:text-red-700 hover:bg-red-50" title="Delete user">
                            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        } @else {
                          <span class="text-xs text-surface-400 italic">Current user</span>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <!-- ══════════════ AUDIT LOGS TAB ══════════════ -->
      @if (activeTab() === 'audit') {
        <!-- Filters -->
        <div class="card p-4">
          <div class="flex flex-wrap gap-3">
            <!-- Search -->
            <div class="flex-1 min-w-48">
              <input
                type="text"
                class="input text-sm"
                placeholder="Search user, action, entity…"
                [(ngModel)]="auditSearch"
                (ngModelChange)="onSearchChange()"
              />
            </div>
            <!-- Action filter -->
            <select class="input text-sm w-40" [(ngModel)]="auditActionFilter" (ngModelChange)="loadAuditLogs()">
              <option value="">All Actions</option>
              @for (a of auditMeta().actions; track a) {
                <option [value]="a">{{ a }}</option>
              }
            </select>
            <!-- Entity filter -->
            <select class="input text-sm w-40" [(ngModel)]="auditEntityFilter" (ngModelChange)="loadAuditLogs()">
              <option value="">All Entities</option>
              @for (e of auditMeta().entities; track e) {
                <option [value]="e">{{ e }}</option>
              }
            </select>
            <!-- Refresh -->
            <button (click)="loadAuditLogs()" class="btn-secondary btn-sm px-3" title="Refresh">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Table -->
        @if (auditLoading()) {
          <div class="card">
            <div class="space-y-3 p-4">
              @for (i of [1,2,3,4,5,6,7,8]; track i) {
                <div class="flex gap-4 items-center">
                  <div class="skeleton h-4 w-32 rounded"></div>
                  <div class="skeleton h-4 w-20 rounded"></div>
                  <div class="skeleton h-4 w-24 rounded"></div>
                  <div class="skeleton h-4 w-16 rounded"></div>
                  <div class="skeleton h-4 flex-1 rounded"></div>
                </div>
              }
            </div>
          </div>
        } @else if (auditLogs().length === 0) {
          <div class="card p-10 text-center">
            <div class="text-4xl mb-3">📋</div>
            <p class="text-surface-500 text-sm">No audit logs found.</p>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="w-full text-sm">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th class="hidden md:table-cell">Entity ID</th>
                  <th class="hidden lg:table-cell">IP</th>
                  <th>Changes</th>
                </tr>
              </thead>
              <tbody>
                @for (log of auditLogs(); track log.id) {
                  <tr>
                    <td class="whitespace-nowrap text-xs text-surface-500">
                      {{ log.timestamp | date:'MMM d, y, HH:mm:ss' }}
                    </td>
                    <td>
                      <span class="font-medium text-surface-800">{{ log.username }}</span>
                      @if (log.userId) {
                        <span class="text-xs text-surface-400 ml-1">#{{ log.userId }}</span>
                      }
                    </td>
                    <td>
                      <span [class]="actionBadgeClass(log.action)" class="badge text-xs">
                        {{ log.action }}
                      </span>
                    </td>
                    <td class="text-surface-700 font-medium">{{ log.entityName }}</td>
                    <td class="hidden md:table-cell text-surface-400 text-xs">{{ log.entityId ?? '—' }}</td>
                    <td class="hidden lg:table-cell text-surface-400 text-xs">{{ log.ipAddress ?? '—' }}</td>
                    <td>
                      @if (log.changes) {
                        <button
                          (click)="viewChanges(log)"
                          class="text-xs text-brand-600 hover:text-brand-800 underline underline-offset-2"
                        >View</button>
                      } @else {
                        <span class="text-surface-300 text-xs">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div class="flex items-center justify-between text-sm text-surface-500 px-1">
            <span>
              Showing {{ (auditPage() - 1) * auditPageSize + 1 }}–{{ min(auditPage() * auditPageSize, auditTotal()) }}
              of {{ auditTotal() }} logs
            </span>
            <div class="flex gap-2">
              <button
                (click)="auditPageChange(auditPage() - 1)"
                [disabled]="auditPage() === 1"
                class="btn-secondary btn-sm px-3"
              >← Prev</button>
              <span class="flex items-center px-2 text-surface-400">{{ auditPage() }} / {{ auditTotalPages() }}</span>
              <button
                (click)="auditPageChange(auditPage() + 1)"
                [disabled]="auditPage() >= auditTotalPages()"
                class="btn-secondary btn-sm px-3"
              >Next →</button>
            </div>
          </div>
        }
      }

      <!-- ══════════════ MODALS ══════════════ -->

      <!-- Delete Confirmation -->
      @if (deleteTarget()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 fade-in">
          <div class="card p-6 w-full max-w-sm shadow-modal slide-up">
            <div class="flex items-center gap-3 mb-4">
              <div class="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <svg class="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              </div>
              <h3 class="font-semibold text-surface-900">Delete User?</h3>
            </div>
            <p class="text-sm text-surface-500 mb-5">
              Permanently delete <strong class="text-surface-800">{{ deleteTarget()?.username }}</strong>
              ({{ deleteTarget()?.email }})? This cannot be undone.
            </p>
            <div class="flex gap-3 justify-end">
              <button (click)="deleteTarget.set(null)" class="btn-secondary">Cancel</button>
              <button (click)="doDelete()" [disabled]="deleteLoading()" class="btn-danger">
                @if (deleteLoading()) {
                  <span class="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                } @else { Delete User }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Changes Detail Modal -->
      @if (changesLog()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 fade-in" (click)="changesLog.set(null)">
          <div class="card p-6 w-full max-w-lg shadow-modal slide-up" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-semibold text-surface-900">
                {{ changesLog()!.action }} · {{ changesLog()!.entityName }}
                @if (changesLog()!.entityId) { <span class="text-surface-400 font-normal">#{{ changesLog()!.entityId }}</span> }
              </h3>
              <button (click)="changesLog.set(null)" class="text-surface-400 hover:text-surface-600 text-xl leading-none">✕</button>
            </div>
            <p class="text-xs text-surface-400 mb-3">
              {{ changesLog()!.timestamp | date:'medium' }} · {{ changesLog()!.username }}
            </p>
            <pre class="bg-surface-50 border border-surface-200 rounded-xl p-4 text-xs text-surface-700 overflow-auto max-h-80 whitespace-pre-wrap">{{ formatChanges(changesLog()!.changes) }}</pre>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly surveyService = inject(SurveyService);
  private readonly auditService = inject(AuditService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  // ── Users tab ─────────────────────────────────────────
  readonly loading = signal(true);
  readonly enrichedUsers = signal<EnrichedUser[]>([]);
  readonly actionUserId = signal<number | null>(null);
  readonly deleteTarget = signal<EnrichedUser | null>(null);
  readonly deleteLoading = signal(false);

  // ── Tabs ──────────────────────────────────────────────
  readonly activeTab = signal<AdminTab>('users');

  // ── Audit tab ─────────────────────────────────────────
  readonly auditLoading = signal(false);
  readonly auditLogs = signal<AuditLog[]>([]);
  readonly auditTotal = signal(0);
  readonly auditTotalPages = signal(1);
  readonly auditPage = signal(1);
  readonly auditPageSize = 20;
  readonly auditMeta = signal<AuditMeta>({ actions: [], entities: [] });
  readonly changesLog = signal<AuditLog | null>(null);

  auditSearch = '';
  auditActionFilter = '';
  auditEntityFilter = '';

  private readonly searchSubject = new Subject<string>();

  ngOnInit(): void {
    this.loadUsers();
    // Debounce search input
    this.searchSubject.pipe(debounceTime(350), distinctUntilChanged()).subscribe(() => {
      this.auditPage.set(1);
      this.loadAuditLogs();
    });
  }

  // ── Tab switch ────────────────────────────────────────
  switchToAudit(): void {
    this.activeTab.set('audit');
    if (this.auditLogs().length === 0) {
      this.loadAuditMeta();
      this.loadAuditLogs();
    }
  }

  // ── Audit ─────────────────────────────────────────────
  loadAuditMeta(): void {
    this.auditService.getMeta().subscribe({
      next: (meta) => this.auditMeta.set(meta)
    });
  }

  loadAuditLogs(): void {
    this.auditLoading.set(true);
    this.auditService.getLogs(
      this.auditPage(), this.auditPageSize,
      this.auditSearch, this.auditActionFilter, this.auditEntityFilter
    ).subscribe({
      next: (result) => {
        this.auditLogs.set(result.items);
        this.auditTotal.set(result.totalCount);
        this.auditTotalPages.set(result.totalPages || 1); 
        this.auditLoading.set(false);
      },
      error: () => this.auditLoading.set(false)
    });
  }

  onSearchChange(): void {
    this.searchSubject.next(this.auditSearch);
  }

  auditPageChange(page: number): void {
    if (page < 1 || page > this.auditTotalPages()) return;
    this.auditPage.set(page);
    this.loadAuditLogs();
  }

  viewChanges(log: AuditLog): void {
    this.changesLog.set(log);
  }

  formatChanges(raw?: string | null): string {
    if (!raw) return '';
    try { return JSON.stringify(JSON.parse(raw), null, 2); }
    catch { return raw; }
  }

  actionBadgeClass(action: string): string {
    const map: Record<string, string> = {
      'Create':    'badge-active',
      'Update':    'badge-draft',
      'Delete':    'bg-red-100 text-red-700',
      'Publish':   'bg-green-100 text-green-700',
      'Unpublish': 'bg-yellow-100 text-yellow-700',
      'Close':     'bg-surface-100 text-surface-600',
      'Login':     'bg-blue-100 text-blue-700',
      'Export':    'bg-purple-100 text-purple-700',
    };
    return map[action] ?? 'badge-draft';
  }

  min(a: number, b: number): number { return Math.min(a, b); }

  // ── Users ─────────────────────────────────────────────
  private loadUsers(): void {
    this.loading.set(true);
    forkJoin({
      users: this.userService.getAll(),
      surveys: this.surveyService.getAll(1, 1000)
    }).subscribe({
      next: ({ users, surveys }) => {
        const enriched: EnrichedUser[] = users.map(u => ({
          ...u,
          calculatedSurveyCount: u.surveyCount,
          calculatedResponseCount: u.responseCount
        }));
        this.enrichedUsers.set(enriched);
        this.loading.set(false);
        if (surveys.items.length <= 50) {
          this.enrichFromSurveyDetails(enriched, surveys.items);
        }
      },
      error: () => this.loading.set(false)
    });
  }

  private enrichFromSurveyDetails(users: EnrichedUser[], surveyItems: SurveyListItem[]): void {
    if (surveyItems.length === 0) return;
    forkJoin(surveyItems.map(s => this.surveyService.getById(s.id))).subscribe({
      next: (details) => {
        const surveyCountMap = new Map<number, number>();
        const responseCountMap = new Map<number, number>();
        details.forEach((survey, i) => {
          surveyCountMap.set(survey.createdBy, (surveyCountMap.get(survey.createdBy) ?? 0) + 1);
          responseCountMap.set(survey.createdBy, (responseCountMap.get(survey.createdBy) ?? 0) + surveyItems[i].responseCount);
        });
        this.enrichedUsers.update(list =>
          list.map(u => ({
            ...u,
            calculatedSurveyCount: surveyCountMap.get(u.id) ?? 0,
            calculatedResponseCount: responseCountMap.get(u.id) ?? 0
          }))
        );
      }
    });
  }

  countRole(role: string): number {
    return this.enrichedUsers().filter(u => u.role === role).length;
  }

  totalSurveys(): number {
    return this.enrichedUsers().reduce((s, u) => s + u.calculatedSurveyCount, 0);
  }

  toggleRole(user: EnrichedUser): void {
    const newRole = user.role === 'Admin' ? 'Creator' : 'Admin';
    this.actionUserId.set(user.id);
    this.userService.updateRole(user.id, { role: newRole }).subscribe({
      next: (updated) => {
        this.enrichedUsers.update(list =>
          list.map(u => u.id === user.id ? { ...u, role: updated.role } : u)
        );
        this.toast.success(`${user.username} is now a ${newRole}.`);
        this.actionUserId.set(null);
      },
      error: () => this.actionUserId.set(null)
    });
  }

  confirmDelete(user: EnrichedUser): void { this.deleteTarget.set(user); }

  doDelete(): void {
    const user = this.deleteTarget();
    if (!user) return;
    this.deleteLoading.set(true);
    this.userService.delete(user.id).subscribe({
      next: () => {
        this.enrichedUsers.update(list => list.filter(u => u.id !== user.id));
        this.toast.success(`${user.username} has been deleted.`);
        this.deleteTarget.set(null);
        this.deleteLoading.set(false);
      },
      error: () => this.deleteLoading.set(false)
    });
  }
}