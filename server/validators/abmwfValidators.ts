import { z } from 'zod';
import { isValidIndianPhone } from '../utils/format';

export const uuidSchema = z.string().uuid('Invalid UUID identifier');

export const yearSchema = z.coerce
  .number()
  .int('Membership year must be a whole number')
  .min(1950, 'Membership year must be 1950 or later')
  .max(2100, 'Membership year must be 2100 or earlier');

export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(20, 'Phone number is too long')
  .optional()
  .nullable()
  .refine((val) => isValidIndianPhone(val), {
    message: 'Enter a valid 10-digit Indian mobile number (optional +91 prefix)',
  });

export const optionalDateSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: 'Date must be in YYYY-MM-DD format',
  });

export const optionalStringSchema = (max = 200) =>
  z.string().trim().max(max).optional().nullable();

export const municipalityTypeSchema = z.enum(['Municipality', 'Municipal Corporation'], {
  errorMap: () => ({ message: 'Type must be Municipality or Municipal Corporation' }),
});

export const districtIdParamSchema = z.object({
  id: uuidSchema,
});

export const districtYearParamSchema = z.object({
  id: uuidSchema,
  year: yearSchema,
});

export const municipalityIdParamSchema = z.object({
  id: uuidSchema,
});

export const municipalityYearParamSchema = z.object({
  id: uuidSchema,
  year: yearSchema,
});

export const recordIdParamSchema = z.object({
  id: uuidSchema,
});

export const districtCommitteeBodySchema = z.object({
  membershipYear: yearSchema.optional(),
  districtConferenceDate: optionalDateSchema,
  secretaryName: optionalStringSchema(200),
  secretaryPhone: optionalPhoneSchema,
  presidentName: optionalStringSchema(200),
  presidentPhone: optionalPhoneSchema,
  cashierName: optionalStringSchema(200),
  cashierPhone: optionalPhoneSchema,
});

export const unitCommitteeBodySchema = z.object({
  membershipYear: yearSchema.optional(),
  secretaryName: optionalStringSchema(200),
  secretaryPhone: optionalPhoneSchema,
  presidentName: optionalStringSchema(200),
  presidentPhone: optionalPhoneSchema,
});

export const createMunicipalityBodySchema = z.object({
  districtId: uuidSchema,
  municipalityName: z.string().trim().min(1, 'Municipality name is required').max(200),
  municipalityType: municipalityTypeSchema,
  membershipYear: yearSchema,
  totalMembers: z.coerce.number().int('Total members must be an integer').min(0, 'Total members cannot be negative').default(0),
  totalAmount: z.coerce.number().min(0, 'Total amount cannot be negative').max(999999999999.99).default(0),
  unitConferenceDate: optionalDateSchema,
  receiptNo: optionalStringSchema(100),
  receiptDate: optionalDateSchema,
  remark: optionalStringSchema(2000),
  secretaryName: optionalStringSchema(200),
  secretaryPhone: optionalPhoneSchema,
  presidentName: optionalStringSchema(200),
  presidentPhone: optionalPhoneSchema,
});

export const updateMunicipalityBodySchema = z.object({
  districtId: uuidSchema.optional(),
  municipalityName: z.string().trim().min(1, 'Municipality name is required').max(200).optional(),
  municipalityType: municipalityTypeSchema.optional(),
  membershipYear: yearSchema,
  totalMembers: z.coerce.number().int('Total members must be an integer').min(0, 'Total members cannot be negative').default(0),
  totalAmount: z.coerce.number().min(0, 'Total amount cannot be negative').max(999999999999.99).default(0),
  unitConferenceDate: optionalDateSchema,
  receiptNo: optionalStringSchema(100),
  receiptDate: optionalDateSchema,
  remark: optionalStringSchema(2000),
  secretaryName: optionalStringSchema(200),
  secretaryPhone: optionalPhoneSchema,
  presidentName: optionalStringSchema(200),
  presidentPhone: optionalPhoneSchema,
});

export const createRecordBodySchema = z.object({
  municipalityId: uuidSchema,
  membershipYear: yearSchema,
  totalMembers: z.coerce.number().int('Total members must be an integer').min(0).default(0),
  totalAmount: z.coerce.number().min(0).default(0),
  unitConferenceDate: optionalDateSchema,
  receiptNo: optionalStringSchema(100),
  receiptDate: optionalDateSchema,
  remark: optionalStringSchema(2000),
});

export const updateRecordBodySchema = z.object({
  totalMembers: z.coerce.number().int('Total members must be an integer').min(0).optional(),
  totalAmount: z.coerce.number().min(0).optional(),
  unitConferenceDate: optionalDateSchema,
  receiptNo: optionalStringSchema(100),
  receiptDate: optionalDateSchema,
  remark: optionalStringSchema(2000),
});

export const bulkRecordItemSchema = z.object({
  municipalityId: uuidSchema,
  totalMembers: z.coerce.number().int('Total members must be an integer').min(0).default(0),
  totalAmount: z.coerce.number().min(0).max(999999999999.99).default(0),
  unitConferenceDate: optionalDateSchema,
  receiptNo: optionalStringSchema(100),
  receiptDate: optionalDateSchema,
  remark: optionalStringSchema(2000),
});

export const bulkUpsertRecordsBodySchema = z.object({
  membershipYear: yearSchema,
  records: z.array(bulkRecordItemSchema).min(1, 'At least one record is required').max(500),
});

export const municipalityListQuerySchema = z.object({
  districtId: z.string().trim().optional(),
  year: z.coerce.number().int().min(1950).max(2100).optional(),
  type: z.string().trim().optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(25),
  sortBy: z.enum([
    'districtName',
    'municipalityName',
    'municipalityType',
    'totalMembers',
    'totalAmount',
    'unitConferenceDate',
    'districtConferenceDate',
    'receiptNo',
    'receiptDate',
  ]).default('municipalityName'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  report: z.enum(['summary', 'committee']).optional(),
});
