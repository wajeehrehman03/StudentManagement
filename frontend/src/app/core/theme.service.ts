import { Injectable, signal, computed, effect } from '@angular/core';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly storageKey = 'educore_theme';
  private mediaQuery =
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  private systemDarkSignal = signal<boolean>(this.mediaQuery?.matches ?? false);
  readonly preference = signal<ThemePreference>(this.loadPreference());

  readonly resolvedTheme = computed<ResolvedTheme>(() => {
    const pref = this.preference();
    if (pref === 'system') {
      return this.systemDarkSignal() ? 'dark' : 'light';
    }
    return pref;
  });

  constructor() {
    this.mediaQuery?.addEventListener('change', (e) => {
      this.systemDarkSignal.set(e.matches);
    });

    effect(() => {
      const theme = this.resolvedTheme();
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme;
      }
    });
  }

  setPreference(pref: ThemePreference): void {
    this.preference.set(pref);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.storageKey, pref);
    }
  }

  cycleTheme(): void {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(this.preference()) + 1) % order.length];
    this.setPreference(next);
  }

  private loadPreference(): ThemePreference {
    if (typeof localStorage === 'undefined') return 'system';
    const raw = localStorage.getItem(this.storageKey);
    return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system';
  }
}