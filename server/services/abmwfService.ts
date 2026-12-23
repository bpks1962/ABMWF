import { getSupabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { cleanOptionalDate, cleanOptionalText, normalizeIndianPhone } from '../utils/format';

export interface DistrictRow {
  id: string;
  district_name: string;
  created_at: string;
  updated_at: string;
}

export interface DistrictCommitteeDTO {
  id: string;
  districtId: string;
  districtName?: string;
  membershipYear: number;
  districtConferenceDate: string | null;
  secretaryName: string | null;
  secretaryPhone: string | null;
  presidentName: string | null;
  presidentPhone: string | null;
  cashierName: string | null;
  cashierPhone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UnitCommitteeDTO {
  id: string;
  municipalityId: string;
  membershipYear: number;
  secretaryName: string | null;
  secretaryPhone: string | null;
  presidentName: string | null;
  presidentPhone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MunicipalityListItem {
  id: string;
  districtId: string;
  districtName: string;
  municipalityName: string;
  municipalityType: 'Municipality' | 'Municipal Corporation';
  membershipYear: number;
  hasMembershipRecord: boolean;
  membershipRecordId: string | null;
  totalMembers: number;
  totalAmount: number;
  unitConferenceDate: string | null;
  districtConferenceDate: string | null;
  receiptNo: string | null;
  receiptDate: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  unitCommittee?: UnitCommitteeDTO | null;
  districtCommittee?: DistrictCommitteeDTO | null;
}

export interface ListQueryOptions {
  districtId?: string;
  year?: number;
  type?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  includeCommittees?: boolean;
}

const mapDistrictCommittee = (row: any, districtName?: string): DistrictCommitteeDTO => ({
  id: row.id,
  districtId: row.district_id,
  districtName: districtName ?? row.districts?.district_name,
  membershipYear: Number(row.membership_year),
  districtConferenceDate: row.district_conference_date ?? null,
  secretaryName: row.secretary_name ?? null,
  secretaryPhone: row.secretary_phone ?? null,
  presidentName: row.president_name ?? null,
  presidentPhone: row.president_phone ?? null,
  cashierName: row.cashier_name ?? null,
  cashierPhone: row.cashier_phone ?? null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapUnitCommittee = (row: any): UnitCommitteeDTO => ({
  id: row.id,
  municipalityId: row.municipality_id,
  membershipYear: Number(row.membership_year),
  secretaryName: row.secretary_name ?? null,
  secretaryPhone: row.secretary_phone ?? null,
  presidentName: row.president_name ?? null,
  presidentPhone: row.president_phone ?? null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const getCurrentYear = (): number => new Date().getFullYear();

export const isValidUuid = (val?: string): boolean =>
  Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

export const listDistricts = async () => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('districts')
    .select('id, district_name, created_at, updated_at')
    .order('district_name', { ascending: true });

  if (error) throw error;

  return (data || []).map((d: any) => ({
    id: d.id,
    districtName: d.district_name,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  }));
};

export const getDistrictById = async (id: string) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('districts')
    .select('id, district_name, created_at, updated_at')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new AppError('District not found', 404);

  return {
    id: data.id,
    districtName: data.district_name,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
};

export const listDistrictCommittees = async (year: number) => {
  const supabase = getSupabaseAdmin();

  const [distRes, commRes] = await Promise.all([
    supabase
      .from('districts')
      .select('id, district_name')
      .order('district_name', { ascending: true }),
    supabase
      .from('district_committees')
      .select('*')
      .eq('membership_year', year),
  ]);

  if (distRes.error) throw distRes.error;
  if (commRes.error) throw commRes.error;

  const commMap = new Map<string, any>();
  for (const row of commRes.data || []) {
    commMap.set(row.district_id, row);
  }

  return (distRes.data || []).map((d: any) => {
    const c = commMap.get(d.id);
    return {
      districtId: d.id,
      districtName: d.district_name,
      membershipYear: year,
      committee: c ? mapDistrictCommittee(c, d.district_name) : null,
    };
  });
};

export const getDistrictCommittee = async (districtId: string, year: number) => {
  const district = await getDistrictById(districtId);
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('district_committees')
    .select('*')
    .eq('district_id', districtId)
    .eq('membership_year', year)
    .maybeSingle();

  if (error) throw error;

  return {
    district,
    membershipYear: year,
    committee: data ? mapDistrictCommittee(data, district.districtName) : null,
  };
};

export const upsertDistrictCommittee = async (
  districtId: string,
  year: number,
  payload: {
    districtConferenceDate?: string | null;
    secretaryName?: string | null;
    secretaryPhone?: string | null;
    presidentName?: string | null;
    presidentPhone?: string | null;
    cashierName?: string | null;
    cashierPhone?: string | null;
  }
) => {
  const district = await getDistrictById(districtId);
  const supabase = getSupabaseAdmin();

  const record = {
    district_id: districtId,
    membership_year: year,
    district_conference_date: cleanOptionalDate(payload.districtConferenceDate),
    secretary_name: cleanOptionalText(payload.secretaryName),
    secretary_phone: normalizeIndianPhone(payload.secretaryPhone),
    president_name: cleanOptionalText(payload.presidentName),
    president_phone: normalizeIndianPhone(payload.presidentPhone),
    cashier_name: cleanOptionalText(payload.cashierName),
    cashier_phone: normalizeIndianPhone(payload.cashierPhone),
  };

  const { data, error } = await supabase
    .from('district_committees')
    .upsert(record, { onConflict: 'district_id,membership_year' })
    .select('*')
    .single();

  if (error) throw error;

  return mapDistrictCommittee(data, district.districtName);
};

export const getAvailableYears = async (): Promise<number[]> => {
  const currentYear = getCurrentYear();
  const years = new Set<number>();

  // Always include every year back-dated from 2014 through currentYear + 2
  for (let y = 2014; y <= currentYear + 2; y += 1) {
    years.add(y);
  }

  const supabase = getSupabaseAdmin();
  const [recRes, unitRes, distRes] = await Promise.all([
    supabase.from('membership_records').select('membership_year'),
    supabase.from('unit_committees').select('membership_year'),
    supabase.from('district_committees').select('membership_year'),
  ]);

  if (!recRes.error && recRes.data) {
    recRes.data.forEach((r: any) => years.add(Number(r.membership_year)));
  }
  if (!unitRes.error && unitRes.data) {
    unitRes.data.forEach((r: any) => years.add(Number(r.membership_year)));
  }
  if (!distRes.error && distRes.data) {
    distRes.data.forEach((r: any) => years.add(Number(r.membership_year)));
  }

  return Array.from(years).sort((a, b) => b - a);
};

export const fetchMunicipalityDataset = async (options: ListQueryOptions) => {
  const supabase = getSupabaseAdmin();
  const year = options.year || getCurrentYear();
  const districtFilter =
    options.districtId && options.districtId !== 'all' && isValidUuid(options.districtId)
      ? options.districtId
      : undefined;
  const typeFilter =
    options.type && options.type !== 'all' && options.type !== 'All Types'
      ? options.type
      : undefined;

  let muniQuery = supabase
    .from('municipalities')
    .select('id, district_id, municipality_name, municipality_type, created_at, updated_at, districts!inner(id, district_name)');

  if (districtFilter) {
    muniQuery = muniQuery.eq('district_id', districtFilter);
  }
  if (typeFilter) {
    muniQuery = muniQuery.eq('municipality_type', typeFilter);
  }

  let recQuery = supabase
    .from('membership_records')
    .select('*')
    .eq('membership_year', year);

  let distCommQuery = supabase
    .from('district_committees')
    .select('*')
    .eq('membership_year', year);

  if (districtFilter) {
    distCommQuery = distCommQuery.eq('district_id', districtFilter);
  }

  const promises: PromiseLike<any>[] = [muniQuery, recQuery, distCommQuery];

  if (options.includeCommittees) {
    promises.push(
      supabase
        .from('unit_committees')
        .select('*')
        .eq('membership_year', year)
    );
  }

  const results = await Promise.all(promises);
  const [muniRes, recRes, distCommRes, unitCommRes] = results;

  if (muniRes.error) throw muniRes.error;
  if (recRes.error) throw recRes.error;
  if (distCommRes.error) throw distCommRes.error;
  if (unitCommRes && unitCommRes.error) throw unitCommRes.error;

  const recordMap = new Map<string, any>();
  for (const r of recRes.data || []) {
    recordMap.set(r.municipality_id, r);
  }

  const distCommMap = new Map<string, any>();
  for (const dc of distCommRes.data || []) {
    distCommMap.set(dc.district_id, dc);
  }

  const unitCommMap = new Map<string, any>();
  if (unitCommRes?.data) {
    for (const uc of unitCommRes.data) {
      unitCommMap.set(uc.municipality_id, uc);
    }
  }

  let rows: MunicipalityListItem[] = (muniRes.data || []).map((m: any) => {
    const districtName = m.districts?.district_name || '';
    const rec = recordMap.get(m.id);
    const dc = distCommMap.get(m.district_id);
    const uc = unitCommMap.get(m.id);

    return {
      id: m.id,
      districtId: m.district_id,
      districtName,
      municipalityName: m.municipality_name,
      municipalityType: m.municipality_type,
      membershipYear: year,
      hasMembershipRecord: Boolean(rec),
      membershipRecordId: rec?.id ?? null,
      totalMembers: rec ? Number(rec.total_members) : 0,
      totalAmount: rec ? Number(rec.total_amount) : 0,
      unitConferenceDate: rec?.unit_conference_date ?? null,
      districtConferenceDate: dc?.district_conference_date ?? null,
      receiptNo: rec?.receipt_no ?? null,
      receiptDate: rec?.receipt_date ?? null,
      remark: rec?.remark ?? null,
      createdAt: rec?.created_at ?? m.created_at,
      updatedAt: rec?.updated_at ?? m.updated_at,
      ...(options.includeCommittees
        ? {
            unitCommittee: uc ? mapUnitCommittee(uc) : null,
            districtCommittee: dc ? mapDistrictCommittee(dc, districtName) : null,
          }
        : {}),
    };
  });

  // Search filter (municipality name, district name, or receipt number)
  if (options.search && options.search.trim()) {
    const q = options.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.municipalityName.toLowerCase().includes(q) ||
        r.districtName.toLowerCase().includes(q) ||
        (r.receiptNo && r.receiptNo.toLowerCase().includes(q))
    );
  }

  // Sort rows deterministically
  const sortBy = options.sortBy || 'municipalityName';
  const sortDir = options.sortOrder === 'desc' ? -1 : 1;

  rows.sort((a, b) => {
    let valA: string | number = '';
    let valB: string | number = '';

    switch (sortBy) {
      case 'districtName':
        valA = a.districtName.toLowerCase();
        valB = b.districtName.toLowerCase();
        break;
      case 'municipalityType':
        valA = a.municipalityType.toLowerCase();
        valB = b.municipalityType.toLowerCase();
        break;
      case 'totalMembers':
        valA = a.totalMembers;
        valB = b.totalMembers;
        break;
      case 'totalAmount':
        valA = a.totalAmount;
        valB = b.totalAmount;
        break;
      case 'unitConferenceDate':
        valA = a.unitConferenceDate || '';
        valB = b.unitConferenceDate || '';
        break;
      case 'districtConferenceDate':
        valA = a.districtConferenceDate || '';
        valB = b.districtConferenceDate || '';
        break;
      case 'receiptNo':
        valA = (a.receiptNo || '').toLowerCase();
        valB = (b.receiptNo || '').toLowerCase();
        break;
      case 'receiptDate':
        valA = a.receiptDate || '';
        valB = b.receiptDate || '';
        break;
      case 'municipalityName':
      default:
        valA = a.municipalityName.toLowerCase();
        valB = b.municipalityName.toLowerCase();
        break;
    }

    if (valA < valB) return -1 * sortDir;
    if (valA > valB) return 1 * sortDir;
    // Secondary stable tie-breaker
    return a.municipalityName.localeCompare(b.municipalityName);
  });

  // Compute totals across ALL matching records (before pagination)
  const totals = rows.reduce(
    (acc, r) => {
      acc.totalMembers += r.totalMembers;
      acc.totalAmount += r.totalAmount;
      return acc;
    },
    { totalMembers: 0, totalAmount: 0 }
  );

  // Round floating point currency sum to 2 decimals
  totals.totalAmount = Math.round(totals.totalAmount * 100) / 100;

  return { rows, totals, year };
};

export const getMunicipalityDetails = async (id: string, year?: number) => {
  const supabase = getSupabaseAdmin();
  const targetYear = year || getCurrentYear();

  const { data: muni, error: muniErr } = await supabase
    .from('municipalities')
    .select('id, district_id, municipality_name, municipality_type, created_at, updated_at, districts!inner(id, district_name)')
    .eq('id', id)
    .maybeSingle();

  if (muniErr) throw muniErr;
  if (!muni) throw new AppError('Municipality not found', 404);

  const [recRes, unitRes, distRes, countRecRes, countUnitRes] = await Promise.all([
    supabase
      .from('membership_records')
      .select('*')
      .eq('municipality_id', id)
      .eq('membership_year', targetYear)
      .maybeSingle(),
    supabase
      .from('unit_committees')
      .select('*')
      .eq('municipality_id', id)
      .eq('membership_year', targetYear)
      .maybeSingle(),
    supabase
      .from('district_committees')
      .select('*')
      .eq('district_id', muni.district_id)
      .eq('membership_year', targetYear)
      .maybeSingle(),
    supabase
      .from('membership_records')
      .select('id', { count: 'exact', head: true })
      .eq('municipality_id', id),
    supabase
      .from('unit_committees')
      .select('id', { count: 'exact', head: true })
      .eq('municipality_id', id),
  ]);

  if (recRes.error) throw recRes.error;
  if (unitRes.error) throw unitRes.error;
  if (distRes.error) throw distRes.error;

  const districtObj: any = Array.isArray(muni.districts) ? muni.districts[0] : muni.districts;
  const districtName = districtObj?.district_name || '';

  return {
    municipality: {
      id: muni.id,
      districtId: muni.district_id,
      districtName,
      municipalityName: muni.municipality_name,
      municipalityType: muni.municipality_type,
      createdAt: muni.created_at,
      updatedAt: muni.updated_at,
      associatedRecordsCount: countRecRes.count || 0,
      associatedCommitteesCount: countUnitRes.count || 0,
    },
    district: {
      id: muni.district_id,
      districtName,
    },
    membershipYear: targetYear,
    membershipRecord: recRes.data
      ? {
          id: recRes.data.id,
          municipalityId: recRes.data.municipality_id,
          membershipYear: Number(recRes.data.membership_year),
          totalMembers: Number(recRes.data.total_members),
          totalAmount: Number(recRes.data.total_amount),
          unitConferenceDate: recRes.data.unit_conference_date ?? null,
          receiptNo: recRes.data.receipt_no ?? null,
          receiptDate: recRes.data.receipt_date ?? null,
          remark: recRes.data.remark ?? null,
          createdAt: recRes.data.created_at,
          updatedAt: recRes.data.updated_at,
        }
      : null,
    unitCommittee: unitRes.data ? mapUnitCommittee(unitRes.data) : null,
    districtCommittee: distRes.data ? mapDistrictCommittee(distRes.data, districtName) : null,
  };
};

export const createMunicipalityAtomic = async (payload: any) => {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.rpc('create_municipality_with_details', {
    p_district_id: payload.districtId,
    p_municipality_name: payload.municipalityName.trim(),
    p_municipality_type: payload.municipalityType,
    p_membership_year: Number(payload.membershipYear),
    p_total_members: Number(payload.totalMembers ?? 0),
    p_total_amount: Number(payload.totalAmount ?? 0),
    p_unit_conference_date: cleanOptionalDate(payload.unitConferenceDate),
    p_receipt_no: cleanOptionalText(payload.receiptNo),
    p_receipt_date: cleanOptionalDate(payload.receiptDate),
    p_remark: cleanOptionalText(payload.remark),
    p_secretary_name: cleanOptionalText(payload.secretaryName),
    p_secretary_phone: normalizeIndianPhone(payload.secretaryPhone),
    p_president_name: cleanOptionalText(payload.presidentName),
    p_president_phone: normalizeIndianPhone(payload.presidentPhone),
  });

  if (error) throw error;
  return data;
};

export const updateMunicipalityAtomic = async (id: string, payload: any) => {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.rpc('update_municipality_with_details', {
    p_municipality_id: id,
    p_district_id: payload.districtId ?? null,
    p_municipality_name: payload.municipalityName ? payload.municipalityName.trim() : null,
    p_municipality_type: payload.municipalityType ?? null,
    p_membership_year: Number(payload.membershipYear),
    p_total_members: Number(payload.totalMembers ?? 0),
    p_total_amount: Number(payload.totalAmount ?? 0),
    p_unit_conference_date: cleanOptionalDate(payload.unitConferenceDate),
    p_receipt_no: cleanOptionalText(payload.receiptNo),
    p_receipt_date: cleanOptionalDate(payload.receiptDate),
    p_remark: cleanOptionalText(payload.remark),
    p_secretary_name: cleanOptionalText(payload.secretaryName),
    p_secretary_phone: normalizeIndianPhone(payload.secretaryPhone),
    p_president_name: cleanOptionalText(payload.presidentName),
    p_president_phone: normalizeIndianPhone(payload.presidentPhone),
  });

  if (error) throw error;
  return data;
};

export const deleteMunicipalityOrYearRecord = async (
  id: string,
  options: { year?: number; permanent?: boolean }
) => {
  const supabase = getSupabaseAdmin();

  if (options.permanent) {
    // Only allow permanent deletion when NO historical membership or committee records exist
    const [recCount, unitCount] = await Promise.all([
      supabase
        .from('membership_records')
        .select('id', { count: 'exact', head: true })
        .eq('municipality_id', id),
      supabase
        .from('unit_committees')
        .select('id', { count: 'exact', head: true })
        .eq('municipality_id', id),
    ]);

    if ((recCount.count || 0) > 0 || (unitCount.count || 0) > 0) {
      throw new AppError(
        'Cannot permanently delete this municipality because historical membership or unit committee records exist.',
        409
      );
    }

    const { error } = await supabase.from('municipalities').delete().eq('id', id);
    if (error) throw error;

    return { deletedType: 'municipality', id };
  }

  if (!options.year) {
    throw new AppError(
      'Membership year is required to delete a year-specific membership record.',
      400
    );
  }

  const { data: existing, error: findErr } = await supabase
    .from('membership_records')
    .select('id')
    .eq('municipality_id', id)
    .eq('membership_year', options.year)
    .maybeSingle();

  if (findErr) throw findErr;
  if (!existing) {
    throw new AppError(
      `No membership record found for year ${options.year} to delete.`,
      404
    );
  }

  const { error } = await supabase
    .from('membership_records')
    .delete()
    .eq('id', existing.id);

  if (error) throw error;

  return { deletedType: 'membership_record', id: existing.id, municipalityId: id, year: options.year };
};

export const getMunicipalityHistory = async (id: string) => {
  const supabase = getSupabaseAdmin();

  const { data: muni, error: muniErr } = await supabase
    .from('municipalities')
    .select('id, municipality_name, municipality_type, district_id, districts!inner(id, district_name)')
    .eq('id', id)
    .maybeSingle();

  if (muniErr) throw muniErr;
  if (!muni) throw new AppError('Municipality not found', 404);

  const [recRes, unitRes, distRes] = await Promise.all([
    supabase
      .from('membership_records')
      .select('*')
      .eq('municipality_id', id)
      .order('membership_year', { ascending: false }),
    supabase
      .from('unit_committees')
      .select('membership_year, secretary_name, secretary_phone, president_name, president_phone')
      .eq('municipality_id', id),
    supabase
      .from('district_committees')
      .select('membership_year, district_conference_date')
      .eq('district_id', muni.district_id),
  ]);

  if (recRes.error) throw recRes.error;
  if (unitRes.error) throw unitRes.error;
  if (distRes.error) throw distRes.error;

  const distConfMap = new Map<number, string | null>();
  for (const dc of distRes.data || []) {
    distConfMap.set(Number(dc.membership_year), dc.district_conference_date ?? null);
  }

  const unitMap = new Map<number, any>();
  for (const uc of unitRes.data || []) {
    unitMap.set(Number(uc.membership_year), uc);
  }

  const history = (recRes.data || []).map((r: any) => {
    const yr = Number(r.membership_year);
    const uc = unitMap.get(yr);
    return {
      id: r.id,
      municipalityId: r.municipality_id,
      membershipYear: yr,
      totalMembers: Number(r.total_members),
      totalAmount: Number(r.total_amount),
      unitConferenceDate: r.unit_conference_date ?? null,
      districtConferenceDate: distConfMap.get(yr) ?? null,
      receiptNo: r.receipt_no ?? null,
      receiptDate: r.receipt_date ?? null,
      remark: r.remark ?? null,
      hasUnitCommittee: Boolean(uc),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  });

  const totals = history.reduce(
    (acc, r) => {
      acc.totalMembers += r.totalMembers;
      acc.totalAmount += r.totalAmount;
      return acc;
    },
    { totalMembers: 0, totalAmount: 0 }
  );
  totals.totalAmount = Math.round(totals.totalAmount * 100) / 100;

  const districtObj: any = Array.isArray(muni.districts) ? muni.districts[0] : muni.districts;

  return {
    municipality: {
      id: muni.id,
      municipalityName: muni.municipality_name,
      municipalityType: muni.municipality_type,
      districtId: muni.district_id,
      districtName: districtObj?.district_name || '',
    },
    history,
    totals,
  };
};

export const getUnitCommittee = async (municipalityId: string, year: number) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('unit_committees')
    .select('*')
    .eq('municipality_id', municipalityId)
    .eq('membership_year', year)
    .maybeSingle();

  if (error) throw error;
  return data ? mapUnitCommittee(data) : null;
};

export const upsertUnitCommittee = async (
  municipalityId: string,
  year: number,
  payload: {
    secretaryName?: string | null;
    secretaryPhone?: string | null;
    presidentName?: string | null;
    presidentPhone?: string | null;
  }
) => {
  const supabase = getSupabaseAdmin();

  const record = {
    municipality_id: municipalityId,
    membership_year: year,
    secretary_name: cleanOptionalText(payload.secretaryName),
    secretary_phone: normalizeIndianPhone(payload.secretaryPhone),
    president_name: cleanOptionalText(payload.presidentName),
    president_phone: normalizeIndianPhone(payload.presidentPhone),
  };

  const { data, error } = await supabase
    .from('unit_committees')
    .upsert(record, { onConflict: 'municipality_id,membership_year' })
    .select('*')
    .single();

  if (error) throw error;
  return mapUnitCommittee(data);
};

export const getDashboardStats = async (options: { districtId?: string; year?: number }) => {
  const supabase = getSupabaseAdmin();
  const year = options.year || getCurrentYear();
  const districtFilter =
    options.districtId && options.districtId !== 'all' && isValidUuid(options.districtId)
      ? options.districtId
      : undefined;

  const [distCountRes, dataset] = await Promise.all([
    districtFilter
      ? Promise.resolve({ count: 1, error: null })
      : supabase.from('districts').select('id', { count: 'exact', head: true }),
    fetchMunicipalityDataset({
      districtId: districtFilter,
      year,
      includeCommittees: false,
    }),
  ]);

  if (distCountRes.error) throw distCountRes.error;

  const totalMunicipalities = dataset.rows.filter(
    (r) => r.municipalityType === 'Municipality'
  ).length;
  const totalMunicipalCorporations = dataset.rows.filter(
    (r) => r.municipalityType === 'Municipal Corporation'
  ).length;

  return {
    totalDistricts: distCountRes.count ?? 0,
    totalMunicipalities,
    totalMunicipalCorporations,
    totalLocalBodies: dataset.rows.length,
    totalMembers: dataset.totals.totalMembers,
    totalAmount: dataset.totals.totalAmount,
    membershipYear: year,
    districtId: districtFilter || null,
  };
};
