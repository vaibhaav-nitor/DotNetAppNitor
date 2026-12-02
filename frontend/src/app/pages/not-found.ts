import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="auth-wrap text-center">
      <div>
        <i class="bi bi-plug display-1 text-body-secondary"></i>
        <h1 class="h3 mt-2">Page not found</h1>
        <p class="text-body-secondary">The page you are looking for does not exist.</p>
        <a class="btn btn-primary" routerLink="/dashboard">Back to dashboard</a>
      </div>
    </div>
  `,
})
export class NotFoundPage {}
