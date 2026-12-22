import { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin, getSupabaseAuth } from '../config/supabase';
import { AuthRequest, isAuthorizedAdmin } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawEmail = (req.body.email || req.body.username || '').trim();
    const { password } = req.body;

    if (!rawEmail || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const supabaseAuth = getSupabaseAuth();
    const { data, error } = await supabaseAuth.auth.signInWithPassword({
      email: rawEmail,
      password,
    });

    if (error || !data.session || !data.user) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!isAuthorizedAdmin(data.user)) {
      throw new AppError('Access denied. This account does not have administrator privileges.', 403);
    }

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token: data.session.access_token,
        admin: {
          id: data.user.id,
          email: data.user.email,
          username: data.user.email,
          role: String(data.user.app_metadata?.role || 'admin'),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      admin: {
        id: req.admin?.id,
        email: req.admin?.email,
        username: req.admin?.email,
        role: req.admin?.role || 'admin',
      },
    },
  });
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    const email = req.admin?.email;
    const userId = req.admin?.id;

    if (!email || !userId) {
      throw new AppError('Authentication required.', 401);
    }

    // Re-authenticate with current password
    const supabaseAuth = getSupabaseAuth();
    const { error: verifyErr } = await supabaseAuth.auth.signInWithPassword({
      email,
      password: currentPassword,
    });

    if (verifyErr) {
      throw new AppError('Current password is incorrect.', 401);
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (updateErr) {
      throw new AppError(updateErr.message || 'Failed to update password.', 400);
    }

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};
