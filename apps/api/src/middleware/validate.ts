import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import type { ErrorDetail } from '@todo/shared';
import { HttpError } from '../lib/httpError';

type RequestPart = 'params' | 'query' | 'body';

export type ValidationSchemas = Partial<Record<RequestPart, ZodType>>;

const PARTS: RequestPart[] = ['params', 'query', 'body'];

/**
 * Parses the given request parts with Zod schemas from `@todo/shared`.
 * On success the parsed values replace the raw ones; on failure a 400 with
 * one detail per invalid field is passed to the error middleware.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    const details: ErrorDetail[] = [];

    for (const part of PARTS) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (result.success) {
        // `req.query` is a getter in Express 5, so it has to be redefined rather than assigned.
        Object.defineProperty(req, part, {
          value: result.data,
          writable: true,
          configurable: true,
          enumerable: true,
        });
        continue;
      }

      for (const issue of result.error.issues) {
        details.push({ path: [part, ...issue.path].join('.'), message: issue.message });
      }
    }

    if (details.length > 0) {
      next(new HttpError(400, 'validation_error', 'Request validation failed', details));
      return;
    }
    next();
  };
}
