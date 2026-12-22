import { Request, Response, NextFunction } from 'express';
import { User } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase';
import { AppError } from './errorHandler';

export interface AdminPrincipal {
  id: string;
  email: string;
  role: string;
}

export interface AuthRequest extends Request {
  admin?: AdminPrincipal;
  accessToken?: string;
}

const getAdminEmailAllowlist = (): string[] => {
  const raw = process.env.ADMIN_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
};

/**
 * Verifies that a Supabase Auth user is an authorized ABMWF administrator.
 * Public registration is disabled; only designated admin accounts may access data.
 */
export const isAuthorizedAdmin = (user: User | null | undefined): boolean => {
  if (!user || !user.email) return false;

  const email = user.email.toLowerCase();
  const appRole = user.app_metadata?.role;
  const allowlist = getAdminEmailAllowlist();

  if (appRole === 'admin') {
    return true;
  }

  if (allowlist.length > 0) {
    return allowlist.includes(email);
  }

  // If no explicit allowlist is configured, allow only if role isn't explicitly restricted to a non-admin role.
  if (appRole && appRole !== 'admin') {
    return false;
  }

  return process.env.REQUIRE_ADMIN_ROLE !== 'true';
};

export const authenticateAdmin = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please log in to continue.', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      throw new AppError('Invalid or expired session. Please log in again.', 401);
    }

    if (!isAuthorizedAdmin(data.user)) {
      throw new AppError('Access denied. Administrator privileges are required.', 403);
    }

    req.admin = {
      id: data.user.id,
      email: data.user.email || '',
      role: String(data.user.app_metadata?.role || 'admin'),
    };
    req.accessToken = token;

    next();
  } catch (err) {
    next(err);
  }
};
