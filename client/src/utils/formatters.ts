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

export const formatDateDDMMYYYY = (dateStr?: string | null, fallback = '-'): string => {
  if (!dateStr) return fallback;
  const datePart = String(dateStr).slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return String(dateStr);
  const [y, m, d] = parts;
  return `${d}-${m}-${y}`;
};

export const formatDateTimeDDMMYYYY = (isoStr?: string | null, fallback = 'Not Available'): string => {
  if (!isoStr) return fallback;
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return fallback;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const time = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return `${dd}-${mm}-${yyyy}, ${time}`;
};

export const isValidIndianPhone = (raw?: string | null): boolean => {
  if (!raw || !raw.trim()) return true;
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  return /^(\+91|91)?[6-9]\d{9}$/.test(cleaned);
};

export const toTelHref = (phone?: string | null): string => {
  if (!phone) return '';
  return `tel:${phone.replace(/[\s\-()]/g, '')}`;
};

export const getCurrentYear = (): number => new Date().getFullYear();

export const DEFAULT_START_YEAR = 2014;

export const getDefaultYears = (currentYear = getCurrentYear()): number[] => {
  const years: number[] = [];
  for (let y = currentYear + 2; y >= DEFAULT_START_YEAR; y -= 1) {
    years.push(y);
  }
  return years;
};
