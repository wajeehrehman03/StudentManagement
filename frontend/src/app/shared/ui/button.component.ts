import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-button',
  standalone: true,
  template: `
    <button
      class="ui-button"
      [class.primary]="variant === 'primary'"
      [class.secondary]="variant === 'secondary'"
      [class.danger]="variant === 'danger'"
      [class.quiet]="variant === 'quiet'"
      [class.compact]="compact"
      [attr.type]="type"
      [attr.form]="form || null"
      [attr.aria-label]="ariaLabel || null"
      [disabled]="disabled"
    >
      <ng-content></ng-content>
    </button>
  `,
  styles: [`
    :host {
      display: inline-flex;
    }

    .ui-button {
      min-height: 40px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 0 16px;
      border: 1px solid transparent;
      border-radius: 12px;
      cursor: pointer;
      transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, opacity 160ms ease, transform 120ms ease;
    }

    .ui-button:hover:not(:disabled) {
      transform: translateY(-1px);
    }

    .ui-button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .primary {
      background: var(--primary-gradient);
      color: var(--primary-contrast);
    }

    .secondary {
      border-color: var(--border-subtle);
      background: var(--surface-elevated);
      color: var(--text-primary);
    }

    .secondary:hover:not(:disabled) {
      border-color: var(--primary-border);
      color: var(--primary-solid);
    }

    .danger {
      border-color: var(--danger);
      background: var(--danger);
      color: var(--primary-contrast);
    }

    .quiet {
      background: transparent;
      color: var(--text-secondary);
    }

    .quiet:hover:not(:disabled) {
      background: var(--surface-elevated);
    }

    .compact {
      min-height: 36px;
      padding: 0 12px;
      border-radius: 10px;
    }
  `]
})
export class ButtonComponent {
  @Input() variant: 'primary' | 'secondary' | 'danger' | 'quiet' = 'secondary';
  @Input() type: 'button' | 'submit' = 'button';
  @Input() disabled = false;
  @Input() compact = false;
  @Input() form = '';
  @Input() ariaLabel = '';
}
