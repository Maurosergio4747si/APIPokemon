import axios from 'axios';
import type { ErrorRequestHandler } from 'express';

import { HttpError } from '../errors/HttpError';

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next
) => {
  if (error instanceof HttpError) {
    response.status(error.statusCode).json({
      message: error.message,
      details: error.details ?? null
    });
    return;
  }

  if (axios.isAxiosError(error)) {
    const statusCode = error.response?.status ?? 502;

    response.status(statusCode).json({
      message: 'Failed to fetch data from PokeAPI.',
      statusCode,
      details: error.response?.data ?? null
    });
    return;
  }

  response.status(500).json({
    message: error instanceof Error ? error.message : 'Internal server error.'
  });
};
