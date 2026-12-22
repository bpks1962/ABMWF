/**
 * Normalizes and validates an Indian 10-digit mobile number.
 * Accepts optional +91 or 91 prefix, spaces, or dashes.
 * Returns normalized string (e.g., "+919876543210" or "9876543210" -> "+919876543210"),
 * or null if input is empty/blank.
 */
export const normalizeIndianPhone = (raw?: string | null): string | null => {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // Strip spaces, dashes, parentheses
  const cleaned = trimmed.replace(/[\s\-()]/g, '');

  // Handle +91XXXXXXXXXX or 91XXXXXXXXXX or XXXXXXXXXX
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  return cleaned;
};

export const isValidIndianPhone = (raw?: string | null): boolean => {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return true;
  }
  const normalized = normalizeIndianPhone(raw);
  return Boolean(normalized && /^\+91[6-9]\d{9}$/.test(normalized));
};

export const formatDateDDMMYYYY = (dateStr?: string | null): string => {
  if (!dateStr) return '-';
  const datePart = String(dateStr).slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return String(dateStr);
  const [y, m, d] = parts;
  return `${d}-${m}-${y}`;
};

export const formatINR = (amount?: number | string | null): string => {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const cleanOptionalText = (value?: string | null): string | null => {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed === '' ? null : trimmed;
};

export const cleanOptionalDate = (value?: string | null): string | null => {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return null;
};

export const sanitizeCsvLikeSearch = (value: string): string => {
  return value.replace(/[%_(),]/g, ' ').trim();
};
