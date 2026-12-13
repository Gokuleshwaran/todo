import { HttpError } from './httpError';

interface DbErrorLike {
  code?: string;
  message: string;
}

/**
 * Turns a Supabase/Postgres error into an HTTP error. Problems caused by the
 * request become 4xx; anything else is thrown as-is and ends in a logged 500.
 */
export function toHttpError(error: DbErrorLike): Error {
  switch (error.code) {
    case '23503': // foreign_key_violation
      return new HttpError(400, 'invalid_reference', 'A referenced record does not exist');
    case '23514': // check_violation
      return new HttpError(400, 'invalid_value', 'A value is outside the allowed range');
    case '23505': // unique_violation
      return new HttpError(409, 'conflict', 'That record already exists');
    case '42501': // row-level security
      return new HttpError(403, 'forbidden', 'You cannot change that record');
    default:
      return new Error(`Database error ${error.code ?? 'unknown'}: ${error.message}`);
  }
}
