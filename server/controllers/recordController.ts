import { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { cleanOptionalDate, cleanOptionalText } from '../utils/format';

export const getRecords = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { year, municipalityId, page = 1, limit = 50 } = req.query as any;

    let query = supabase
      .from('membership_records')
      .select(
        '*, municipalities!inner(id, municipality_name, municipality_type, district_id, districts!inner(id, district_name))',
        { count: 'exact' }
      )
      .order('membership_year', { ascending: false })
      .order('created_at', { ascending: false });

    if (year) {
      query = query.eq('membership_year', Number(year));
    }
    if (municipalityId) {
      query = query.eq('municipality_id', municipalityId);
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Math.min(200, Number(limit)));
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    const { data, error, count } = await query.range(from, to);
    if (error) throw error;

    const rows = (data || []).map((r: any) => ({
      id: r.id,
      municipalityId: r.municipality_id,
      municipalityName: r.municipalities?.municipality_name || '',
      municipalityType: r.municipalities?.municipality_type || '',
      districtId: r.municipalities?.district_id || '',
      districtName: r.municipalities?.districts?.district_name || '',
      membershipYear: Number(r.membership_year),
      totalMembers: Number(r.total_members),
      totalAmount: Number(r.total_amount),
      unitConferenceDate: r.unit_conference_date ?? null,
      receiptNo: r.receipt_no ?? null,
      receiptDate: r.receipt_date ?? null,
      remark: r.remark ?? null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    const total = count || 0;
    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getRecordById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('membership_records')
      .select(
        '*, municipalities!inner(id, municipality_name, municipality_type, district_id, districts!inner(id, district_name))'
      )
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new AppError('Membership record not found.', 404);

    res.status(200).json({
      success: true,
      data: {
        id: data.id,
        municipalityId: data.municipality_id,
        municipalityName: (data as any).municipalities?.municipality_name || '',
        municipalityType: (data as any).municipalities?.municipality_type || '',
        districtId: (data as any).municipalities?.district_id || '',
        districtName: (data as any).municipalities?.districts?.district_name || '',
        membershipYear: Number(data.membership_year),
        totalMembers: Number(data.total_members),
        totalAmount: Number(data.total_amount),
        unitConferenceDate: data.unit_conference_date ?? null,
        receiptNo: data.receipt_no ?? null,
        receiptDate: data.receipt_date ?? null,
        remark: data.remark ?? null,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const createRecord = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('membership_records')
      .insert({
        municipality_id: req.body.municipalityId,
        membership_year: Number(req.body.membershipYear),
        total_members: Number(req.body.totalMembers ?? 0),
        total_amount: Number(req.body.totalAmount ?? 0),
        unit_conference_date: cleanOptionalDate(req.body.unitConferenceDate),
        receipt_no: cleanOptionalText(req.body.receiptNo),
        receipt_date: cleanOptionalDate(req.body.receiptDate),
        remark: cleanOptionalText(req.body.remark),
      })
      .select('*')
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: 'Membership record created successfully.',
      data: {
        id: data.id,
        municipalityId: data.municipality_id,
        membershipYear: Number(data.membership_year),
        totalMembers: Number(data.total_members),
        totalAmount: Number(data.total_amount),
        unitConferenceDate: data.unit_conference_date ?? null,
        receiptNo: data.receipt_no ?? null,
        receiptDate: data.receipt_date ?? null,
        remark: data.remark ?? null,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateRecord = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const updates: Record<string, any> = {};

    if (req.body.totalMembers !== undefined) updates.total_members = Number(req.body.totalMembers);
    if (req.body.totalAmount !== undefined) updates.total_amount = Number(req.body.totalAmount);
    if (req.body.unitConferenceDate !== undefined)
      updates.unit_conference_date = cleanOptionalDate(req.body.unitConferenceDate);
    if (req.body.receiptNo !== undefined) updates.receipt_no = cleanOptionalText(req.body.receiptNo);
    if (req.body.receiptDate !== undefined)
      updates.receipt_date = cleanOptionalDate(req.body.receiptDate);
    if (req.body.remark !== undefined) updates.remark = cleanOptionalText(req.body.remark);

    const { data, error } = await supabase
      .from('membership_records')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new AppError('Membership record not found.', 404);

    res.status(200).json({
      success: true,
      message: 'Membership record updated successfully.',
      data: {
        id: data.id,
        municipalityId: data.municipality_id,
        membershipYear: Number(data.membership_year),
        totalMembers: Number(data.total_members),
        totalAmount: Number(data.total_amount),
        unitConferenceDate: data.unit_conference_date ?? null,
        receiptNo: data.receipt_no ?? null,
        receiptDate: data.receipt_date ?? null,
        remark: data.remark ?? null,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const bulkUpsertRecords = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const year = Number(req.body.membershipYear);
    const items = (req.body.records as any[]) || [];

    const rowsToUpsert = items.map((item) => ({
      municipality_id: item.municipalityId,
      membership_year: year,
      total_members: Number(item.totalMembers ?? 0),
      total_amount: Number(item.totalAmount ?? 0),
      unit_conference_date: cleanOptionalDate(item.unitConferenceDate),
      receipt_no: cleanOptionalText(item.receiptNo),
      receipt_date: cleanOptionalDate(item.receiptDate),
      remark: cleanOptionalText(item.remark),
    }));

    const { data, error } = await supabase
      .from('membership_records')
      .upsert(rowsToUpsert, { onConflict: 'municipality_id,membership_year' })
      .select('id, municipality_id, membership_year, total_members, total_amount');

    if (error) throw error;

    res.status(200).json({
      success: true,
      message: `Saved ${data?.length || rowsToUpsert.length} membership record(s) for ${year}.`,
      data: {
        membershipYear: year,
        savedCount: data?.length || rowsToUpsert.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteRecord = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('membership_records')
      .delete()
      .eq('id', req.params.id)
      .select('id, municipality_id, membership_year')
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new AppError('Membership record not found.', 404);

    res.status(200).json({
      success: true,
      message: 'Membership record deleted successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
};
