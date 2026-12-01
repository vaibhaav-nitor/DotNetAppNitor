import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { ToastService } from '../core/toast.service';

export function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const a = group.get('password')?.value;
  const b = group.get('confirm')?.value;
  return a && b && a !== b ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrap">
      <div class="card auth-card shadow-sm">
        <div class="card-body p-4">
          <div class="text-center mb-4">
            <i class="bi bi-person-plus-fill text-primary fs-1"></i>
            <h1 class="h4 mt-1">Create your account</h1>
          </div>

          @if (error()) {
            <div class="alert alert-danger py-2" role="alert">{{ error() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="userName">User name</label>
              <input id="userName" class="form-control" formControlName="userName" autocomplete="username"
                     [class.is-invalid]="invalid('userName')" />
              <div class="invalid-feedback">3–50 characters: letters, numbers and . _ &#64; - only.</div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="password">Password</label>
              <input id="password" type="password" class="form-control" formControlName="password" autocomplete="new-password"
                     [class.is-invalid]="invalid('password')" />
              <div class="invalid-feedback">Use at least 8 characters.</div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="confirm">Confirm password</label>
              <input id="confirm" type="password" class="form-control" formControlName="confirm" autocomplete="new-password"
                     [class.is-invalid]="invalid('confirm') || (form.hasError('mismatch') && form.controls.confirm.touched)" />
              <div class="invalid-feedback">Passwords do not match.</div>
            </div>
            <button class="btn btn-primary w-100" type="submit" [disabled]="busy()">
              @if (busy()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
              }
              Create account
            </button>
          </form>

          <p class="text-center mt-3 mb-0 small">
            Already registered? <a routerLink="/login">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      userName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50), Validators.pattern(/^[A-Za-z0-9._@-]+$/)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected invalid(name: 'userName' | 'password' | 'confirm'): boolean {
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
    const { userName, password } = this.form.getRawValue();
    this.auth.register(userName, password).subscribe({
      next: () => {
        this.toasts.success('Account created. Welcome!');
        void this.router.navigateByUrl('/dashboard');
      },
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
