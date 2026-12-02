import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse } from './models';
import { ToastService } from './toast.service';

const STORAGE_KEY = 'ee.session';

interface Session {
  token: string;
  userName: string;
  expiresAt: number; // epoch ms
}

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s.expiresAt > Date.now() ? s : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  private readonly session = signal<Session | null>(readSession());

  readonly userName = computed(() => this.session()?.userName ?? '');

  /** The bearer token, or null when there is no session or it has expired. */
  token(): string | null {
    const s = this.session();
    if (!s) return null;
    if (s.expiresAt <= Date.now()) {
      this.clear();
      return null;
    }
    return s.token;
  }

  isLoggedIn(): boolean {
    return this.token() !== null;
  }

  login(userName: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { userName, password }).pipe(tap((r) => this.store(r)));
  }

  register(userName: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', { userName, password }).pipe(tap((r) => this.store(r)));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>('/api/auth/change-password', { currentPassword, newPassword });
  }

  /** Ends the session. `expired` shows a notice and remembers where the user was. */
  logout(expired = false): void {
    const returnUrl = this.router.url;
    this.clear();
    if (expired) this.toasts.info('Your session has expired. Please sign in again.');
    void this.router.navigate(['/login'], {
      queryParams: expired && !returnUrl.startsWith('/login') ? { returnUrl } : {},
    });
  }

  private store(r: AuthResponse): void {
    const s: Session = { token: r.token, userName: r.userName, expiresAt: Date.parse(r.expiresAtUtc) };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* storage unavailable: session lives in memory only */
    }
    this.session.set(s);
  }

  private clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    this.session.set(null);
  }
}
