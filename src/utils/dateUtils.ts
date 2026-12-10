import { DateFormatOption, Medicine, MedicineStockStatus } from '../types/clinic';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthStartISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function getYearStartISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-01-01`;
}

export function formatClinicDate(isoDate: string, format: DateFormatOption = 'DD MMM YYYY'): string {
  if (!isoDate) return '';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, mStr, dStr] = parts;
  const monthIdx = Number(mStr) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return isoDate;

  if (format === 'YYYY-MM-DD') {
    return `${y}-${mStr}-${dStr}`;
  }
  if (format === 'DD/MM/YYYY') {
    return `${dStr}/${mStr}/${y}`;
  }
  return `${dStr} ${MONTHS_SHORT[monthIdx]} ${y}`;
}

export function formatExpiryMonth(ym: string): string {
  if (!ym) return 'N/A';
  const parts = ym.split('-');
  if (parts.length !== 2) return ym;
  const [y, mStr] = parts;
  const idx = Number(mStr) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return ym;
  return `${MONTHS_SHORT[idx]} ${y}`;
}

export function formatTimestampReadable(isoTimestamp: string, format: DateFormatOption = 'DD MMM YYYY'): string {
  const dateObj = new Date(isoTimestamp);
  if (Number.isNaN(dateObj.getTime())) return isoTimestamp;
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const datePart = formatClinicDate(`${y}-${m}-${d}`, format);
  let hours = dateObj.getHours();
  const mins = String(dateObj.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${datePart}, ${String(hours).padStart(2, '0')}:${mins} ${ampm}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeIndianMobile(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function formatIndianMobile(mobile: string): string {
  const digits = normalizeIndianMobile(mobile);
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile;
}

export function formatAadhaarInput(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function getMedicineStatus(med: Pick<Medicine, 'quantity' | 'lowStockThreshold'>): MedicineStockStatus {
  if (med.quantity <= 0) return 'out';
  if (med.quantity <= med.lowStockThreshold) return 'low';
  return 'available';
}
