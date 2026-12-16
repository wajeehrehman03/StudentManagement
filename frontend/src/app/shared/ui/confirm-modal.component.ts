import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIconComponent } from '@ng-icons/core';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule, NgIconComponent],
  template: `
    <div *ngIf="isOpen" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title" (click)="onBackdrop($event)">
      <div class="modal-card">
        <div class="modal-top">
          <div class="danger-tile" aria-hidden="true">
            <ng-icon name="lucideTrash2" size="20px" aria-hidden="true"></ng-icon>
          </div>
          <div>
            <h3 id="confirm-modal-title">{{ title }}</h3>
            <p>{{ message }}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-ghost" (click)="cancelled.emit()">Cancel</button>
          <button type="button" class="btn-danger" (click)="confirmed.emit()">{{ confirmLabel }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: var(--overlay-scrim);
      backdrop-filter: blur(4px);
      display: grid;
      place-items: center;
      padding: 16px;
      animation: modalFade 150ms ease-out;
    }
    .modal-card {
      width: min(440px, 100%);
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: 20px;
      padding: 24px;
      box-shadow: var(--shadow-floating);
    }
    .modal-top {
      display: flex;
      gap: 16px;
      align-items: flex-start;
    }
    .danger-tile {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: var(--danger-bg);
      border: 1px solid var(--danger-border);
      color: var(--danger);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    h3 {
      margin: 0 0 6px;
      color: var(--text-primary);
    }
    p {
      margin: 0;
      color: var(--text-muted);
    }
    .modal-actions {
      margin-top: 24px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn-ghost,
    .btn-danger {
      height: 40px;
      padding: 0 16px;
      border-radius: 10px;
      cursor: pointer;
      transition: all 150ms ease;
    }
    .btn-ghost {
      background: var(--surface-elevated);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
    }
    .btn-danger {
      background: var(--danger);
      border: 1px solid var(--danger);
      color: var(--primary-contrast);
    }
    .btn-danger:hover {
      filter: brightness(0.92);
    }
    @keyframes modalFade {
      from { opacity: 0; transform: scale(0.97); }
      to { opacity: 1; transform: scale(1); }
    }
  `]
})
export class ConfirmModalComponent {
  @Input() isOpen = false;
  @Input() title = 'Confirm Deletion';
  @Input() message = 'Are you sure you want to delete this item?';
  @Input() confirmLabel = 'Delete';
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.isOpen) this.cancelled.emit();
  }

  onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cancelled.emit();
  }
}