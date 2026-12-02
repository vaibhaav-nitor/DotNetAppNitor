import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Category, Equipment, Group } from '../core/models';
import { ToastService } from '../core/toast.service';
import { AutofocusDirective, ConfirmDialogComponent, EmptyStateComponent, ModalComponent, PagerComponent } from '../shared/ui';

@Component({
  selector: 'app-equipment',
  imports: [
    ReactiveFormsModule, RouterLink, DatePipe,
    ModalComponent, ConfirmDialogComponent, EmptyStateComponent, PagerComponent, AutofocusDirective,
  ],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 mb-0">Equipment</h1>
      <button class="btn btn-primary" (click)="openForm()" [disabled]="groups().length === 0">
        <i class="bi bi-plus-lg me-1"></i>Add equipment
      </button>
    </div>

    <div class="card mb-3">
      <div class="card-body">
        <div class="row g-2">
          <div class="col-12 col-md-5">
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-search"></i></span>
              <input type="search" class="form-control" placeholder="Search by name or part ID…" aria-label="Search"
                     [value]="search()" (input)="onSearch($event)" />
            </div>
          </div>
          <div class="col-6 col-md-3">
            <select class="form-select" aria-label="Filter by category" [value]="categoryFilter() ?? ''" (change)="onCategoryFilter($event)">
              <option value="">All categories</option>
              @for (c of categories(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-3">
            <select class="form-select" aria-label="Filter by group" [value]="groupFilter() ?? ''" (change)="onGroupFilter($event)">
              <option value="">All groups</option>
              @for (g of filterGroups(); track g.id) {
                <option [value]="g.id">{{ g.name }}</option>
              }
            </select>
          </div>
          <div class="col-12 col-md-1 d-grid">
            <button class="btn btn-outline-secondary" (click)="clearFilters()" [disabled]="!hasFilters()" title="Clear filters" aria-label="Clear filters">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      @if (loading() && !result()) {
        <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      } @else if (categories().length === 0 || groups().length === 0) {
        <app-empty icon="bi-diagram-3" title="Set up categories and groups first"
                   hint="Equipment is organised as Category → Group. Create at least one of each.">
          <a class="btn btn-primary btn-sm me-2" routerLink="/categories">Categories</a>
          <a class="btn btn-outline-primary btn-sm" routerLink="/groups">Groups</a>
        </app-empty>
      } @else if (result()?.items?.length === 0) {
        @if (hasFilters()) {
          <app-empty icon="bi-search" title="No matching equipment" hint="Try a different search or clear the filters.">
            <button class="btn btn-outline-secondary btn-sm" (click)="clearFilters()">Clear filters</button>
          </app-empty>
        } @else {
          <app-empty icon="bi-cpu" title="No equipment yet" hint="Add your first item to get started.">
            <button class="btn btn-primary btn-sm" (click)="openForm()">Add equipment</button>
          </app-empty>
        }
      } @else {
        <div class="table-responsive" [class.opacity-50]="loading()">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Name</th><th>Part ID</th><th>Category</th><th>Group</th>
                <th class="d-none d-lg-table-cell">Added</th><th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (e of result()?.items; track e.id) {
                <tr>
                  <td class="fw-medium">{{ e.name }}</td>
                  <td><code>{{ e.partId }}</code></td>
                  <td><span class="badge text-bg-light border">{{ e.categoryName }}</span></td>
                  <td>{{ e.groupName }}</td>
                  <td class="d-none d-lg-table-cell text-body-secondary">{{ e.createdAtUtc | date: 'mediumDate' }}</td>
                  <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="openForm(e)" aria-label="Edit"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger" (click)="deleting.set(e)" aria-label="Delete"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="px-3 pb-3">
          <app-pager [page]="page()" [pageSize]="pageSize" [total]="result()?.total ?? 0" (pageChange)="goTo($event)" />
        </div>
      }
    </div>

    @if (formOpen()) {
      <app-modal [title]="editing() ? 'Edit equipment' : 'Add equipment'" (closed)="closeForm()">
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="modal-body">
            @if (formError()) {
              <div class="alert alert-danger py-2">{{ formError() }}</div>
            }
            <div class="mb-3">
              <label class="form-label" for="name">Name</label>
              <input id="name" appAutofocus class="form-control" formControlName="name" maxlength="150"
                     [class.is-invalid]="touched('name')" />
              <div class="invalid-feedback">Enter a name (2–150 characters).</div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="partId">Part ID</label>
              <input id="partId" class="form-control" formControlName="partId" maxlength="50" [class.is-invalid]="touched('partId')" />
              <div class="invalid-feedback">Enter a part ID (max 50 characters).</div>
            </div>
            <div class="row g-3">
              <div class="col-12 col-sm-6">
                <label class="form-label" for="categoryId">Category</label>
                <select id="categoryId" class="form-select" formControlName="categoryId" [class.is-invalid]="touched('categoryId')">
                  <option [ngValue]="0" disabled>Choose…</option>
                  @for (c of categories(); track c.id) {
                    <option [ngValue]="c.id">{{ c.name }}</option>
                  }
                </select>
                <div class="invalid-feedback">Choose a category.</div>
              </div>
              <div class="col-12 col-sm-6">
                <label class="form-label" for="groupId">Group</label>
                <select id="groupId" class="form-select" formControlName="groupId" [class.is-invalid]="touched('groupId')">
                  <option [ngValue]="0" disabled>{{ formGroups().length ? 'Choose…' : 'No groups in this category' }}</option>
                  @for (g of formGroups(); track g.id) {
                    <option [ngValue]="g.id">{{ g.name }}</option>
                  }
                </select>
                <div class="invalid-feedback">Choose a group.</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">
              @if (busy()) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              }
              {{ editing() ? 'Save changes' : 'Add equipment' }}
            </button>
          </div>
        </form>
      </app-modal>
    }

    @if (deleting(); as target) {
      <app-confirm title="Delete equipment" [busy]="busy()" (confirmed)="remove(target)" (cancelled)="deleting.set(null)">
        Delete <strong>{{ target.name }}</strong> ({{ target.partId }})? This cannot be undone.
      </app-confirm>
    }
  `,
})
export class EquipmentPage {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  /** `?add=1` (from the dashboard shortcut) opens the add dialog. */
  readonly add = input<string>();

  protected readonly pageSize = 10;

  protected readonly categories = signal<Category[]>([]);
  protected readonly groups = signal<Group[]>([]);
  protected readonly result = signal<{ items: Equipment[]; total: number } | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);

  protected readonly search = signal('');
  protected readonly categoryFilter = signal<number | null>(null);
  protected readonly groupFilter = signal<number | null>(null);
  protected readonly page = signal(1);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Equipment | null>(null);
  protected readonly formError = signal('');
  protected readonly deleting = signal<Equipment | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    partId: ['', [Validators.required, Validators.maxLength(50)]],
    categoryId: [0, [Validators.required, Validators.min(1)]],
    groupId: [0, [Validators.required, Validators.min(1)]],
  });

  protected readonly filterGroups = computed(() => {
    const category = this.categoryFilter();
    return category ? this.groups().filter((g) => g.categoryId === category) : this.groups();
  });
  private readonly formCategoryId = signal(0);
  protected readonly formGroups = computed(() => this.groups().filter((g) => g.categoryId === this.formCategoryId()));
  protected readonly hasFilters = computed(() => !!(this.search().trim() || this.categoryFilter() || this.groupFilter()));

  private readonly search$ = new Subject<string>();

  constructor() {
    this.search$.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed()).subscribe(() => {
      this.page.set(1);
      this.load();
    });

    // Changing the category inside the dialog invalidates the chosen group.
    this.form.controls.categoryId.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => {
      this.formCategoryId.set(id);
      if (!this.groups().some((g) => g.id === this.form.controls.groupId.value && g.categoryId === id)) {
        this.form.controls.groupId.setValue(0);
      }
    });

    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: (e: unknown) => this.toasts.error(errorMessage(e)) });
    this.api.groups().subscribe({
      next: (g) => {
        this.groups.set(g);
        if (this.add() && g.length > 0) this.openForm();
      },
      error: (e: unknown) => this.toasts.error(errorMessage(e)),
    });
    this.load();

    effect(() => {
      // Re-open the dialog if the dashboard shortcut is used while this page is already shown.
      if (this.add() && untracked(() => this.groups().length > 0 && !this.formOpen())) this.openForm();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api
      .equipment({
        search: this.search(),
        categoryId: this.categoryFilter(),
        groupId: this.groupFilter(),
        page: this.page(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (r) => {
          // If the last item of the final page was removed, step back one page.
          if (r.items.length === 0 && r.total > 0 && this.page() > 1) {
            this.page.set(Math.max(1, Math.ceil(r.total / this.pageSize)));
            this.load();
            return;
          }
          this.result.set({ items: r.items, total: r.total });
          this.loading.set(false);
        },
        error: (e: unknown) => {
          this.toasts.error(errorMessage(e));
          this.loading.set(false);
        },
      });
  }

  // ----- filters -----
  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    this.search$.next(value.trim());
  }

  protected onCategoryFilter(event: Event): void {
    this.categoryFilter.set(Number((event.target as HTMLSelectElement).value) || null);
    this.groupFilter.set(null);
    this.page.set(1);
    this.load();
  }

  protected onGroupFilter(event: Event): void {
    this.groupFilter.set(Number((event.target as HTMLSelectElement).value) || null);
    this.page.set(1);
    this.load();
  }

  protected clearFilters(): void {
    this.search.set('');
    this.categoryFilter.set(null);
    this.groupFilter.set(null);
    this.page.set(1);
    this.load();
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  // ----- add / edit -----
  protected touched(name: 'name' | 'partId' | 'categoryId' | 'groupId'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected openForm(item?: Equipment): void {
    this.editing.set(item ?? null);
    this.formError.set('');
    this.formCategoryId.set(item?.categoryId ?? this.categoryFilter() ?? 0);
    this.form.reset(
      {
        name: item?.name ?? '',
        partId: item?.partId ?? '',
        categoryId: item?.categoryId ?? this.categoryFilter() ?? 0,
        groupId: item?.groupId ?? 0,
      },
      { emitEvent: false },
    );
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
    const { name, partId, groupId } = this.form.getRawValue();
    const target = this.editing();
    this.busy.set(true);
    this.formError.set('');
    const body = { name, partId, groupId };
    const request = target ? this.api.updateEquipment(target.id, body) : this.api.createEquipment(body);
    request.subscribe({
      next: () => {
        this.toasts.success(target ? 'Equipment updated.' : 'Equipment added.');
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

  protected remove(item: Equipment): void {
    this.busy.set(true);
    this.api.deleteEquipment(item.id).subscribe({
      next: () => {
        this.toasts.success('Equipment deleted.');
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
