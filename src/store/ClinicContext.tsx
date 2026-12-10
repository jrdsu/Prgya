import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialClinicDatabase } from '../data/seedData';
import {
  AppView,
  BackupSnapshot,
  ClinicDatabase,
  ClinicSettings,
  Medicine,
  Patient,
  PrescribedMedicine,
  Prescription,
  StockTransaction,
} from '../types/clinic';
import { getTodayISO, normalizeIndianMobile } from '../utils/dateUtils';
import { getStockStats } from '../utils/exportUtils';

const STORAGE_KEY = 'pragya_homeo_clinic_db_v1';

export type StockStatusFilter = 'all' | 'available' | 'low' | 'out';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface PatientInput {
  id?: string;
  name: string;
  age: number;
  mobile: string;
  address: string;
  aadhaar?: string;
  symptoms: string;
  diagnosis: string;
  visitDate: string;
}

interface IssuePrescriptionInput {
  patientId: string;
  date: string;
  symptoms: string;
  diagnosis: string;
  medicines: PrescribedMedicine[];
  notes?: string;
}

interface ClinicContextValue {
  db: ClinicDatabase;
  activeView: AppView;
  navigate: (view: AppView, options?: {
    patientId?: string;
    editingPatientId?: string;
    stockFilter?: StockStatusFilter;
    openAddStock?: boolean;
    focusSearch?: boolean;
  }) => void;
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string | null) => void;
  editingPatientId: string | null;
  setEditingPatientId: (id: string | null) => void;
  stockFilterPreset: StockStatusFilter;
  setStockFilterPreset: (filter: StockStatusFilter) => void;
  shouldOpenAddStock: boolean;
  clearOpenAddStock: () => void;
  shouldFocusSearch: boolean;
  clearFocusSearch: () => void;
  nextPatientId: string;
  stats: {
    totalPatients: number;
    todaysPatients: number;
    totalMedicines: number;
    lowStockCount: number;
    outOfStockCount: number;
    alertCount: number;
  };
  savePatient: (input: PatientInput) => Patient;
  recordReturningVisit: (patientId: string, visitDate: string, symptoms: string, diagnosis: string) => Patient | null;
  issuePrescription: (input: IssuePrescriptionInput) => Prescription;
  addMedicine: (med: Omit<Medicine, 'id' | 'updatedAt'>) => Medicine;
  restockMedicine: (medicineId: string, addQty: number, note: string, newExpiry?: string, newPrice?: number) => void;
  updateSettings: (settings: ClinicSettings) => void;
  createBackup: () => BackupSnapshot;
  restoreFromBackupJson: (rawJson: string) => { ok: boolean; error?: string };
  toasts: ToastMessage[];
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

