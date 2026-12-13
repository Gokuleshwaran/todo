import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiError } from '@todo/shared';
import { HttpError } from '../lib/httpError';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, 'not_found', `Route ${req.method} ${req.path} not found`));
};

function isBodyParserError(error: unknown): error is { status: number; type: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    typeof error.type === 'string' &&
    'status' in error &&
    typeof error.status === 'number'
  );
}

function toResponse(error: unknown): { status: number; body: ApiError } {
  if (error instanceof HttpError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
    };
  }

  if (isBodyParserError(error) && error.status >= 400 && error.status < 500) {
    const tooLarge = error.type === 'entity.too.large';
    return {
      status: error.status,
      body: {
        error: {
          code: tooLarge ? 'payload_too_large' : 'invalid_body',
          message: tooLarge ? 'Request body is too large' : 'Request body could not be parsed',
        },
      },
    };
  }

  return {
    status: 500,
    body: { error: { code: 'internal_error', message: 'Something went wrong' } },
  };
}

// Express recognises error middleware by its four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, body } = toResponse(error);
  if (status >= 500) {
    console.error(error);
  }
  res.status(status).json(body);
};
