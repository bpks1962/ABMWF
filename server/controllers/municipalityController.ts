import { Request, Response, NextFunction } from 'express';
import {
  createMunicipalityAtomic,
  deleteMunicipalityOrYearRecord,
  fetchMunicipalityDataset,
  getCurrentYear,
  getMunicipalityDetails,
  getMunicipalityHistory,
  getUnitCommittee,
  updateMunicipalityAtomic,
  upsertUnitCommittee,
} from '../services/abmwfService';
import { AppError } from '../middleware/errorHandler';

export const getMunicipalities = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      districtId,
      year,
      type,
      search,
      page = 1,
      limit = 25,
      sortBy = 'municipalityName',
      sortOrder = 'asc',
    } = req.query as any;

    const { rows, totals, year: resolvedYear } = await fetchMunicipalityDataset({
      districtId,
      year: year ? Number(year) : undefined,
      type,
      search,
      sortBy,
      sortOrder,
      includeCommittees: false,
    });

    const total = rows.length;
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(500, Number(limit)));
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;
    const paginatedRows = rows.slice(start, start + limitNum);

    res.status(200).json({
      success: true,
      data: paginatedRows,
      totals,
      membershipYear: resolvedYear,
      pagination: {
        page: safePage,
        limit: limitNum,
        total,
        totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMunicipalityById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = req.query.year ? Number(req.query.year) : getCurrentYear();
    const details = await getMunicipalityDetails(req.params.id, year);
    res.status(200).json({
      success: true,
      data: details,
    });
  } catch (err) {
    next(err);
  }
};

export const createMunicipality = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const created = await createMunicipalityAtomic(req.body);
    res.status(201).json({
      success: true,
      message: 'Municipality added successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

export const updateMunicipality = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const updated = await updateMunicipalityAtomic(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Municipality details updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteMunicipality = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = req.query.year ? Number(req.query.year) : undefined;
    const permanent = req.query.permanent === 'true';

    const result = await deleteMunicipalityOrYearRecord(req.params.id, { year, permanent });
    res.status(200).json({
      success: true,
      message:
        result.deletedType === 'municipality'
          ? 'Municipality permanently deleted.'
          : `Membership record for ${year} deleted. Historical records preserved.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const getMunicipalityHistoryHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await getMunicipalityHistory(req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const getUnitCommitteeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = req.query.year ? Number(req.query.year) : getCurrentYear();
    const committee = await getUnitCommittee(req.params.id, year);
    res.status(200).json({
      success: true,
      data: {
        municipalityId: req.params.id,
        membershipYear: year,
        committee,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const createUnitCommitteeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = Number(req.body.membershipYear || req.query.year || getCurrentYear());
    if (!Number.isInteger(year) || year < 1950 || year > 2100) {
      throw new AppError('Valid membership year is required.', 400);
    }
    const committee = await upsertUnitCommittee(req.params.id, year, req.body);
    res.status(201).json({
      success: true,
      message: 'Unit committee details saved successfully.',
      data: committee,
    });
  } catch (err) {
    next(err);
  }
};

export const updateUnitCommitteeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = Number(req.params.year);
    const committee = await upsertUnitCommittee(req.params.id, year, req.body);
    res.status(200).json({
      success: true,
      message: 'Unit committee details updated successfully.',
      data: committee,
    });
  } catch (err) {
    next(err);
  }
};
