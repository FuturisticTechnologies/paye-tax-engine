/**
 * Turns anything an HttpClient call can throw into one readable sentence.
 *
 * FastAPI sends `detail` as a string for HTTPException and as an array of
 * `{ loc, msg, type }` objects for request validation errors (422); naively
 * rendering the array gives "[object Object]".
 */

interface ValidationIssue {
  loc?: unknown[];
  msg?: string;
}

function describeIssue(issue: unknown): string | null {
  if (typeof issue === 'string') {
    return issue;
  }
  const { loc, msg } = (issue ?? {}) as ValidationIssue;
  if (!msg) {
    return null;
  }
  // Drop the leading "body"/"query" segment; keep the field path.
  const field = (loc ?? [])
    .filter((part) => part !== 'body' && part !== 'query')
    .join('.');
  return field ? `${field}: ${msg}` : msg;
}

export function detailMessage(detail: unknown): string | null {
  if (typeof detail === 'string') {
    return detail || null;
  }
  if (Array.isArray(detail)) {
    const parts = detail.map(describeIssue).filter((part): part is string => Boolean(part));
    return parts.length > 0 ? parts.join('; ') : null;
  }
  return null;
}

export function statusMessage(status: number | undefined): string | null {
  if (status === 0) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  if (status === 403) {
    return 'You do not have permission to do that.';
  }
  if (status === 404) {
    return 'That record could not be found.';
  }
  if (status === 422) {
    return 'Some of the information entered is not valid.';
  }
  if (status !== undefined && status >= 500) {
    return 'The server hit a problem. Please try again shortly.';
  }
  return null;
}

/** Best message for an error: API detail first, then a status based message, then the fallback. */
export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  const e = err as { status?: number; error?: { detail?: unknown }; message?: string } | null;
  return (
    detailMessage(e?.error?.detail) ??
    statusMessage(e?.status) ??
    (typeof e?.message === 'string' && e.message ? e.message : null) ??
    fallback
  );
}
