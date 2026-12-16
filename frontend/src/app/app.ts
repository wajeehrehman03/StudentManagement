import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ThemeService } from './core/theme.service';
import { ToastContainerComponent } from './shared/ui/toast-container.compnent';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, ToastContainerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  readonly showPublicNavigation = signal(this.isPublicRoute(this.router.url));

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.showPublicNavigation.set(this.isPublicRoute(event.urlAfterRedirects));
      }
    });
  }

  private isPublicRoute(url: string): boolean {
    return !url.startsWith('/portal') && !url.startsWith('/login');
  }
}