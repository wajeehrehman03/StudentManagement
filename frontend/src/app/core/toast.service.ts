import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: number;
  title: string;
  message?: string;
  variant: ToastVariant;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private counter = 0;
  readonly toasts = signal<ToastItem[]>([]);

  show(title: string, variant: ToastVariant = 'info', message?: string, durationMs = 4000): void {
    const id = ++this.counter;
    this.toasts.update((list) => [...list, { id, title, message, variant }]);

    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  success(title: string, message?: string): void {
    this.show(title, 'success', message, 6000);
  }

  error(title: string, message?: string): void {
    this.show(title, 'error', message, 5500);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}