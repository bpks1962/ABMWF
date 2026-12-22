import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  const isProduction = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error('[Server Error]:', err);
  }

  // Handle CORS errors
  if (err.message === 'Not allowed by CORS') {
    statusCode = 403;
    message = 'Cross-Origin Request Blocked: Origin is not permitted.';
  }

  // Handle PostgreSQL / Supabase errors
  const pgCode = err.code;
  if (pgCode === '23505') {
    statusCode = 409;
    const detail = String(err.detail || err.message || '');
    if (detail.includes('idx_municipalities_district_name_ci') || detail.includes('municipality_name')) {
      message = 'A municipality with this name already exists in the selected district.';
    } else if (detail.includes('membership_records_unique_muni_year')) {
      message = 'A membership record already exists for this municipality and year.';
    } else if (detail.includes('unit_committees_unique_muni_year')) {
      message = 'A unit committee record already exists for this municipality and year.';
    } else if (detail.includes('district_committees_unique_dist_year')) {
      message = 'A district committee record already exists for this district and year.';
    } else if (detail.includes('districts_district_name_key')) {
      message = 'A district with this name already exists.';
    } else {
      message = 'A duplicate record already exists.';
    }
  } else if (pgCode === '23503') {
    statusCode = 409;
    message = 'Cannot complete this operation because related historical records exist.';
  } else if (pgCode === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier or input format provided.';
  } else if (pgCode === '23514') {
    statusCode = 400;
    message = 'Input value violates database constraints.';
  } else if (pgCode === 'P0002') {
    statusCode = 404;
    message = err.message || 'Requested record was not found.';
  }

  if (statusCode === 500 && isProduction && !(err instanceof AppError)) {
    message = 'An unexpected internal server error occurred.';
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};
