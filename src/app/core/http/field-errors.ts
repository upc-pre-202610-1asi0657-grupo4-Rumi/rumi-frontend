import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

function object(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}

export function applyFieldErrors(
  form: FormGroup,
  failure: unknown,
  aliases: Readonly<Record<string, string>> = {},
): string | null {
  if (!(failure instanceof HttpErrorResponse) || failure.status !== 400) return null;
  const problem = object(failure.error);
  const errors = problem?.['errors'] ?? object(problem?.['properties'])?.['errors'];
  if (!Array.isArray(errors)) return null;

  let first: string | null = null;
  for (const error of errors) {
    const field = object(error)?.['field'];
    if (typeof field !== 'string') continue;
    const name = Object.hasOwn(aliases, field) ? aliases[field] : field;
    if (!Object.hasOwn(form.controls, name)) continue;
    const control = form.controls[name];
    control.setErrors({ ...control.errors, server: true });
    control.markAsTouched();
    first ??= name;
  }
  return first;
}
