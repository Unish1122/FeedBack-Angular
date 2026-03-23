import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';
import { Toast } from '../../models';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="toast card flex items-start gap-3 p-4 shadow-modal fade-in"
          [class]="toastClass(toast)"
        >
          <span class="text-lg leading-none mt-0.5">{{ toastIcon(toast) }}</span>
          <span class="flex-1 text-sm font-medium">{{ toast.message }}</span>
          <button
            (click)="toastService.dismiss(toast.id)"
            class="text-current opacity-50 hover:opacity-100 transition-opacity ml-2 text-lg leading-none"
          >×</button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  toastClass(toast: Toast): string {
    const map: Record<string, string> = {
      success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      error: 'bg-red-50 text-red-800 border-red-200',
      warning: 'bg-amber-50 text-amber-800 border-amber-200',
      info: 'bg-blue-50 text-blue-800 border-blue-200'
    };
    return map[toast.type] ?? map['info'];
  }

  toastIcon(toast: Toast): string {
    const map: Record<string, string> = {
      success: '✓', error: '✕', warning: '⚠', info: 'ℹ'
    };
    return map[toast.type] ?? 'ℹ';
  }
}
