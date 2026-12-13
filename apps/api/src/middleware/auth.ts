import type { Request, RequestHandler } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../lib/httpError';
import type { VerifyToken } from '../lib/supabase';

export interface AuthDeps {
  verifyToken: VerifyToken;
  createClient: (token: string) => SupabaseClient;
}

export interface AuthContext {
  userId: string;
  token: string;
  supabase: SupabaseClient;
}

const BEARER = /^Bearer\s+(\S+)$/i;

function unauthorized(message: string): HttpError {
  return new HttpError(401, 'unauthorized', message);
}

/**
 * Requires `Authorization: Bearer <supabase access token>`. A valid token
 * puts the user id and a per-request Supabase client on the request; anything
 * else ends in a 401 in the standard error format.
 */
export function requireAuth(deps: AuthDeps): RequestHandler {
  return async (req, _res, next) => {
    const header = req.get('authorization');
    if (!header) {
      throw unauthorized('Missing Authorization header');
    }

    const token = BEARER.exec(header.trim())?.[1];
    if (!token) {
      throw unauthorized('Authorization header must be "Bearer <token>"');
    }

    const verified = await deps.verifyToken(token);
    if (!verified) {
      throw unauthorized('Invalid or expired token');
    }

    req.auth = { userId: verified.userId, token };
    req.supabase = deps.createClient(token);
    next();
  };
}

/** For handlers behind `requireAuth`: the verified caller and their Supabase client. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth || !req.supabase) {
    throw unauthorized('Authentication required');
  }
  return { ...req.auth, supabase: req.supabase };
}
