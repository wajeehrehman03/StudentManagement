import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack" aria-live="polite">
      <div *ngFor="let toast of toastService.toasts()" class="toast-item" [ngClass]="'toast-' + toast.variant">
        <div class="toast-dot"></div>
        <div class="toast-copy">
          <strong>{{ toast.title }}</strong>
          <span *ngIf="toast.message">{{ toast.message }}</span>
        </div>
        <button type="button" class="toast-close" aria-label="Dismiss" (click)="toastService.dismiss(toast.id)">&times;</button>
      </div>
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 360px;
    }
    @media (max-width: 768px) {
      .toast-stack {
        left: 12px;
        right: 12px;
        bottom: 76px;
        max-width: none;
      }
    }
    .toast-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 14px 16px;
      box-shadow: var(--shadow-floating);
      animation: toastSlide 180ms ease-out;
    }
    .toast-success {
      border-color: var(--success-border);
    }
    .toast-success .toast-copy strong {
      color: var(--success);
    }
    .toast-dot {
      width: 10px;
      height: 10px;
      border-radius: 999px;
      margin-top: 5px;
      flex-shrink: 0;
    }
    .toast-success .toast-dot { background: var(--success); }
    .toast-error .toast-dot { background: var(--danger); }
    .toast-warning .toast-dot { background: var(--warning); }
    .toast-info .toast-dot { background: var(--info); }
    .toast-copy {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .toast-copy strong { color: var(--text-primary); }
    .toast-copy span { color: var(--text-muted); }
    .toast-close {
      border: none;
      background: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0 4px;
    }
    @keyframes toastSlide {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ToastContainerComponent {
  toastService = inject(ToastService);
}