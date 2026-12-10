export type DateFormatOption = 'DD MMM YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';

export type MedicineFormType = 'Dilution' | 'Globules' | 'Mother Tincture' | 'Trituration' | 'Biochemic' | 'Drops';

export type MedicineStockStatus = 'available' | 'low' | 'out';

export interface Patient {
  id: string; // e.g., PHC-2026-0418
  name: string;
  age: number;
  mobile: string; // 10-digit normalized or formatted
  address: string;
  aadhaar?: string;
  symptoms: string;
  diagnosis: string;
  firstVisitDate: string; // ISO YYYY-MM-DD
  lastVisitDate: string; // ISO YYYY-MM-DD
  visitCount: number;
  createdAt: string;
}

export interface PrescribedMedicine {
  id: string;
  source: 'inventory' | 'manual';
  medicineId?: string; // links to Medicine.id when source === 'inventory'
  medicineName: string;
  potency: string;
  quantityGiven: number;
  unitLabel: string; // e.g. 'Bottle', 'Drams', 'Vial'
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface Prescription {
  id: string; // e.g., RX-2026-1042
  patientId: string;
  patientName: string;
  patientAge: number;
  patientMobile: string;
  diagnosis: string;
  symptoms: string;
  date: string; // ISO YYYY-MM-DD
  medicines: PrescribedMedicine[];
  notes?: string;
  createdAt: string;
}

export interface Medicine {
  id: string;
  name: string;
  potency: string;
  form: MedicineFormType;
  unitLabel: string; // e.g. 'Bottles', 'Vials'
  quantity: number;
  lowStockThreshold: number;
  unitPrice: number;
  expiryDate: string; // YYYY-MM format e.g., 2028-03
  batchNumber?: string;
  updatedAt: string;
}

export interface StockTransaction {
  id: string;
  medicineId: string;
  medicineName: string;
  potency: string;
  type: 'PURCHASE' | 'ISSUE' | 'ADJUSTMENT';
  quantityChange: number; // positive for purchase, negative for issue
  balanceAfter: number;
  date: string; // ISO YYYY-MM-DD
  patientId?: string;
  patientName?: string;
  prescriptionId?: string;
  note: string;
  createdAt: string;
}

export interface ClinicSettings {
  clinicName: string;
  doctorName: string;
  clinicMobile: string;
  clinicAddress: string;
  prescriptionHeader: string;
  prescriptionFooter: string;
  dateFormat: DateFormatOption;
  logoDataUrl?: string;
  exportFolderLabel: string;
  backupFolderLabel: string;
}

export interface BackupSnapshot {
  id: string;
  filename: string;
  createdAt: string; // ISO timestamp
  sizeBytes: number;
  patientCount: number;
  prescriptionCount: number;
  medicineCount: number;
  transactionCount: number;
  payloadJson: string;
}

export interface ClinicDatabase {
  version: number;
  patients: Patient[];
  prescriptions: Prescription[];
  medicines: Medicine[];
  transactions: StockTransaction[];
  settings: ClinicSettings;
  backups: BackupSnapshot[];
  lastBackupAt?: string;
}

export type AppView =
  | 'dashboard'
  | 'patient-registration'
  | 'patient-records'
  | 'medicine-prescription'
  | 'prescription-history'
  | 'medicine-stock'
  | 'reports-export'
  | 'backup-restore'
  | 'clinic-settings';
