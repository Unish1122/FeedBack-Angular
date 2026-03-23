import { Component, inject, signal, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  styles: [`
    .sidebar {
      width: 260px;
      transition: transform 0.25s cubic-bezier(0.4,0,0.2,1);
    }
    .main-content {
      min-width: 0;
    }
    /* On large screens sidebar is always visible regardless of sidebarOpen signal */
    @media (min-width: 1024px) {
      .sidebar {
        position: static !important;
        transform: translateX(0) !important;
        z-index: auto !important;
        box-shadow: none !important;
      }
    }
    /* Smooth page transition */
    router-outlet + * {
      animation: pageFadeIn 0.18s ease-out;
    }
    @keyframes pageFadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  `],
  template: `
    <div class="flex h-screen overflow-hidden bg-surface-50">

      <!-- ── Mobile overlay ───────────────────────────── -->
      @if (sidebarOpen()) {
        <div
          class="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm lg:hidden"
          (click)="sidebarOpen.set(false)"
        ></div>
      }

      <!-- ── Sidebar ───────────────────────────────────── -->
      <aside
        class="sidebar fixed inset-y-0 left-0 z-30 flex flex-col bg-white border-r border-surface-100 shadow-sm"
        [class.-translate-x-full]="!sidebarOpen()"
        [class.translate-x-0]="sidebarOpen()"
      >
        <!-- Logo -->
        <div class="flex items-center gap-3 px-5 h-16 border-b border-surface-100 flex-shrink-0">
          <div class="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm">
            <svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <p class="text-sm font-bold text-surface-900 leading-none">SurveyFlow</p>
            <p class="text-xs text-surface-400 mt-0.5">Feedback Platform</p>
          </div>
        </div>

        <!-- Nav -->
        <nav class="flex-1 overflow-y-auto py-4 px-3 space-y-0.5 scrollbar-thin">

          <!-- Section label -->
          <p class="text-xs font-semibold text-surface-400 uppercase tracking-widest px-3 mb-2">Main</p>

          @for (item of visibleNavItems(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="nav-link-active"
              [routerLinkActiveOptions]="{ exact: item.path === '/dashboard' }"
              class="nav-link"
              (click)="closeSidebarOnMobile()"
            >
              <!-- Active indicator bar -->
              <span class="text-base leading-none w-5 text-center flex-shrink-0">{{ item.icon }}</span>
              <span class="flex-1">{{ item.label }}</span>
              <!-- Active dot -->
              <span class="w-1.5 h-1.5 rounded-full bg-brand-500 opacity-0 transition-opacity [.nav-link-active_&]:opacity-100"></span>
            </a>
          }

          <!-- Quick actions section -->
          <div class="pt-4 mt-2 border-t border-surface-100">
            <p class="text-xs font-semibold text-surface-400 uppercase tracking-widest px-3 mb-2">Quick Actions</p>
            <a
              routerLink="/surveys/new"
              class="nav-link text-brand-700 hover:bg-brand-50 hover:text-brand-800"
              (click)="closeSidebarOnMobile()"
            >
              <span class="w-5 text-center flex-shrink-0">
                <svg class="w-4 h-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
                </svg>
              </span>
              <span class="flex-1">New Survey</span>
            </a>
          </div>
        </nav>

        <!-- User card -->
        <div class="p-3 border-t border-surface-100 flex-shrink-0">
          <div class="flex items-center gap-3 rounded-xl p-3 bg-surface-50 hover:bg-surface-100 transition-colors">
            <!-- Avatar -->
            <div class="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-sm">
              {{ userInitial() }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-surface-900 truncate leading-none mb-0.5">
                {{ auth.user()?.username }}
              </p>
              <div class="flex items-center gap-1.5">
                <span class="inline-block w-1.5 h-1.5 rounded-full"
                  [class]="auth.isAdmin() ? 'bg-brand-500' : 'bg-emerald-500'"></span>
                <span class="text-xs text-surface-400">{{ auth.user()?.role }}</span>
              </div>
            </div>
            <button
              (click)="auth.logout()"
              class="w-8 h-8 rounded-lg flex items-center justify-center text-surface-400 hover:text-red-500 hover:bg-red-50 transition-all"
              title="Sign out"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      <!-- ── Main ──────────────────────────────────────── -->
      <div class="main-content flex-1 flex flex-col overflow-hidden">

        <!-- Sticky top header -->
        <header class="sticky top-0 z-10 h-14 bg-white/90 backdrop-blur-md border-b border-surface-100 flex items-center px-4 lg:px-6 gap-3 flex-shrink-0">

          <!-- Mobile menu button -->
          <button
            class="w-9 h-9 flex items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 transition-colors lg:hidden flex-shrink-0"
            (click)="sidebarOpen.set(!sidebarOpen())"
            aria-label="Toggle menu"
          >
            @if (sidebarOpen()) {
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            } @else {
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            }
          </button>

          <!-- Breadcrumb / page title area (filled by page itself via title) -->
          <div class="flex-1"></div>

          <!-- Right side: role badge + username -->
          <div class="hidden sm:flex items-center gap-3">
            <span class="text-xs px-2.5 py-1 rounded-full font-semibold"
              [class]="auth.isAdmin()
                ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200'
                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'"
            >
              {{ auth.user()?.role }}
            </span>
            <div class="h-5 w-px bg-surface-200"></div>
            <span class="text-sm text-surface-600 font-medium">{{ auth.user()?.username }}</span>
          </div>

          <!-- Mobile: just avatar -->
          <div class="sm:hidden">
            <div class="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-xs">
              {{ userInitial() }}
            </div>
          </div>
        </header>

        <!-- Page content -->
        <main class="flex-1 overflow-y-auto scrollbar-thin">
          <div class="p-4 lg:p-6 max-w-7xl mx-auto">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly sidebarOpen = signal(false);

  private readonly navItems: NavItem[] = [
    { label: 'Dashboard', icon: '▦',  path: '/dashboard' },
    { label: 'Surveys',   icon: '☰',  path: '/surveys' },
    { label: 'Admin',     icon: '⚙',  path: '/admin', adminOnly: true }
  ];

  visibleNavItems() {
    return this.navItems.filter(i => !i.adminOnly || this.auth.isAdmin());
  }

  userInitial(): string {
    return (this.auth.user()?.username?.[0] ?? 'U').toUpperCase();
  }

  closeSidebarOnMobile(): void {
    if (window.innerWidth < 1024) this.sidebarOpen.set(false);
  }

  @HostListener('window:resize')
  onResize(): void {
    if (window.innerWidth >= 1024) this.sidebarOpen.set(false);
  }
}