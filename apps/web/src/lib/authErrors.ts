interface AuthErrorLike {
  code?: string;
  status?: number;
  name?: string;
  message?: string;
}

const MESSAGES: Record<string, string> = {
  user_already_exists: 'An account with this email already exists. Try logging in instead.',
  email_exists: 'An account with this email already exists. Try logging in instead.',
  weak_password: 'That password is too weak. Use at least 8 characters.',
  email_address_invalid: 'That email address is not accepted. Check it and try again.',
  validation_failed: 'Check your email address and password and try again.',
  signup_disabled: 'Sign-ups are turned off at the moment.',
  email_provider_disabled: 'Sign-ups with email are turned off at the moment.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
};

const FALLBACK = 'Something went wrong while creating your account. Please try again.';
const UNREACHABLE = 'Could not reach the server. Check your connection and try again.';

function isAuthErrorLike(error: unknown): error is AuthErrorLike {
  return typeof error === 'object' && error !== null;
}

/** Turns a Supabase auth error into a sentence a user can act on. */
export function signupErrorMessage(error: unknown): string {
  if (!isAuthErrorLike(error)) return FALLBACK;

  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return UNREACHABLE;
  if (error.status === 429) return MESSAGES.over_request_rate_limit;
  if (error.message && /already registered/i.test(error.message))
    return MESSAGES.user_already_exists;

  return FALLBACK;
}
