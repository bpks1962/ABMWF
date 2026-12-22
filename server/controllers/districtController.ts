import { Request, Response, NextFunction } from 'express';
import {
  getCurrentYear,
  getDistrictById,
  getDistrictCommittee,
  listDistricts,
  upsertDistrictCommittee,
} from '../services/abmwfService';
import { AppError } from '../middleware/errorHandler';

export const getDistricts = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const districts = await listDistricts();
    res.status(200).json({
      success: true,
      data: districts,
    });
  } catch (err) {
    next(err);
  }
};

export const getDistrict = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const district = await getDistrictById(req.params.id);
    res.status(200).json({
      success: true,
      data: district,
    });
  } catch (err) {
    next(err);
  }
};

export const getDistrictCommitteeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const yearParam = Number(req.query.year) || getCurrentYear();
    const result = await getDistrictCommittee(req.params.id, yearParam);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const createDistrictCommitteeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = Number(req.body.membershipYear || req.query.year || getCurrentYear());
    if (!Number.isInteger(year) || year < 1950 || year > 2100) {
      throw new AppError('Valid membership year is required.', 400);
    }

    const committee = await upsertDistrictCommittee(req.params.id, year, req.body);
    res.status(201).json({
      success: true,
      message: 'District committee details saved successfully.',
      data: committee,
    });
  } catch (err) {
    next(err);
  }
};

export const updateDistrictCommitteeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = Number(req.params.year);
    const committee = await upsertDistrictCommittee(req.params.id, year, req.body);
    res.status(200).json({
      success: true,
      message: 'District committee details updated successfully.',
      data: committee,
    });
  } catch (err) {
    next(err);
  }
};
