import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIconComponent } from '@ng-icons/core';

@Component({
  selector: 'app-slide-over',
  standalone: true,
  imports: [CommonModule, NgIconComponent],
  template: `
    <div *ngIf="isOpen" class="drawer-backdrop" (click)="onBackdrop($event)">
      <aside class="drawer-panel" role="dialog" aria-modal="true" [attr.aria-label]="title">
        <header class="drawer-header">
          <div>
            <span *ngIf="eyebrow" class="drawer-eyebrow">{{ eyebrow }}</span>
            <h2 class="drawer-title">{{ title }}</h2>
            <p *ngIf="subtitle" class="drawer-subtitle">{{ subtitle }}</p>
          </div>
          <button type="button" class="close-btn" aria-label="Close panel" (click)="closed.emit()">
            <ng-icon name="lucideX" size="18px" aria-hidden="true"></ng-icon>
          </button>
        </header>

        <div class="drawer-body">
          <ng-content></ng-content>
        </div>

        <footer *ngIf="hasFooter" class="drawer-footer">
          <ng-content select="[drawer-footer]"></ng-content>
        </footer>
      </aside>
    </div>
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 900;
      background: var(--overlay-scrim);
      backdrop-filter: blur(4px);
      display: flex;
      justify-content: flex-end;
      animation: fadeBackdrop 160ms ease-out;
    }
    .drawer-panel {
      width: min(500px, 100vw);
      height: 100%;
      background: var(--surface-card);
      border-left: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-floating);
      display: flex;
      flex-direction: column;
      animation: slideInRight 200ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .drawer-header {
      padding: 24px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .drawer-eyebrow {
      display: block;
      color: var(--primary-solid);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 4px;
    }
    .drawer-title {
      margin: 0;
      color: var(--text-primary);
    }
    .drawer-subtitle {
      margin: 4px 0 0;
      color: var(--text-muted);
    }
    .close-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
      background: var(--surface-elevated);
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      cursor: pointer;
    }
    .close-btn:hover {
      color: var(--text-primary);
      border-color: var(--border-strong);
    }
    .drawer-body {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
    }
    .drawer-footer {
      padding: 16px 24px;
      border-top: 1px solid var(--border-subtle);
      background: var(--surface-card);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    @keyframes fadeBackdrop {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideInRight {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
  `]
})
export class SlideOverComponent {
  @Input() isOpen = false;
  @Input() eyebrow = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() hasFooter = true;
  @Output() closed = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) this.closed.emit();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}