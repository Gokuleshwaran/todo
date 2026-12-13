'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PASSWORD_MIN_LENGTH, signupSchema } from '@todo/shared';
import { signupErrorMessage } from '@/lib/authErrors';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

type Field = 'email' | 'password' | 'confirm_password';
type FieldErrors = Partial<Record<Field, string>>;

const inputClass =
  'w-full rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none ' +
  'focus:border-foreground/60 aria-[invalid=true]:border-red-500';

export function SignupForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const parsed = signupSchema.safeParse({
      email: String(form.get('email') ?? '').trim(),
      password: String(form.get('password') ?? ''),
      confirm_password: String(form.get('confirm_password') ?? ''),
    });

    setFormError(null);
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as Field;
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setFormError(signupErrorMessage(error));
        return;
      }
      if (data.session) {
        router.replace('/today');
        return;
      }
      // No session means the project requires the email to be confirmed first.
      setConfirmationEmail(parsed.data.email);
    } catch (error) {
      setFormError(signupErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  if (confirmationEmail) {
    return (
      <div role="status" className="flex flex-col gap-3 text-sm">
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p>
          We sent a confirmation link to <strong>{confirmationEmail}</strong>. Open it to finish
          creating your account.
        </p>
        <Link href="/login" className="underline">
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          className={inputClass}
        />
        {fieldErrors.email && (
          <p id="email-error" className="text-sm text-red-600">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          aria-invalid={fieldErrors.password ? true : undefined}
          aria-describedby={fieldErrors.password ? 'password-error' : 'password-hint'}
          className={inputClass}
        />
        {fieldErrors.password ? (
          <p id="password-error" className="text-sm text-red-600">
            {fieldErrors.password}
          </p>
        ) : (
          <p id="password-hint" className="text-sm opacity-70">
            At least {PASSWORD_MIN_LENGTH} characters.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="confirm_password" className="text-sm font-medium">
          Confirm password
        </label>
        <input
          id="confirm_password"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={fieldErrors.confirm_password ? true : undefined}
          aria-describedby={fieldErrors.confirm_password ? 'confirm-password-error' : undefined}
          className={inputClass}
        />
        {fieldErrors.confirm_password && (
          <p id="confirm-password-error" className="text-sm text-red-600">
            {fieldErrors.confirm_password}
          </p>
        )}
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-md border border-red-500/40 px-3 py-2 text-sm text-red-600"
        >
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background disabled:opacity-60"
      >
        {pending ? 'Creating account…' : 'Create account'}
      </button>

      <p className="text-sm">
        Already have an account?{' '}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
