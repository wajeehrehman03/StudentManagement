import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIconComponent } from '@ng-icons/core';

@Component({
  selector: 'app-icon-button',
  standalone: true,
  imports: [CommonModule, NgIconComponent],
  template: `
    <button
      type="button"
      class="ghost-icon-btn"
      [ngClass]="'variant-' + variant"
      [disabled]="disabled"
      [attr.aria-label]="ariaLabel"
      [title]="tooltip || ariaLabel"
      (click)="clicked.emit($event)"
    >
      <ng-icon [name]="iconName" [class.spinning]="spinning" size="18px" aria-hidden="true"></ng-icon>
    </button>
  `,
  styles: [`
    .ghost-icon-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease, transform 120ms ease;
    }
    ng-icon {
      display: inline-flex;
      width: 18px;
      height: 18px;
    }
    .ghost-icon-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .ghost-icon-btn:active:not(:disabled) {
      transform: scale(0.93);
    }
    .variant-primary:hover:not(:disabled) {
      background: var(--primary-tint);
      border-color: var(--primary-border);
      color: var(--primary-solid);
    }
    .variant-danger:hover:not(:disabled) {
      background: var(--danger-bg);
      border-color: var(--danger-border);
      color: var(--danger);
    }
    .variant-neutral:hover:not(:disabled) {
      background: var(--surface-elevated);
      border-color: var(--border-subtle);
      color: var(--text-primary);
    }
    @keyframes spinIcon {
      to { transform: rotate(360deg); }
    }
    .spinning {
      animation: spinIcon 0.8s linear infinite;
    }
  `]
})
export class IconButtonComponent {
  @Input({ required: true }) icon!: 'pencil' | 'trash' | 'refresh' | 'eye';
  @Input({ required: true }) ariaLabel!: string;
  @Input() tooltip = '';
  @Input() variant: 'primary' | 'danger' | 'neutral' = 'neutral';
  @Input() spinning = false;
  @Input() disabled = false;
  @Output() clicked = new EventEmitter<MouseEvent>();

  get iconName(): string {
    switch (this.icon) {
      case 'pencil':
        return 'lucidePencil';
      case 'trash':
        return 'lucideTrash2';
      case 'refresh':
        return 'lucideRefreshCw';
      case 'eye':
        return 'lucideEye';
    }
  }
}