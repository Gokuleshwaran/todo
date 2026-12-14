import { describe, expect, it, vi } from 'vitest';
import {
  ApiNetworkError,
  ApiRequestError,
  createApiFetch,
  errorMessage,
  type ApiDeps,
} from '../src/lib/api';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function setup(response: Response, token: string | null = 'token-123') {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  const onUnauthorized = vi.fn().mockResolvedValue(undefined);
  const deps: ApiDeps = {
    baseUrl: 'http://api.test/api/v1/',
    fetch: fetchMock,
    getAccessToken: async () => token,
    onUnauthorized,
  };
  return { apiFetch: createApiFetch(deps), fetchMock, onUnauthorized };
}

describe('apiFetch', () => {
  it('attaches the access token and unwraps data', async () => {
    const { apiFetch, fetchMock } = setup(json(200, { data: { id: 't1' } }));

    const result = await apiFetch<{ id: string }>('/tasks/t1');

    expect(result).toEqual({ id: 't1' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/v1/tasks/t1');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer token-123');
  });

  it('sends a JSON body', async () => {
    const { apiFetch, fetchMock } = setup(json(201, { data: { id: 't2' } }));

    await apiFetch('/tasks', { method: 'POST', body: { title: 'New' } });

    const init = fetchMock.mock.calls[0]![1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"title":"New"}');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('sends no Authorization header without a session', async () => {
    const { apiFetch, fetchMock } = setup(json(200, { data: null }), null);

    await apiFetch('/health');

    expect(new Headers(fetchMock.mock.calls[0]![1]?.headers).has('Authorization')).toBe(false);
  });

  it('throws a typed error from the API error format', async () => {
    const { apiFetch, onUnauthorized } = setup(
      json(400, {
        error: {
          code: 'validation_error',
          message: 'Request validation failed',
          details: [{ path: 'body.title', message: 'Too short' }],
        },
      }),
    );

    const error = await apiFetch('/tasks', { method: 'POST', body: {} }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({
      status: 400,
      code: 'validation_error',
      details: [{ path: 'body.title', message: 'Too short' }],
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('signs the user out on a 401', async () => {
    const { apiFetch, onUnauthorized } = setup(
      json(401, { error: { code: 'unauthorized', message: 'Invalid or expired token' } }),
    );

    await expect(apiFetch('/tasks')).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('copes with a non-JSON error response', async () => {
    const { apiFetch } = setup(new Response('Bad gateway', { status: 502 }));

    await expect(apiFetch('/tasks')).rejects.toMatchObject({ status: 502, code: 'unknown_error' });
  });

  it('returns undefined for 204', async () => {
    const { apiFetch } = setup(new Response(null, { status: 204 }));

    await expect(apiFetch('/tasks/t1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});

describe('apiFetch when the API cannot be reached', () => {
  function offline() {
    const onReachable = vi.fn();
    const deps: ApiDeps = {
      baseUrl: 'http://api.test/api/v1',
      fetch: vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
      getAccessToken: async () => 'token-123',
      onUnauthorized: vi.fn().mockResolvedValue(undefined),
      onReachable,
    };
    return { apiFetch: createApiFetch(deps), onReachable };
  }

  it('throws a network error and reports the API as unreachable', async () => {
    const { apiFetch, onReachable } = offline();

    const error = await apiFetch('/tasks').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiNetworkError);
    expect(error).toMatchObject({ status: 0, code: 'network_error' });
    expect(errorMessage(error)).toBe('Cannot reach the server.');
    expect(onReachable).toHaveBeenCalledWith(false);
  });

  it('reports the API as reachable when it answers, even with an error', async () => {
    const onReachable = vi.fn();
    const deps: ApiDeps = {
      baseUrl: 'http://api.test/api/v1',
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(json(404, { error: { code: 'not_found', message: 'Task not found' } })),
      getAccessToken: async () => null,
      onUnauthorized: vi.fn().mockResolvedValue(undefined),
      onReachable,
    };

    const error = await createApiFetch(deps)('/tasks/x').catch((caught: unknown) => caught);

    expect(onReachable).toHaveBeenCalledWith(true);
    expect(errorMessage(error)).toBe('Task not found');
  });

  it('has no message to show for an error without the API format', () => {
    expect(errorMessage(new Error('boom'))).toBeNull();
    expect(
      errorMessage(new ApiRequestError(500, 'unknown_error', 'The request failed')),
    ).toBeNull();
  });
});
