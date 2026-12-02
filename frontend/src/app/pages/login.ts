import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrap">
      <div class="card auth-card shadow-sm">
        <div class="card-body p-4">
          <div class="text-center mb-4">
            <i class="bi bi-lightning-charge-fill text-warning fs-1"></i>
            <h1 class="h4 mt-1">Electric Equipment</h1>
            <p class="text-body-secondary mb-0">Sign in to manage your inventory</p>
          </div>

          @if (error()) {
            <div class="alert alert-danger py-2" role="alert">{{ error() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="userName">User name</label>
              <input id="userName" class="form-control" formControlName="userName" autocomplete="username"
                     [class.is-invalid]="invalid('userName')" />
              <div class="invalid-feedback">Please enter your user name.</div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="password">Password</label>
              <div class="input-group has-validation">
                <input id="password" class="form-control" formControlName="password" autocomplete="current-password"
                       [type]="showPassword() ? 'text' : 'password'" [class.is-invalid]="invalid('password')" />
                <button class="btn btn-outline-secondary" type="button" (click)="showPassword.set(!showPassword())"
                        [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'">
                  <i class="bi" [class.bi-eye]="!showPassword()" [class.bi-eye-slash]="showPassword()"></i>
                </button>
                <div class="invalid-feedback">Please enter your password.</div>
              </div>
            </div>
            <button class="btn btn-primary w-100" type="submit" [disabled]="busy()">
              @if (busy()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
              }
              Sign in
            </button>
          </form>

          <p class="text-center mt-3 mb-0 small">
            New here? <a routerLink="/register">Create an account</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Bound from the ?returnUrl= query parameter. */
  readonly returnUrl = input<string>();

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    userName: ['', Validators.required],
    password: ['', Validators.required],
  });

  protected invalid(name: 'userName' | 'password'): boolean {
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
    this.auth.login(userName, password).subscribe({
      next: () => {
        const target = this.returnUrl();
        // Only follow same-site relative paths.
        void this.router.navigateByUrl(target && target.startsWith('/') && !target.startsWith('//') ? target : '/dashboard');
      },
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
