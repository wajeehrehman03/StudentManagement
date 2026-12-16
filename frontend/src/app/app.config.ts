import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideIcons } from '@ng-icons/core';
import {
  lucideActivity,
  lucideArrowRight,
  lucideBell,
  lucideBookOpen,
  lucideChartLine,
  lucideCheck,
  lucideChevronLeft,
  lucideChevronRight,
  lucideEye,
  lucideEyeOff,
  lucideGraduationCap,
  lucideHistory,
  lucideLayoutDashboard,
  lucideLockKeyhole,
  lucideMenu,
  lucideMonitor,
  lucideMoon,
  lucidePanelLeftClose,
  lucidePanelLeftOpen,
  lucidePencil,
  lucidePlus,
  lucideRefreshCw,
  lucideSearch,
  lucideShield,
  lucideShieldCheck,
  lucideSun,
  lucideTrash2,
  lucideUsers,
  lucideX
} from '@ng-icons/lucide';
import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideIcons({
      lucideActivity,
      lucideArrowRight,
      lucideBell,
      lucideBookOpen,
      lucideChartLine,
      lucideCheck,
      lucideChevronLeft,
      lucideChevronRight,
      lucideEye,
      lucideEyeOff,
      lucideGraduationCap,
      lucideHistory,
      lucideLayoutDashboard,
      lucideLockKeyhole,
      lucideMenu,
      lucideMonitor,
      lucideMoon,
      lucidePanelLeftClose,
      lucidePanelLeftOpen,
      lucidePencil,
      lucidePlus,
      lucideRefreshCw,
      lucideSearch,
      lucideShield,
      lucideShieldCheck,
      lucideSun,
      lucideTrash2,
      lucideUsers,
      lucideX
    })
  ]
};