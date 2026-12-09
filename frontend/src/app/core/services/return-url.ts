/**
 * Accepts only in-app relative paths ("/employees/1") so a crafted returnUrl
 * cannot send the user to another site after sign-in. Falls back to `fallback`.
 */
export function safeReturnUrl(value: unknown, fallback = '/framework'): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  // Must start with a single slash; "//host" and "/\host" are protocol-relative.
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\')) {
    return fallback;
  }
  // Never bounce back to the login page itself.
  if (value === '/login' || value.startsWith('/login?')) {
    return fallback;
  }
  return value;
}
