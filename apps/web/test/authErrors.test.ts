import { describe, expect, it } from 'vitest';
import { loginErrorMessage, signupErrorMessage } from '../src/lib/authErrors';

describe('signupErrorMessage', () => {
  it('explains an already registered email', () => {
    expect(signupErrorMessage({ code: 'user_already_exists', status: 422 })).toMatch(
      /already exists/,
    );
    expect(signupErrorMessage({ message: 'User already registered' })).toMatch(/already exists/);
  });

  it('explains a weak password and rate limits', () => {
    expect(signupErrorMessage({ code: 'weak_password' })).toMatch(/too weak/);
    expect(signupErrorMessage({ status: 429 })).toMatch(/Too many attempts/);
  });

  it('explains a network failure', () => {
    expect(signupErrorMessage({ name: 'AuthRetryableFetchError', status: 0 })).toMatch(
      /Could not reach the server/,
    );
  });

  it('falls back to a generic message without exposing the raw error', () => {
    const message = signupErrorMessage({ code: 'unexpected_failure', message: 'pq: deadlock' });

    expect(message).toMatch(/Something went wrong/);
    expect(message).not.toContain('deadlock');
    expect(signupErrorMessage(null)).toMatch(/Something went wrong/);
  });
});

describe('loginErrorMessage', () => {
  it('explains wrong credentials without saying which part was wrong', () => {
    expect(loginErrorMessage({ code: 'invalid_credentials', status: 400 })).toBe(
      'Email or password is incorrect.',
    );
  });

  it('explains an unconfirmed email, rate limits and network failures', () => {
    expect(loginErrorMessage({ code: 'email_not_confirmed' })).toMatch(/Confirm your email/);
    expect(loginErrorMessage({ status: 429 })).toMatch(/Too many attempts/);
    expect(loginErrorMessage({ name: 'AuthRetryableFetchError' })).toMatch(
      /Could not reach the server/,
    );
  });

  it('falls back to a generic message', () => {
    expect(loginErrorMessage({ code: 'unexpected_failure', message: 'boom' })).toBe(
      'Something went wrong while logging in. Please try again.',
    );
  });
});
