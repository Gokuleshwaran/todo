import { describe, expect, it } from 'vitest';
import { signupSchema } from '../src/schemas/auth';

const valid = {
  email: 'person@example.com',
  password: 'correct-horse',
  confirm_password: 'correct-horse',
};

function messagesFor(input: unknown): Record<string, string> {
  const result = signupSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
  );
}

describe('signupSchema', () => {
  it('accepts a valid sign-up', () => {
    expect(signupSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an invalid email', () => {
    expect(messagesFor({ ...valid, email: 'not-an-email' })).toEqual({
      email: 'Enter a valid email address',
    });
  });

  it('rejects a password shorter than 8 characters', () => {
    expect(messagesFor({ ...valid, password: 'short12', confirm_password: 'short12' })).toEqual({
      password: 'Password must be at least 8 characters',
    });
  });

  it('accepts a password of exactly 8 characters', () => {
    expect(
      signupSchema.safeParse({ ...valid, password: '12345678', confirm_password: '12345678' })
        .success,
    ).toBe(true);
  });

  it('rejects passwords that do not match', () => {
    expect(messagesFor({ ...valid, confirm_password: 'correct-horsE' })).toEqual({
      confirm_password: 'Passwords do not match',
    });
  });
});