function loadInitialDb(): ClinicDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClinicDatabase;
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.medicines)) {
        return {
          ...createInitialClinicDatabase(),
          ...parsed,
          settings: {
            ...createInitialClinicDatabase().settings,
            ...(parsed.settings || {}),
          },
          backups: Array.isArray(parsed.backups) ? parsed.backups : [],
        };
      }
    }
  } catch {
    // Fallback to initial seed data if local storage is corrupted
  }
  return createInitialClinicDatabase();
}

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<ClinicDatabase>(() => loadInitialDb());
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [stockFilterPreset, setStockFilterPreset] = useState<StockStatusFilter>('all');
  const [shouldOpenAddStock, setShouldOpenAddStock] = useState(false);
  const [shouldFocusSearch, setShouldFocusSearch] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota warnings silently
    }
  }, [db]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((
    view: AppView,
    options?: {
      patientId?: string;
      editingPatientId?: string;
      stockFilter?: StockStatusFilter;
      openAddStock?: boolean;
      focusSearch?: boolean;
    }
  ) => {
    if (options?.patientId !== undefined) setSelectedPatientId(options.patientId);
    if (options?.editingPatientId !== undefined) {
      setEditingPatientId(options.editingPatientId);
    } else if (view !== 'patient-registration') {
      setEditingPatientId(null);
    }
    if (options?.stockFilter) {
      setStockFilterPreset(options.stockFilter);
    } else if (view === 'medicine-stock') {
      setStockFilterPreset('all');
    }
    setShouldOpenAddStock(Boolean(options?.openAddStock));
    setShouldFocusSearch(Boolean(options?.focusSearch));
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const nextPatientId = useMemo(() => {
    const year = new Date().getFullYear();
    const prefix = `PHC-${year}-`;
    let maxNum = 418;
    db.patients.forEach((p) => {
      if (p.id.startsWith(prefix)) {
        const n = parseInt(p.id.slice(prefix.length), 10);
        if (!Number.isNaN(n) && n > maxNum) maxNum = n;
      }
    });
    return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
  }, [db.patients]);

  const stats = useMemo(() => {
    const today = getTodayISO();
    const todaysPatients = db.patients.filter((p) => p.lastVisitDate === today).length;
    const stockStats = getStockStats(db.medicines);
    return {
      totalPatients: db.patients.length,
      todaysPatients,
      totalMedicines: stockStats.total,
      lowStockCount: stockStats.low,
      outOfStockCount: stockStats.out,
      alertCount: stockStats.low + stockStats.out,
    };
  }, [db.patients, db.medicines]);

  const savePatient = useCallback((input: PatientInput): Patient => {
    const cleanMobile = normalizeIndianMobile(input.mobile);
    const nowIso = new Date().toISOString();
    let savedPatient: Patient | null = null;

    setDb((prev) => {
      if (input.id) {
        const existing = prev.patients.find((p) => p.id === input.id);
        if (existing) {
          savedPatient = {
            ...existing,
            name: input.name.trim(),
            age: input.age,
            mobile: cleanMobile,
            address: input.address.trim(),
            aadhaar: input.aadhaar?.trim() || '',
            symptoms: input.symptoms.trim(),
            diagnosis: input.diagnosis.trim(),
            lastVisitDate: input.visitDate || existing.lastVisitDate,
          };
          return {
            ...prev,
            patients: prev.patients.map((p) => (p.id === existing.id ? savedPatient! : p)),
          };
        }
      }

      const newId = input.id || nextPatientId;
      savedPatient = {
        id: newId,
        name: input.name.trim(),
        age: input.age,
        mobile: cleanMobile,
        address: input.address.trim(),
        aadhaar: input.aadhaar?.trim() || '',
        symptoms: input.symptoms.trim(),
        diagnosis: input.diagnosis.trim(),
        firstVisitDate: input.visitDate || getTodayISO(),
        lastVisitDate: input.visitDate || getTodayISO(),
        visitCount: 1,
        createdAt: nowIso,
      };
      return {
        ...prev,
        patients: [savedPatient, ...prev.patients],
      };
    });

    return savedPatient!;
  }, [nextPatientId]);

  const recordReturningVisit = useCallback(
    (patientId: string, visitDate: string, symptoms: string, diagnosis: string): Patient | null => {
      let updated: Patient | null = null;
      setDb((prev) => {
        const existing = prev.patients.find((p) => p.id === patientId);
        if (!existing) return prev;
        updated = {
          ...existing,
          symptoms: symptoms.trim() || existing.symptoms,
          diagnosis: diagnosis.trim() || existing.diagnosis,
          lastVisitDate: visitDate || getTodayISO(),
          visitCount: existing.visitCount + 1,
        };
        return {
          ...prev,
          patients: prev.patients.map((p) => (p.id === patientId ? updated! : p)),
        };
      });
      return updated;
    },
    []
  );

  const issuePrescription = useCallback((input: IssuePrescriptionInput): Prescription => {
    const nowIso = new Date().toISOString();
    const rxId = `RX-${new Date().getFullYear()}-${String(1043 + db.prescriptions.length).padStart(4, '0')}`;
    const targetPatient = db.patients.find((p) => p.id === input.patientId);

    const newRx: Prescription = {
      id: rxId,
      patientId: input.patientId,
      patientName: targetPatient?.name || 'Patient',
      patientAge: targetPatient?.age || 0,
      patientMobile: targetPatient?.mobile || '',
      diagnosis: input.diagnosis.trim(),
      symptoms: input.symptoms.trim(),
      date: input.date,
      medicines: input.medicines,
      notes: input.notes?.trim() || '',
      createdAt: nowIso,
    };

    setDb((prev) => {
      const updatedMedicines = prev.medicines.map((m) => ({ ...m }));
      const newTransactions: StockTransaction[] = [];

      input.medicines.forEach((item, idx) => {
        if (item.source === 'inventory' && item.medicineId) {
          const med = updatedMedicines.find((m) => m.id === item.medicineId);
          if (med) {
            const qty = Math.max(0, item.quantityGiven);
            med.quantity = Math.max(0, med.quantity - qty);
            med.updatedAt = input.date;
            newTransactions.push({
              id: `TXN-${Date.now()}-${idx}`,
              medicineId: med.id,
              medicineName: med.name,
              potency: med.potency,
              type: 'ISSUE',
              quantityChange: -qty,
              balanceAfter: med.quantity,
              date: input.date,
              patientId: input.patientId,
              patientName: targetPatient?.name || 'Patient',
              prescriptionId: rxId,
              note: `Issued via Rx ${rxId}`,
              createdAt: nowIso,
            });
          }
        }
      });

      const updatedPatients = prev.patients.map((p) => {
        if (p.id !== input.patientId) return p;
        return {
          ...p,
          diagnosis: input.diagnosis.trim() || p.diagnosis,
          symptoms: input.symptoms.trim() || p.symptoms,
          lastVisitDate: input.date,
          visitCount: p.visitCount + 1,
        };
      });

      return {
        ...prev,
        patients: updatedPatients,
        medicines: updatedMedicines,
        prescriptions: [newRx, ...prev.prescriptions],
        transactions: [...newTransactions, ...prev.transactions],
      };
    });

    return newRx;
  }, [db.patients, db.prescriptions.length]);

  const addMedicine = useCallback((medInput: Omit<Medicine, 'id' | 'updatedAt'>): Medicine => {
    const today = getTodayISO();
    const nowIso = new Date().toISOString();
    const newId = `MED-${String(Date.now()).slice(-5)}`;
    const newMed: Medicine = {
      ...medInput,
      id: newId,
      updatedAt: today,
    };

    setDb((prev) => {
      const openingTxn: StockTransaction | null =
        newMed.quantity > 0
          ? {
              id: `TXN-${Date.now()}`,
              medicineId: newMed.id,
              medicineName: newMed.name,
              potency: newMed.potency,
              type: 'PURCHASE',
              quantityChange: newMed.quantity,
              balanceAfter: newMed.quantity,
              date: today,
              note: newMed.batchNumber ? `Initial stock — Batch ${newMed.batchNumber}` : 'Initial stock added',
              createdAt: nowIso,
            }
          : null;

      return {
        ...prev,
        medicines: [...prev.medicines, newMed],
        transactions: openingTxn ? [openingTxn, ...prev.transactions] : prev.transactions,
      };
    });

    return newMed;
  }, []);

  const restockMedicine = useCallback(
    (medicineId: string, addQty: number, note: string, newExpiry?: string, newPrice?: number) => {
      const today = getTodayISO();
      const nowIso = new Date().toISOString();

      setDb((prev) => {
        let txn: StockTransaction | null = null;
        const updatedMeds = prev.medicines.map((m) => {
          if (m.id !== medicineId) return m;
          const nextQty = Math.max(0, m.quantity + addQty);
          txn = {
            id: `TXN-${Date.now()}`,
            medicineId: m.id,
            medicineName: m.name,
            potency: m.potency,
            type: 'PURCHASE',
            quantityChange: addQty,
            balanceAfter: nextQty,
            date: today,
            note: note.trim() || 'Stock purchase added',
            createdAt: nowIso,
          };
          return {
            ...m,
            quantity: nextQty,
            expiryDate: newExpiry || m.expiryDate,
            unitPrice: newPrice !== undefined && !Number.isNaN(newPrice) ? newPrice : m.unitPrice,
            updatedAt: today,
          };
        });

        return {
          ...prev,
          medicines: updatedMeds,
          transactions: txn ? [txn, ...prev.transactions] : prev.transactions,
        };
      });
    },
    []
  );

  const updateSettings = useCallback((settings: ClinicSettings) => {
    setDb((prev) => ({
      ...prev,
      settings,
    }));
  }, []);

  const createBackup = useCallback((): BackupSnapshot => {
    const nowIso = new Date().toISOString();
    const dateStamp = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).replace(/\s+/g, '');

    const exportBody = {
      version: db.version,
      exportedAt: nowIso,
      clinicName: db.settings.clinicName,
      patients: db.patients,
      prescriptions: db.prescriptions,
      medicines: db.medicines,
      transactions: db.transactions,
      settings: db.settings,
    };

    const payloadJson = JSON.stringify(exportBody, null, 2);
    const snapshot: BackupSnapshot = {
      id: `BKP-${Date.now()}`,
      filename: `PragyaClinic_${dateStamp}.json`,
      createdAt: nowIso,
      sizeBytes: new Blob([payloadJson]).size,
      patientCount: db.patients.length,
      prescriptionCount: db.prescriptions.length,
      medicineCount: db.medicines.length,
      transactionCount: db.transactions.length,
      payloadJson,
    };

    setDb((prev) => ({
      ...prev,
      lastBackupAt: nowIso,
      backups: [snapshot, ...prev.backups].slice(0, 10),
    }));

    return snapshot;
  }, [db]);

  const restoreFromBackupJson = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      if (
        !parsed ||
        !Array.isArray(parsed.patients) ||
        !Array.isArray(parsed.medicines) ||
        !Array.isArray(parsed.prescriptions)
      ) {
        return { ok: false, error: 'Invalid backup structure. Missing patients, medicines, or prescriptions.' };
      }

      setDb((prev) => ({
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        patients: parsed.patients,
        prescriptions: parsed.prescriptions,
        medicines: parsed.medicines,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        settings: parsed.settings ? { ...prev.settings, ...parsed.settings } : prev.settings,
        backups: prev.backups,
        lastBackupAt: prev.lastBackupAt,
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  }, []);

  const value: ClinicContextValue = {
    db,
    activeView,
    navigate,
    selectedPatientId,
    setSelectedPatientId,
    editingPatientId,
    setEditingPatientId,
    stockFilterPreset,
    setStockFilterPreset,
    shouldOpenAddStock,
    clearOpenAddStock: () => setShouldOpenAddStock(false),
    shouldFocusSearch,
    clearFocusSearch: () => setShouldFocusSearch(false),
    nextPatientId,
    stats,
    savePatient,
    recordReturningVisit,
    issuePrescription,
    addMedicine,
    restockMedicine,
    updateSettings,
    createBackup,
    restoreFromBackupJson,
    toasts,
    showToast,
    dismissToast,
  };

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
};

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}
