import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg bg-body-tertiary border-bottom sticky-top">
      <div class="container">
        <a class="navbar-brand fw-semibold" routerLink="/dashboard">
          <i class="bi bi-lightning-charge-fill text-warning me-1"></i>Electric Equipment
        </a>
        <button class="navbar-toggler" type="button" aria-label="Toggle navigation" (click)="menuOpen.set(!menuOpen())">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" [class.show]="menuOpen()">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0" (click)="menuOpen.set(false)">
            <li class="nav-item">
              <a class="nav-link" routerLink="/dashboard" routerLinkActive="active"><i class="bi bi-speedometer2 me-1"></i>Dashboard</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/equipment" routerLinkActive="active"><i class="bi bi-cpu me-1"></i>Equipment</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/categories" routerLinkActive="active"><i class="bi bi-tags me-1"></i>Categories</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/groups" routerLinkActive="active"><i class="bi bi-collection me-1"></i>Groups</a>
            </li>
          </ul>

          <div class="d-flex align-items-center gap-2">
            <button class="btn btn-sm btn-outline-secondary" type="button" (click)="theme.toggle()"
                    [attr.aria-label]="theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'">
              <i class="bi" [class.bi-moon-stars]="theme.theme() === 'light'" [class.bi-sun]="theme.theme() === 'dark'"></i>
            </button>

            <div class="dropdown">
              <button class="btn btn-sm btn-outline-primary dropdown-toggle" type="button" (click)="userMenu.set(!userMenu())">
                <i class="bi bi-person-circle me-1"></i>{{ auth.userName() }}
              </button>
              <ul class="dropdown-menu dropdown-menu-end" [class.show]="userMenu()">
                <li>
                  <a class="dropdown-item" routerLink="/account" (click)="userMenu.set(false); menuOpen.set(false)">
                    <i class="bi bi-key me-2"></i>Change password
                  </a>
                </li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <button class="dropdown-item text-danger" type="button" (click)="auth.logout()">
                    <i class="bi bi-box-arrow-right me-2"></i>Sign out
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </nav>

    <main class="container py-4">
      <router-outlet />
    </main>
  `,
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly menuOpen = signal(false);
  protected readonly userMenu = signal(false);

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent): void {
    const dropdown = this.host.nativeElement.querySelector('.dropdown');
    if (this.userMenu() && dropdown && !dropdown.contains(e.target as Node)) this.userMenu.set(false);
  }
}
