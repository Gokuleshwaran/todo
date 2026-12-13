interface AuthErrorLike {
  code?: string;
  status?: number;
  name?: string;
  message?: string;
}

type Messages = Record<string, string>;

const RATE_LIMITED = 'Too many attempts. Wait a minute and try again.';
const UNREACHABLE = 'Could not reach the server. Check your connection and try again.';

const COMMON_MESSAGES: Messages = {
  validation_failed: 'Check your email address and password and try again.',
  over_request_rate_limit: RATE_LIMITED,
  over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
};

const SIGNUP_MESSAGES: Messages = {
  ...COMMON_MESSAGES,
  user_already_exists: 'An account with this email already exists. Try logging in instead.',
  email_exists: 'An account with this email already exists. Try logging in instead.',
  weak_password: 'That password is too weak. Use at least 8 characters.',
  email_address_invalid: 'That email address is not accepted. Check it and try again.',
  signup_disabled: 'Sign-ups are turned off at the moment.',
  email_provider_disabled: 'Sign-ups with email are turned off at the moment.',
};

const LOGIN_MESSAGES: Messages = {
  ...COMMON_MESSAGES,
  invalid_credentials: 'Email or password is incorrect.',
  email_not_confirmed:
    'Confirm your email address before logging in. Check your inbox for the link.',
  user_banned: 'This account has been disabled.',
};

function isAuthErrorLike(error: unknown): error is AuthErrorLike {
  return typeof error === 'object' && error !== null;
}

function toMessage(error: unknown, messages: Messages, fallback: string): string {
  if (!isAuthErrorLike(error)) return fallback;

  if (error.code && messages[error.code]) return messages[error.code];
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return UNREACHABLE;
  if (error.status === 429) return RATE_LIMITED;

  return fallback;
}

/** Turns a Supabase sign-up error into a sentence a user can act on. */
export function signupErrorMessage(error: unknown): string {
  if (isAuthErrorLike(error) && error.message && /already registered/i.test(error.message)) {
    return SIGNUP_MESSAGES.user_already_exists;
  }
  return toMessage(
    error,
    SIGNUP_MESSAGES,
    'Something went wrong while creating your account. Please try again.',
  );
}

/** Turns a Supabase log-in error into a sentence a user can act on. */
export function loginErrorMessage(error: unknown): string {
  return toMessage(
    error,
    LOGIN_MESSAGES,
    'Something went wrong while logging in. Please try again.',
  );
}
