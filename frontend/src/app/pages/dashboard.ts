import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Dashboard } from '../core/models';
import { EmptyStateComponent } from '../shared/ui';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, EmptyStateComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 mb-0">Dashboard</h1>
      <a class="btn btn-primary" routerLink="/equipment" [queryParams]="{ add: 1 }"><i class="bi bi-plus-lg me-1"></i>Add equipment</a>
    </div>

    @if (error()) {
      <div class="alert alert-danger d-flex justify-content-between align-items-center">
        {{ error() }}
        <button class="btn btn-sm btn-outline-danger" (click)="load()">Retry</button>
      </div>
    } @else if (!data()) {
      <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
    } @else {
      @let d = data()!;
      <div class="row g-3 mb-4">
        <div class="col-12 col-md-4">
          <a routerLink="/equipment" class="text-decoration-none">
            <div class="card stat-card h-100">
              <div class="card-body d-flex align-items-center gap-3">
                <div class="stat-icon bg-primary-subtle text-primary"><i class="bi bi-cpu"></i></div>
                <div><div class="stat-value">{{ d.equipmentCount }}</div><div class="text-body-secondary">Equipment items</div></div>
              </div>
            </div>
          </a>
        </div>
        <div class="col-6 col-md-4">
          <a routerLink="/categories" class="text-decoration-none">
            <div class="card stat-card h-100">
              <div class="card-body d-flex align-items-center gap-3">
                <div class="stat-icon bg-success-subtle text-success"><i class="bi bi-tags"></i></div>
                <div><div class="stat-value">{{ d.categoryCount }}</div><div class="text-body-secondary">Categories</div></div>
              </div>
            </div>
          </a>
        </div>
        <div class="col-6 col-md-4">
          <a routerLink="/groups" class="text-decoration-none">
            <div class="card stat-card h-100">
              <div class="card-body d-flex align-items-center gap-3">
                <div class="stat-icon bg-warning-subtle text-warning-emphasis"><i class="bi bi-collection"></i></div>
                <div><div class="stat-value">{{ d.groupCount }}</div><div class="text-body-secondary">Groups</div></div>
              </div>
            </div>
          </a>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-12 col-lg-6">
          <div class="card h-100">
            <div class="card-header fw-semibold">Equipment by category</div>
            <div class="card-body">
              @for (c of d.equipmentByCategory; track c.name) {
                <div class="mb-3">
                  <div class="d-flex justify-content-between small mb-1">
                    <span>{{ c.name }}</span><span class="text-body-secondary">{{ c.equipmentCount }}</span>
                  </div>
                  <div class="progress" role="progressbar" [attr.aria-valuenow]="c.equipmentCount" style="height: 8px">
                    <div class="progress-bar" [style.width.%]="percent(c.equipmentCount)"></div>
                  </div>
                </div>
              } @empty {
                <app-empty icon="bi-tags" title="No categories yet" hint="Create a category to start organising equipment.">
                  <a class="btn btn-sm btn-outline-primary" routerLink="/categories">Add a category</a>
                </app-empty>
              }
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-6">
          <div class="card h-100">
            <div class="card-header fw-semibold">Recently added</div>
            <ul class="list-group list-group-flush">
              @for (e of d.recentEquipment; track e.id) {
                <li class="list-group-item d-flex justify-content-between align-items-start">
                  <div>
                    <div class="fw-medium">{{ e.name }}</div>
                    <small class="text-body-secondary">{{ e.categoryName }} · {{ e.groupName }} · {{ e.partId }}</small>
                  </div>
                  <small class="text-body-secondary text-nowrap">{{ e.createdAtUtc | date: 'mediumDate' }}</small>
                </li>
              } @empty {
                <li class="list-group-item">
                  <app-empty icon="bi-cpu" title="No equipment yet" hint="Added items will show up here." />
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
    }
  `,
})
export class DashboardPage {
  private readonly api = inject(ApiService);

  protected readonly data = signal<Dashboard | null>(null);
  protected readonly error = signal('');

  private readonly max = computed(() => Math.max(1, ...(this.data()?.equipmentByCategory.map((c) => c.equipmentCount) ?? [1])));

  constructor() {
    this.load();
  }

  protected percent(count: number): number {
    return (count / this.max()) * 100;
  }

  protected load(): void {
    this.error.set('');
    this.api.dashboard().subscribe({
      next: (d) => this.data.set(d),
      error: (e: unknown) => this.error.set(errorMessage(e)),
    });
  }
}
