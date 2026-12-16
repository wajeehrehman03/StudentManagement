import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article class="saas-card" [class.interactive]="interactive" [class.no-body-pad]="noBodyPadding">
      <header *ngIf="title || subtitle || hasHeaderSlot" class="saas-card-header">
        <div class="saas-card-titles">
          <span *ngIf="eyebrow" class="saas-card-eyebrow">{{ eyebrow }}</span>
          <h2 *ngIf="title" class="saas-card-title">{{ title }}</h2>
          <p *ngIf="subtitle" class="saas-card-subtitle">{{ subtitle }}</p>
        </div>
        <div class="saas-card-actions">
          <ng-content select="[card-actions]"></ng-content>
        </div>
      </header>

      <div class="saas-card-body">
        <ng-content></ng-content>
      </div>

      <footer *ngIf="hasFooter" class="saas-card-footer">
        <ng-content select="[card-footer]"></ng-content>
      </footer>
    </article>
  `,
  styles: [`
    :host {
      display: block;
    }

    .saas-card {
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: 20px;
      padding: 24px;
      box-shadow: var(--shadow-card);
      transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease, background-color 180ms ease;
    }
    .saas-card.no-body-pad {
      padding: 0;
    }
    .saas-card.interactive:hover {
      border-color: var(--primary-border);
      transform: translateY(-2px);
    }
    .saas-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 16px;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .saas-card-eyebrow {
      display: block;
      color: var(--primary-solid);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 4px;
    }
    .saas-card-title {
      margin: 0;
      color: var(--text-primary);
    }
    .saas-card-subtitle {
      margin: 4px 0 0;
      color: var(--text-muted);
    }
    .saas-card-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .saas-card-footer {
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
    }
  `]
})
export class CardComponent {
  @Input() eyebrow = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() interactive = false;
  @Input() noBodyPadding = false;
  @Input() hasHeaderSlot = false;
  @Input() hasFooter = false;
}