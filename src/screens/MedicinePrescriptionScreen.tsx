import React, { useMemo, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { PatientHistoryModal, PrescriptionPreviewModal } from '../components/Modals';
import { useClinic } from '../store/ClinicContext';
import { PrescribedMedicine, Prescription } from '../types/clinic';
import { formatClinicDate, getTodayISO } from '../utils/dateUtils';
import { generatePrescriptionPdfBlob, shareOrDownloadFile } from '../utils/exportUtils';

const POTENCY_OPTIONS = ['6C', '30C', '200C', '1M', '10M', 'Q (Mother Tincture)', '6X', '12X'];

export const MedicinePrescriptionScreen: React.FC = () => {
  const {
    db,
    selectedPatientId,
    setSelectedPatientId,
    issuePrescription,
    navigate,
    showToast,
  } = useClinic();

  const patient = useMemo(() => {
    if (selectedPatientId) {
      const found = db.patients.find((p) => p.id === selectedPatientId);
      if (found) return found;
    }
    return db.patients[0] || null;
  }, [db.patients, selectedPatientId]);

  const [rxDate, setRxDate] = useState(getTodayISO());
  const [diagnosis, setDiagnosis] = useState(patient?.diagnosis || '');
  const [symptoms, setSymptoms] = useState(patient?.symptoms || '');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<PrescribedMedicine[]>([]);

  // Sync diagnosis/symptoms when patient switches
  const [lastPatientId, setLastPatientId] = useState<string | null>(patient?.id || null);
  if (patient && patient.id !== lastPatientId) {
    setLastPatientId(patient.id);
    setDiagnosis(patient.diagnosis);
    setSymptoms(patient.symptoms);
    setItems([]);
  }

  // Add Medicine Form State
  const [entryMode, setEntryMode] = useState<'inventory' | 'manual'>('inventory');
  const availableMedicines = useMemo(
    () => [...db.medicines].sort((a, b) => a.name.localeCompare(b.name)),
    [db.medicines]
  );

  const [selectedMedId, setSelectedMedId] = useState<string>(() => availableMedicines[0]?.id || '');
  const [manualMedName, setManualMedName] = useState('');
  const [potency, setPotency] = useState<string>(availableMedicines[0]?.potency || '200C');
  const [quantityGiven, setQuantityGiven] = useState<string>('1');
  const [dosage, setDosage] = useState('4 pills');
  const [frequency, setFrequency] = useState('3 times daily');
  const [duration, setDuration] = useState('7 days');
  const [instructions, setInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Modals
  const [patientPickerOpen, setPatientPickerOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [issuedPreviewRx, setIssuedPreviewRx] = useState<Prescription | null>(null);

  const selectedInventoryMed = useMemo(
    () => db.medicines.find((m) => m.id === selectedMedId) || null,
    [db.medicines, selectedMedId]
  );

  // Calculate remaining stock accounting for items already added to current Rx draft
  const effectiveStock = useMemo(() => {
    if (!selectedInventoryMed) return 0;
    const alreadyUsed = items
      .filter((i) => i.source === 'inventory' && i.medicineId === selectedInventoryMed.id)
      .reduce((acc, i) => acc + i.quantityGiven, 0);
    return Math.max(0, selectedInventoryMed.quantity - alreadyUsed);
  }, [selectedInventoryMed, items]);

  const handleSelectInventoryMed = (medId: string) => {
    setSelectedMedId(medId);
    const med = db.medicines.find((m) => m.id === medId);
    if (med) {
      setPotency(med.potency);
    }
    setFormError(null);
  };

  const handleAddMedicine = () => {
    setFormError(null);
    const qtyNum = Number(quantityGiven);
    if (Number.isNaN(qtyNum) || qtyNum <= 0) {
      setFormError('Quantity given must be at least 1.');
      return;
    }
    if (!dosage.trim() || !frequency.trim() || !duration.trim()) {
      setFormError('Please fill in dosage, frequency, and duration.');
      return;
    }

    if (entryMode === 'inventory') {
      if (!selectedInventoryMed) {
        setFormError('Please select a medicine from inventory.');
        return;
      }
      if (effectiveStock <= 0) {
        setFormError(`${selectedInventoryMed.name} is out of stock. Restock or use Manual Entry.`);
        return;
      }
      if (qtyNum > effectiveStock) {
        setFormError(`Only ${effectiveStock} ${selectedInventoryMed.unitLabel} available in stock.`);
        return;
      }

      const unitSingular = selectedInventoryMed.unitLabel.replace(/s$/i, '') || 'Bottle';
      const newItem: PrescribedMedicine = {
        id: `RXM-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        source: 'inventory',
        medicineId: selectedInventoryMed.id,
        medicineName: selectedInventoryMed.name,
        potency: potency || selectedInventoryMed.potency,
        quantityGiven: qtyNum,
        unitLabel: unitSingular,
        dosage: dosage.trim(),
        frequency: frequency.trim(),
        duration: duration.trim(),
        instructions: instructions.trim(),
      };
      setItems((prev) => [...prev, newItem]);
      setInstructions('');
      showToast(`Added ${selectedInventoryMed.name} (${potency})`, 'info');
    } else {
      if (!manualMedName.trim()) {
        setFormError('Please enter a medicine name.');
        return;
      }
      const newItem: PrescribedMedicine = {
        id: `RXM-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        source: 'manual',
        medicineName: manualMedName.trim(),
        potency,
        quantityGiven: qtyNum,
        unitLabel: 'Unit',
        dosage: dosage.trim(),
        frequency: frequency.trim(),
        duration: duration.trim(),
        instructions: instructions.trim(),
      };
      setItems((prev) => [...prev, newItem]);
      setManualMedName('');
      setInstructions('');
      showToast(`Added ${newItem.medicineName} (${potency})`, 'info');
    }
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleIssuePrescription = () => {
    if (!patient) {
      showToast('Please select a patient first.', 'error');
      return;
    }
    if (items.length === 0) {
      setFormError('Add at least one medicine to issue this prescription.');
      showToast('Add at least one medicine before issuing.', 'warning');
      return;
    }

    const issued = issuePrescription({
      patientId: patient.id,
      date: rxDate,
      diagnosis: diagnosis || patient.diagnosis,
      symptoms: symptoms || patient.symptoms,
      medicines: items,
      notes,
    });

    setItems([]);
    setNotes('');
    showToast(`Issued ${issued.id} & updated medicine stock`, 'success');
    setIssuedPreviewRx(issued);
  };

  const handleShareDraftPdf = async () => {
    if (!patient) return;
    if (items.length === 0) {
      showToast('Add at least one medicine to generate PDF.', 'warning');
      return;
    }
    const draftRx: Prescription = {
      id: 'RX-DRAFT',
      patientId: patient.id,
      patientName: patient.name,
      patientAge: patient.age,
      patientMobile: patient.mobile,
      diagnosis: diagnosis || patient.diagnosis,
      symptoms: symptoms || patient.symptoms,
      date: rxDate,
      medicines: items,
      notes,
      createdAt: new Date().toISOString(),
    };
    const { blob, filename } = generatePrescriptionPdfBlob(draftRx, db.settings, patient);
    const res = await shareOrDownloadFile(blob, filename, `Prescription for ${patient.name}`);
    showToast(res === 'shared' ? `Shared ${filename}` : `Downloaded ${filename}`, 'success');
  };

  const filteredPickerPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return db.patients;
    return db.patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.mobile.includes(q)
    );
  }, [db.patients, patientSearch]);

  return (
    <ClinicShell
      mode="task"
      title="New Prescription"
      onBack={() => navigate('patient-records')}
      rightAction={
        <button
          type="button"
          onClick={handleShareDraftPdf}
          className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md rounded-md bg-secondary-container text-on-secondary-container font-label text-label-md hover:bg-secondary hover:text-on-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary shrink-0"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            picture_as_pdf
          </span>
          <span>Share PDF</span>
        </button>
      }
      bottomDock={
        <button
          type="button"
          onClick={handleIssuePrescription}
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            task_alt
          </span>
          <span>Issue Prescription &amp; Update Stock</span>
        </button>
      }
    >
      <div className="flex flex-col gap-gutter-lg max-w-3xl mx-auto">
        {/* Selected Patient Summary */}
        {patient ? (
          <section className="bg-primary-container/60 border border-outline-variant rounded-lg p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="font-title text-title-md text-on-primary-container truncate">
                  {patient.name}
                </h2>
                <span className="font-mono text-label-md text-on-primary-container tabular-nums shrink-0">
                  {patient.age} yrs
                </span>
              </div>
              <p className="font-mono text-label-md text-on-primary-container tabular-nums">
                {patient.id} • {diagnosis || patient.diagnosis}
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <span className="font-mono text-label-md text-on-primary-container tabular-nums">
                {formatClinicDate(rxDate, db.settings.dateFormat)}
              </span>
              <button
                type="button"
                onClick={() => setPatientPickerOpen(true)}
                className="px-gutter-sm py-gutter-xs min-h-[36px] rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-md hover:bg-surface-container-low"
              >
                Switch
              </button>
            </div>
          </section>
        ) : (
          <section className="bg-warning-container border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md">
            <p className="font-label text-label-lg text-on-warning-container">
              No patient registered yet. Register a patient to issue a prescription.
            </p>
            <button
              type="button"
              onClick={() => navigate('patient-registration')}
              className="px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-primary text-on-primary font-label text-label-md shrink-0"
            >
              Add Patient
            </button>
          </section>
        )}

        {/* Prescribed Medicines Added to Visit */}
        <section aria-labelledby="rx-list-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="rx-list-heading" className="font-headline text-headline-md text-on-surface">
              Prescribed Medicines ({items.length})
            </h2>
            {patient && (
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="font-label text-label-md text-secondary hover:underline"
              >
                Patient Rx History
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="bg-surface-container-lowest border border-dashed border-outline-variant rounded-lg p-gutter-lg text-center">
              <p className="font-body text-body-md text-on-surface-variant">
                No remedies added to this prescription yet. Use the form below to add from clinic
                stock or enter manually.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <h3 className="font-title text-title-md text-on-surface">
                        {item.medicineName}{' '}
                        <span
                          className={`font-mono ${
                            item.source === 'inventory' ? 'text-primary' : 'text-secondary'
                          }`}
                        >
                          {item.potency}
                        </span>
                      </h3>
                      <p className="font-body text-label-md text-on-surface-variant">
                        {item.dosage} • {item.frequency} • {item.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      {item.source === 'inventory' ? (
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
                          Qty: {item.quantityGiven} {item.unitLabel}
                        </span>
                      ) : (
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
                          Manual Entry
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.medicineName}`}
                        className="w-9 h-9 rounded-md text-error hover:bg-error-container/50 inline-flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                  {item.instructions && (
                    <p className="font-body text-body-md text-on-surface-variant">
                      {item.instructions}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Add Medicine Form */}
        <form
          id="add-medicine-rx-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleAddMedicine();
          }}
          className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">Add Medicine</h2>
            <div className="inline-flex rounded-md bg-surface-container p-gutter-xs gap-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  setEntryMode('inventory');
                  setFormError(null);
                }}
                className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md transition-colors ${
                  entryMode === 'inventory'
                    ? 'bg-surface-container-lowest text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Inventory
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryMode('manual');
                  setFormError(null);
                }}
                className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md transition-colors ${
                  entryMode === 'manual'
                    ? 'bg-surface-container-lowest text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Manual
              </button>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-gutter-md rounded-md bg-error-container text-on-error-container flex items-center gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
                error
              </span>
              <p className="font-label text-label-md">{formError}</p>
            </div>
          )}

          {/* 1. Medicine Name */}
          {entryMode === 'inventory' ? (
            <label className="flex flex-col gap-gutter-xs w-full">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-lg text-on-surface">
                  Medicine Name (From Stock) *
                </span>
                <span
                  className={`font-mono text-label-md tabular-nums ${
                    effectiveStock === 0
                      ? 'text-error'
                      : effectiveStock <= (selectedInventoryMed?.lowStockThreshold ?? 5)
                      ? 'text-warning'
                      : 'text-primary'
                  }`}
                >
                  In Stock: {effectiveStock}
                </span>
              </div>
              <select
                value={selectedMedId}
                onChange={(e) => handleSelectInventoryMed(e.target.value)}
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                {availableMedicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.potency}) — {m.quantity} {m.unitLabel}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Medicine Name *</span>
              <input
                type="text"
                value={manualMedName}
                onChange={(e) => setManualMedName(e.target.value)}
                placeholder="e.g. Gelsemium Sempervirens"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
          )}

          {/* 2. Potency & 5. Quantity Given */}
          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Potency *</span>
              <select
                value={potency}
                onChange={(e) => setPotency(e.target.value)}
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                {POTENCY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Quantity Given *</span>
              <input
                type="number"
                min={1}
                max={entryMode === 'inventory' ? Math.max(1, effectiveStock) : 99}
                value={quantityGiven}
                onChange={(e) => setQuantityGiven(e.target.value)}
                inputMode="numeric"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
          </div>

          {/* 3. Dosage & 4. Frequency */}
          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Dosage *</span>
              <input
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g. 4 pills"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Frequency *</span>
              <input
                type="text"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                placeholder="e.g. 3 times daily"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
          </div>

          {/* 6. Duration & 8. Date of Prescription */}
          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Duration *</span>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 7 days"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Date *</span>
              <input
                type="date"
                value={rxDate}
                onChange={(e) => setRxDate(e.target.value)}
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
          </div>

          {/* 7. Instructions */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-on-surface">Instructions</span>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Empty stomach, avoid strong odors"
              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-secondary-container text-on-secondary-container border border-outline-variant font-label text-label-lg transition-colors hover:bg-secondary hover:text-on-secondary"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              add
            </span>
            <span>Add Medicine to Prescription</span>
          </button>
        </form>

        {/* Visit Clinical Notes & Diagnosis Update */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-title-md text-on-surface">Visit Assessment &amp; Advice</h2>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">Diagnosis</span>
            <input
              type="text"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">
              General Doctor&apos;s Advice (Printed on PDF)
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Drink warm water, avoid sour foods for 7 days"
              className="w-full px-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>
        </section>
      </div>

      {/* Patient Switcher Modal */}
      {patientPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Patient"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
        >
          <div className="bg-surface-container-lowest w-full sm:max-w-lg max-h-[85vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden">
            <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Select Patient</h2>
              <button
                type="button"
                onClick={() => setPatientPickerOpen(false)}
                aria-label="Close patient selector"
                className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <div className="p-gutter-lg flex flex-col gap-gutter-md overflow-y-auto">
              <input
                type="search"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Search name, ID, or mobile..."
                className="w-full min-h-[44px] px-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:outline-none"
              />
              <div className="flex flex-col gap-gutter-sm">
                {filteredPickerPatients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPatientId(p.id);
                      setPatientPickerOpen(false);
                    }}
                    className={`text-left p-gutter-md rounded-md border flex items-center justify-between gap-gutter-sm ${
                      p.id === patient?.id
                        ? 'bg-primary-container/50 border-primary'
                        : 'border-outline-variant hover:bg-surface-container-low'
                    }`}
                  >
                    <div>
                      <p className="font-title text-title-md text-on-surface">{p.name}</p>
                      <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                        {p.id} • {p.age} yrs • {p.diagnosis}
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <PatientHistoryModal
        patient={historyOpen ? patient : null}
        onClose={() => setHistoryOpen(false)}
        onViewPrescription={(rx) => setIssuedPreviewRx(rx)}
      />
      <PrescriptionPreviewModal
        prescription={issuedPreviewRx}
        onClose={() => setIssuedPreviewRx(null)}
      />
    </ClinicShell>
  );
};
