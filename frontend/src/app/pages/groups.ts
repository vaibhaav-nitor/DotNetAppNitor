import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Category, Group } from '../core/models';
import { ToastService } from '../core/toast.service';
import { AutofocusDirective, ConfirmDialogComponent, EmptyStateComponent, ModalComponent } from '../shared/ui';

@Component({
  selector: 'app-groups',
  imports: [ReactiveFormsModule, RouterLink, ModalComponent, ConfirmDialogComponent, EmptyStateComponent, AutofocusDirective],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 mb-0">Groups</h1>
      <div class="d-flex gap-2">
        <select class="form-select" aria-label="Filter by category" [value]="categoryFilter() ?? ''" (change)="onFilter($event)">
          <option value="">All categories</option>
          @for (c of categories(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
        <button class="btn btn-primary text-nowrap" (click)="openForm()" [disabled]="categories().length === 0">
          <i class="bi bi-plus-lg me-1"></i>Add group
        </button>
      </div>
    </div>

    <div class="card">
      @if (loading()) {
        <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      } @else if (categories().length === 0) {
        <app-empty icon="bi-tags" title="Create a category first" hint="Every group belongs to a category.">
          <a class="btn btn-primary btn-sm" routerLink="/categories">Go to categories</a>
        </app-empty>
      } @else if (items().length === 0) {
        <app-empty icon="bi-collection" title="No groups found" hint="Groups split a category into smaller sets, e.g. Circuit Breakers.">
          <button class="btn btn-primary btn-sm" (click)="openForm()">Add a group</button>
        </app-empty>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr><th>Name</th><th>Category</th><th class="text-center">Equipment</th><th class="text-end">Actions</th></tr>
            </thead>
            <tbody>
              @for (g of items(); track g.id) {
                <tr>
                  <td class="fw-medium">{{ g.name }}</td>
                  <td><span class="badge text-bg-light border">{{ g.categoryName }}</span></td>
                  <td class="text-center"><span class="badge text-bg-secondary">{{ g.equipmentCount }}</span></td>
                  <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="openForm(g)" aria-label="Edit"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger" (click)="deleting.set(g)" aria-label="Delete"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (formOpen()) {
      <app-modal [title]="editing() ? 'Edit group' : 'Add group'" (closed)="closeForm()">
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="modal-body">
            @if (formError()) {
              <div class="alert alert-danger py-2">{{ formError() }}</div>
            }
            <div class="mb-3">
              <label class="form-label" for="category">Category</label>
              <select id="category" class="form-select" formControlName="categoryId"
                      [class.is-invalid]="form.controls.categoryId.invalid && form.controls.categoryId.touched">
                <option [ngValue]="0" disabled>Choose a category…</option>
                @for (c of categories(); track c.id) {
                  <option [ngValue]="c.id">{{ c.name }}</option>
                }
              </select>
              <div class="invalid-feedback">Please choose a category.</div>
            </div>
            <div>
              <label class="form-label" for="name">Group name</label>
              <input id="name" appAutofocus class="form-control" formControlName="name" maxlength="100"
                     [class.is-invalid]="form.controls.name.invalid && form.controls.name.touched" />
              <div class="invalid-feedback">Enter a name (2–100 characters).</div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">
              @if (busy()) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              }
              {{ editing() ? 'Save changes' : 'Add group' }}
            </button>
          </div>
        </form>
      </app-modal>
    }

    @if (deleting(); as target) {
      <app-confirm title="Delete group" [busy]="busy()" (confirmed)="remove(target)" (cancelled)="deleting.set(null)">
        Delete the group <strong>{{ target.name }}</strong>? This cannot be undone.
        @if (target.equipmentCount > 0) {
          <div class="alert alert-warning mt-3 mb-0 py-2">
            It still has {{ target.equipmentCount }} equipment item(s). Move or delete them first, otherwise the delete will be refused.
          </div>
        }
      </app-confirm>
    }
  `,
})
export class GroupsPage {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly items = signal<Group[]>([]);
  protected readonly categoryFilter = signal<number | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Group | null>(null);
  protected readonly formError = signal('');
  protected readonly deleting = signal<Group | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    categoryId: [0, [Validators.required, Validators.min(1)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  constructor() {
    this.api.categories().subscribe({
      next: (list) => this.categories.set(list),
      error: (e: unknown) => this.toasts.error(errorMessage(e)),
    });
    this.load();
  }

  private load(): void {
    this.api.groups(this.categoryFilter()).subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.toasts.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  protected onFilter(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.categoryFilter.set(value || null);
    this.load();
  }

  protected openForm(group?: Group): void {
    this.editing.set(group ?? null);
    this.form.reset({ categoryId: group?.categoryId ?? this.categoryFilter() ?? 0, name: group?.name ?? '' });
    this.formError.set('');
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    this.formOpen.set(false);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, categoryId } = this.form.getRawValue();
    const target = this.editing();
    this.busy.set(true);
    this.formError.set('');
    const request = target ? this.api.updateGroup(target.id, name, categoryId) : this.api.createGroup(name, categoryId);
    request.subscribe({
      next: () => {
        this.toasts.success(target ? 'Group updated.' : 'Group added.');
        this.busy.set(false);
        this.closeForm();
        this.load();
      },
      error: (e: unknown) => {
        this.formError.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }

  protected remove(group: Group): void {
    this.busy.set(true);
    this.api.deleteGroup(group.id).subscribe({
      next: () => {
        this.toasts.success('Group deleted.');
        this.busy.set(false);
        this.deleting.set(null);
        this.load();
      },
      error: (e: unknown) => {
        this.toasts.error(errorMessage(e));
        this.busy.set(false);
        this.deleting.set(null);
      },
    });
  }
}
