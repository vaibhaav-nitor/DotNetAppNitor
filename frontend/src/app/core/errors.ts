import { HttpErrorResponse } from '@angular/common/http';

interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

/** Turns any HTTP failure into a short message that is safe to show to the user. */
export function errorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'Something went wrong. Please try again.';
  if (err.status === 0) return 'Cannot reach the server. Check your connection and try again.';
  if (err.status === 429) return 'Too many attempts. Please wait a minute and try again.';

  const problem = (typeof err.error === 'object' ? err.error : null) as ProblemDetails | null;
  if (problem?.errors) {
    const first = Object.values(problem.errors).flat()[0];
    if (first) return first;
  }
  if (problem?.detail) return problem.detail;
  if (err.status === 403) return 'You do not have permission to do that.';
  if (err.status >= 500) return 'The server had a problem. Please try again later.';
  return problem?.title ?? 'Something went wrong. Please try again.';
}
