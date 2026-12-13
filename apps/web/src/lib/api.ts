import { apiErrorSchema, type ErrorDetail } from '@todo/shared';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: ErrorDetail[],
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export interface ApiDeps {
  baseUrl: string;
  fetch: typeof fetch;
  getAccessToken: () => Promise<string | null>;
  /** Called when the API answers 401: the session is no longer valid. */
  onUnauthorized: () => Promise<void>;
}

export interface ApiRequestInit extends Omit<RequestInit, 'body'> {
  /** Sent as JSON. */
  body?: unknown;
}

export type ApiFetch = <T>(path: string, init?: ApiRequestInit) => Promise<T>;

/** Builds the fetch wrapper. Dependencies are parameters so it can be tested without a browser. */
export function createApiFetch(deps: ApiDeps): ApiFetch {
  return async function apiFetch<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
    const { body, headers: initHeaders, ...rest } = init;

    const headers = new Headers(initHeaders);
    headers.set('Accept', 'application/json');
    const token = await deps.getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    const response = await deps.fetch(`${deps.baseUrl.replace(/\/$/, '')}${path}`, {
      ...rest,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) return undefined as T;

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 401) await deps.onUnauthorized();

      const parsed = apiErrorSchema.safeParse(payload);
      if (parsed.success) {
        const { code, message, details } = parsed.data.error;
        throw new ApiRequestError(response.status, code, message, details);
      }
      throw new ApiRequestError(response.status, 'unknown_error', 'The request failed');
    }

    return (payload as { data: T }).data;
  };
}

function browserDeps(): ApiDeps {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error(
      'NEXT_PUBLIC_API_URL must be set. Copy apps/web/.env.example to apps/web/.env.local.',
    );
  }

  return {
    baseUrl,
    fetch: (input, init) => fetch(input, init),
    getAccessToken: async () => {
      const { data } = await createSupabaseBrowserClient().auth.getSession();
      return data.session?.access_token ?? null;
    },
    onUnauthorized: async () => {
      await createSupabaseBrowserClient().auth.signOut();
      // A full page load on purpose: this is not a component, so there is no router here,
      // and reloading also drops every piece of in-memory state from the old session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/login');
    },
  };
}

/** Typed fetch for the Express API. Attaches the Supabase access token to every request. */
export const apiFetch: ApiFetch = (path, init) => createApiFetch(browserDeps())(path, init);
