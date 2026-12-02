import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { ToastService } from '../core/toast.service';
import { passwordsMatch } from './register';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule],
  template: `
    <h1 class="h3 mb-4">My account</h1>
    <div class="card" style="max-width: 520px">
      <div class="card-body">
        <p class="text-body-secondary">Signed in as <strong>{{ auth.userName() }}</strong></p>
        <h2 class="h6 mt-4 mb-3">Change password</h2>

        @if (error()) {
          <div class="alert alert-danger py-2" role="alert">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="mb-3">
            <label class="form-label" for="current">Current password</label>
            <input id="current" type="password" class="form-control" formControlName="currentPassword" autocomplete="current-password"
                   [class.is-invalid]="invalid('currentPassword')" />
            <div class="invalid-feedback">Enter your current password.</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="new">New password</label>
            <input id="new" type="password" class="form-control" formControlName="password" autocomplete="new-password"
                   [class.is-invalid]="invalid('password')" />
            <div class="invalid-feedback">Use at least 8 characters.</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="confirm">Confirm new password</label>
            <input id="confirm" type="password" class="form-control" formControlName="confirm" autocomplete="new-password"
                   [class.is-invalid]="invalid('confirm') || (form.hasError('mismatch') && form.controls.confirm.touched)" />
            <div class="invalid-feedback">Passwords do not match.</div>
          </div>
          <button class="btn btn-primary" type="submit" [disabled]="busy()">
            @if (busy()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            }
            Update password
          </button>
        </form>
      </div>
    </div>
  `,
})
export class AccountPage {
  protected readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected invalid(name: 'currentPassword' | 'password' | 'confirm'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const { currentPassword, password } = this.form.getRawValue();
    this.auth.changePassword(currentPassword, password).subscribe({
      next: () => {
        this.toasts.success('Password updated.');
        this.form.reset();
        this.busy.set(false);
      },
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
