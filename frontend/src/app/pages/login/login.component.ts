import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIconComponent } from '@ng-icons/core';
import { ToastService } from '../../core/toast.service';
import { AuthService } from '../../services/auth.service';
import { LoginPayload, RegisterPayload } from '../../models/auth.model';
import { CardComponent } from '../../shared/ui/card.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CardComponent, CommonModule, FormsModule, NgIconComponent, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toastService = inject(ToastService);

  isRegister = false;
  isSubmitting = false;
  showLoginPassword = false;
  showRegisterPassword = false;
  registerSuccessMessage = '';
  readonly passwordPattern = '^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$';
  readonly viewerRestrictionMessage =
    'Access Restricted: Your account currently has Viewer status. Please contact an Admin or SuperAdmin to request Student Portal access.';
  errorMessage = this.getInitialErrorMessage();
  infoMessage = this.getInitialInfoMessage();

  loginModel: LoginPayload = { email: '', password: '' };
  registerModel: RegisterPayload = { fullName: '', email: '', password: '' };

  get regHasMinLength(): boolean {
    return this.registerModel.password.length >= 8;
  }
  get regHasUppercase(): boolean {
    return /[A-Z]/.test(this.registerModel.password);
  }
  get regHasNumber(): boolean {
    return /\d/.test(this.registerModel.password);
  }
  get regHasSpecial(): boolean {
    return /[^A-Za-z0-9]/.test(this.registerModel.password);
  }

  toggleLoginPassword(): void {
    this.showLoginPassword = !this.showLoginPassword;
  }

  toggleRegisterPassword(): void {
    this.showRegisterPassword = !this.showRegisterPassword;
  }

  submitLogin(): void {
    this.errorMessage = '';
    this.infoMessage = '';
    this.isSubmitting = true;
    this.authService.login(this.loginModel).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.showLoginPassword = false;
        if (this.authService.userRole() === 'Viewer') {
          this.errorMessage = this.viewerRestrictionMessage;
          void this.router.navigate(['/login'], { queryParams: { denied: 'viewer' } });
          return;
        }
        this.toastService.success('Logged in successfully', 'Welcome to your workspace.');
        void this.router.navigate(['/portal']);
      },
      error: (error) => {
        this.isSubmitting = false;
        if (error.status === 423) {
          this.errorMessage =
            error.error?.message ||
            'Account Locked: Too many failed login attempts. Please wait 15 minutes before trying again.';
          return;
        }
        this.errorMessage =
          error.status === 403
            ? 'Access denied: your account has insufficient permissions.'
            : error.error?.message || 'Login failed. Check your email and password.';
      }
    });
  }

  submitRegister(): void {
    this.errorMessage = '';
    this.infoMessage = '';
    this.registerSuccessMessage = '';
    this.isSubmitting = true;
    this.authService.register(this.registerModel).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.showRegisterPassword = false;
        this.registerSuccessMessage = 'Account created successfully. Please sign in.';
        this.isRegister = false;
        this.registerModel = { fullName: '', email: '', password: '' };
      },
      error: (error) => {
        this.isSubmitting = false;
        this.errorMessage =
          error.status === 403
            ? 'Access denied: your account has insufficient permissions.'
            : error.error?.message || 'Registration failed. Check the entered information.';
      }
    });
  }

  switchMode(register: boolean): void {
    this.isRegister = register;
    this.showLoginPassword = false;
    this.showRegisterPassword = false;
    this.errorMessage = this.getInitialErrorMessage();
    this.infoMessage = this.getInitialInfoMessage();
    this.registerSuccessMessage = '';
  }

  private getInitialErrorMessage(): string {
    const denied = this.route.snapshot.queryParamMap.get('denied') === 'viewer';
    return denied ? this.viewerRestrictionMessage : '';
  }

  private getInitialInfoMessage(): string {
    const promptLogin = this.route.snapshot.queryParamMap.get('prompt') === 'login';
    return promptLogin ? 'Please sign in or create an account to access the Student Portal.' : '';
  }
}