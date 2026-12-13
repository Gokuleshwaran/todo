import { describe, expect, it } from 'vitest';
import { signupErrorMessage } from '../src/lib/authErrors';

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
