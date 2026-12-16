import { ChangeDetectorRef, Component, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { NgIconComponent } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { ChangePasswordPayload } from '../../models/auth.model';
import { AuthService } from '../../services/auth.service';
import { FormFieldComponent } from '../../shared/ui/form-field.component';
import { CardComponent } from '../../shared/ui/card.component';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CardComponent, CommonModule, FormsModule, FormFieldComponent, NgIconComponent, RouterLink],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.css'
})
export class ChangePasswordComponent {
  private authService = inject(AuthService);
  private changeDetector = inject(ChangeDetectorRef);
  private toastService = inject(ToastService);
  @ViewChild('passwordForm') private passwordForm?: NgForm;

  readonly passwordPattern = '^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$';
  formModel: ChangePasswordPayload = this.emptyPayload();
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmNewPassword = false;

  get passwordsMatch(): boolean {
    return this.formModel.newPassword === this.formModel.confirmNewPassword;
  }

  get hasMinLength(): boolean {
    return this.formModel.newPassword.length >= 8;
  }
  get hasUppercase(): boolean {
    return /[A-Z]/.test(this.formModel.newPassword);
  }
  get hasNumber(): boolean {
    return /\d/.test(this.formModel.newPassword);
  }
  get hasSpecial(): boolean {
    return /[^A-Za-z0-9]/.test(this.formModel.newPassword);
  }

  submit(): void {
    const form = this.passwordForm;
    if (this.isSubmitting) return;
    if (!form || form.invalid || !this.passwordsMatch) {
      form?.control.markAllAsTouched();
      this.changeDetector.markForCheck();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.authService.changePassword(this.formModel).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage = 'Password updated successfully.';
        this.toastService.success('Password changed successfully', 'Your password has been updated.');
        this.formModel = this.emptyPayload();
        this.passwordForm?.resetForm(this.formModel);
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.errorMessage = this.getBackendError(error);
        this.changeDetector.markForCheck();
      }
    });
  }

  private emptyPayload(): ChangePasswordPayload {
    return { currentPassword: '', newPassword: '', confirmNewPassword: '' };
  }

  private getBackendError(error: unknown): string {
    if (typeof error !== 'object' || error === null) {
      return 'Unable to update your password. Please try again.';
    }
    const httpError = error as {
      status?: number;
      error?: { message?: string; title?: string } | string;
    };
    if (typeof httpError.error === 'string') return httpError.error;
    return httpError.error?.message ||
      httpError.error?.title ||
      'Unable to update your password. Please try again.';
  }
}