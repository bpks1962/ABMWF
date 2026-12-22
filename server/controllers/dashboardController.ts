import { Request, Response, NextFunction } from 'express';
import { getAvailableYears, getDashboardStats } from '../services/abmwfService';

export const getStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const districtId = req.query.districtId ? String(req.query.districtId) : undefined;
    const year = req.query.year ? Number(req.query.year) : undefined;

    const [stats, availableYears] = await Promise.all([
      getDashboardStats({ districtId, year }),
      getAvailableYears(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...stats,
        availableYears,
      },
    });
  } catch (err) {
    next(err);
  }
};
