import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Category } from '../core/models';
import { ToastService } from '../core/toast.service';
import { AutofocusDirective, ConfirmDialogComponent, EmptyStateComponent, ModalComponent } from '../shared/ui';

@Component({
  selector: 'app-categories',
  imports: [ReactiveFormsModule, RouterLink, ModalComponent, ConfirmDialogComponent, EmptyStateComponent, AutofocusDirective],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 mb-0">Categories</h1>
      <button class="btn btn-primary" (click)="openForm()"><i class="bi bi-plus-lg me-1"></i>Add category</button>
    </div>

    <div class="card">
      @if (loading()) {
        <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      } @else if (items().length === 0) {
        <app-empty icon="bi-tags" title="No categories yet" hint="Categories are the top level of your equipment hierarchy, e.g. Lighting or Cabling.">
          <button class="btn btn-primary btn-sm" (click)="openForm()">Add the first category</button>
        </app-empty>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr><th>Name</th><th class="text-center">Groups</th><th class="text-end">Actions</th></tr>
            </thead>
            <tbody>
              @for (c of items(); track c.id) {
                <tr>
                  <td class="fw-medium">{{ c.name }}</td>
                  <td class="text-center">
                    <a class="badge text-bg-secondary text-decoration-none" routerLink="/groups">{{ c.groupCount }}</a>
                  </td>
                  <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="openForm(c)" aria-label="Edit"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger" (click)="deleting.set(c)" aria-label="Delete"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (formOpen()) {
      <app-modal [title]="editing() ? 'Edit category' : 'Add category'" (closed)="closeForm()">
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="modal-body">
            @if (formError()) {
              <div class="alert alert-danger py-2">{{ formError() }}</div>
            }
            <label class="form-label" for="name">Name</label>
            <input id="name" appAutofocus class="form-control" formControlName="name" maxlength="100"
                   [class.is-invalid]="form.controls.name.invalid && form.controls.name.touched" />
            <div class="invalid-feedback">Enter a name (2–100 characters).</div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">
              @if (busy()) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              }
              {{ editing() ? 'Save changes' : 'Add category' }}
            </button>
          </div>
        </form>
      </app-modal>
    }

    @if (deleting(); as target) {
      <app-confirm title="Delete category" [busy]="busy()" (confirmed)="remove(target)" (cancelled)="deleting.set(null)">
        Delete the category <strong>{{ target.name }}</strong>? This cannot be undone.
        @if (target.groupCount > 0) {
          <div class="alert alert-warning mt-3 mb-0 py-2">
            It still has {{ target.groupCount }} group(s). Remove or move them first, otherwise the delete will be refused.
          </div>
        }
      </app-confirm>
    }
  `,
})
export class CategoriesPage {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  protected readonly items = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Category | null>(null);
  protected readonly formError = signal('');
  protected readonly deleting = signal<Category | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  constructor() {
    this.load();
  }

  private load(): void {
    this.api.categories().subscribe({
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

  protected openForm(category?: Category): void {
    this.editing.set(category ?? null);
    this.form.reset({ name: category?.name ?? '' });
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
    const name = this.form.getRawValue().name;
    const target = this.editing();
    this.busy.set(true);
    this.formError.set('');
    const request = target ? this.api.updateCategory(target.id, name) : this.api.createCategory(name);
    request.subscribe({
      next: () => {
        this.toasts.success(target ? 'Category updated.' : 'Category added.');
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

  protected remove(category: Category): void {
    this.busy.set(true);
    this.api.deleteCategory(category.id).subscribe({
      next: () => {
        this.toasts.success('Category deleted.');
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
