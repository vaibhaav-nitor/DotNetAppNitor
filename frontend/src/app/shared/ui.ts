import { AfterViewInit, Component, Directive, ElementRef, HostListener, computed, inject, input, output } from '@angular/core';
import { ToastService } from '../core/toast.service';

/** Focuses the element as soon as it is shown (used on the first field of dialogs). */
@Directive({ selector: '[appAutofocus]' })
export class AutofocusDirective implements AfterViewInit {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  ngAfterViewInit(): void {
    setTimeout(() => this.el.nativeElement.focus());
  }
}

/** Bootstrap-styled dialog. The parent supplies `.modal-body` / `.modal-footer` markup as content. */
@Component({
  selector: 'app-modal',
  template: `
    <div class="modal-backdrop fade show"></div>
    <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (mousedown)="onBackdrop($event)">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content shadow">
          <div class="modal-header">
            <h5 class="modal-title">{{ title() }}</h5>
            <button type="button" class="btn-close" aria-label="Close" (click)="closed.emit()"></button>
          </div>
          <ng-content />
        </div>
      </div>
    </div>
  `,
})
export class ModalComponent {
  readonly title = input.required<string>();
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  onBackdrop(e: MouseEvent): void {
    if ((e.target as HTMLElement).classList.contains('modal')) this.closed.emit();
  }
}

@Component({
  selector: 'app-confirm',
  imports: [ModalComponent],
  template: `
    <app-modal [title]="title()" (closed)="cancelled.emit()">
      <div class="modal-body">
        <ng-content />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" (click)="cancelled.emit()" [disabled]="busy()">Cancel</button>
        <button type="button" class="btn btn-danger" (click)="confirmed.emit()" [disabled]="busy()">
          @if (busy()) {
            <span class="spinner-border spinner-border-sm me-1"></span>
          }
          {{ confirmText() }}
        </button>
      </div>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  readonly title = input('Please confirm');
  readonly confirmText = input('Delete');
  readonly busy = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}

@Component({
  selector: 'app-pager',
  template: `
    @if (total() > 0) {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3">
        <small class="text-body-secondary">Showing {{ from() }}–{{ to() }} of {{ total() }}</small>
        @if (pages() > 1) {
          <nav aria-label="Pagination">
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item" [class.disabled]="page() <= 1">
                <button class="page-link" (click)="go(page() - 1)" aria-label="Previous">&laquo;</button>
              </li>
              @for (p of window(); track p) {
                <li class="page-item" [class.active]="p === page()">
                  <button class="page-link" (click)="go(p)">{{ p }}</button>
                </li>
              }
              <li class="page-item" [class.disabled]="page() >= pages()">
                <button class="page-link" (click)="go(page() + 1)" aria-label="Next">&raquo;</button>
              </li>
            </ul>
          </nav>
        }
      </div>
    }
  `,
})
export class PagerComponent {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();

  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));
  readonly window = computed(() => {
    const start = Math.max(1, Math.min(this.page() - 2, this.pages() - 4));
    const end = Math.min(this.pages(), start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  go(p: number): void {
    if (p >= 1 && p <= this.pages() && p !== this.page()) this.pageChange.emit(p);
  }
}

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toast-container position-fixed top-0 end-0 p-3" style="z-index: 2000">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast show align-items-center border-0 mb-2 text-bg-{{ t.kind }}" role="alert">
          <div class="d-flex">
            <div class="toast-body">{{ t.message }}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close" (click)="toasts.dismiss(t.id)"></button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastsComponent {
  protected readonly toasts = inject(ToastService);
}

/** Small helper for "no data" states. */
@Component({
  selector: 'app-empty',
  template: `
    <div class="text-center text-body-secondary py-5">
      <i class="bi {{ icon() }} display-5 d-block mb-2"></i>
      <div class="fw-semibold">{{ title() }}</div>
      <div class="small mb-3">{{ hint() }}</div>
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('bi-inbox');
  readonly title = input.required<string>();
  readonly hint = input('');
}
