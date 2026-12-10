import React, { useEffect, useMemo, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { useClinic } from '../store/ClinicContext';
import {
  formatAadhaarInput,
  formatClinicDate,
  formatIndianMobile,
  getTodayISO,
  normalizeIndianMobile,
} from '../utils/dateUtils';

export const PatientRegistrationScreen: React.FC = () => {
  const { db, editingPatientId, nextPatientId, savePatient, navigate, showToast } = useClinic();

  const editingPatient = useMemo(
    () => (editingPatientId ? db.patients.find((p) => p.id === editingPatientId) || null : null),
    [db.patients, editingPatientId]
  );

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [visitDate, setVisitDate] = useState(getTodayISO());
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [returningOpen, setReturningOpen] = useState(false);
  const [returningQuery, setReturningQuery] = useState('');

  useEffect(() => {
    if (editingPatient) {
      setName(editingPatient.name);
      setAge(String(editingPatient.age));
      setVisitDate(editingPatient.lastVisitDate || getTodayISO());
      setMobile(editingPatient.mobile);
      setAddress(editingPatient.address);
      setAadhaar(editingPatient.aadhaar || '');
      setSymptoms(editingPatient.symptoms);
      setDiagnosis(editingPatient.diagnosis);
    } else {
      setName('');
      setAge('');
      setVisitDate(getTodayISO());
      setMobile('');
      setAddress('');
      setAadhaar('');
      setSymptoms('');
      setDiagnosis('');
    }
    setErrorMsg(null);
  }, [editingPatient]);

  const handleReset = () => {
    if (editingPatient) {
      setName(editingPatient.name);
      setAge(String(editingPatient.age));
      setVisitDate(editingPatient.lastVisitDate || getTodayISO());
      setMobile(editingPatient.mobile);
      setAddress(editingPatient.address);
      setAadhaar(editingPatient.aadhaar || '');
      setSymptoms(editingPatient.symptoms);
      setDiagnosis(editingPatient.diagnosis);
    } else {
      setName('');
      setAge('');
      setVisitDate(getTodayISO());
      setMobile('');
      setAddress('');
      setAadhaar('');
      setSymptoms('');
      setDiagnosis('');
    }
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAge = Number(age);
    const cleanMob = normalizeIndianMobile(mobile);

    if (!name.trim()) {
      setErrorMsg('Please enter the patient name.');
      return;
    }
    if (Number.isNaN(numericAge) || numericAge < 0 || numericAge > 120 || !age.trim()) {
      setErrorMsg('Please enter a valid age between 0 and 120.');
      return;
    }
    if (cleanMob.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!address.trim()) {
      setErrorMsg('Please enter the patient address.');
      return;
    }
    if (!symptoms.trim() || !diagnosis.trim()) {
      setErrorMsg('Please enter both symptoms and diagnosis.');
      return;
    }

    const saved = savePatient({
      id: editingPatient?.id,
      name,
      age: numericAge,
      mobile: cleanMob,
      address,
      aadhaar,
      symptoms,
      diagnosis,
      visitDate,
    });

    showToast(
      editingPatient
        ? `Updated profile for ${saved.name}`
        : `Registered ${saved.name} (${saved.id})`,
      'success'
    );
    navigate('medicine-prescription', { patientId: saved.id });
  };

  const returningMatches = useMemo(() => {
    const q = returningQuery.trim().toLowerCase();
    if (!q) return db.patients.slice(0, 6);
    return db.patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.mobile.includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [db.patients, returningQuery]);

  const activePatientId = editingPatient ? editingPatient.id : nextPatientId;

  return (
    <ClinicShell
      mode="task"
      title={editingPatient ? 'Edit Patient Profile' : 'Add New Patient'}
      onBack={() => navigate(editingPatient ? 'patient-records' : 'dashboard')}
      rightAction={
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center min-h-[40px] px-gutter-md rounded-md text-secondary font-label text-label-lg hover:bg-secondary-container/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary shrink-0"
        >
          Reset
        </button>
      }
      bottomDock={
        <button
          type="submit"
          form="patient-registration-form"
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            check_circle
          </span>
          <span>
            {editingPatient ? 'Update & Continue to Prescription' : 'Save Patient & Write Rx'}
          </span>
        </button>
      }
    >
      <div className="flex flex-col gap-gutter-lg max-w-3xl mx-auto">
        {/* Auto-generated Patient ID & Returning Patient Notice */}
        <section className="bg-primary-container/60 border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-primary-container">
              {editingPatient ? 'Existing Patient ID' : 'Auto-Generated Patient ID'}
            </span>
            <span className="font-mono text-title-md text-on-primary-container tabular-nums">
              {activePatientId}
            </span>
          </div>
          {!editingPatient && (
            <button
              type="button"
              onClick={() => setReturningOpen(true)}
              className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-md hover:bg-surface-container-low shrink-0"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                person_search
              </span>
              <span>Returning?</span>
            </button>
          )}
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="p-gutter-md rounded-md bg-error-container text-on-error-container border border-error/30 flex items-center gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
              error
            </span>
            <p className="font-label text-label-md">{errorMsg}</p>
          </div>
        )}

        {/* Patient Registration Form */}
        <form
          id="patient-registration-form"
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start"
          noValidate
        >
          {/* Card 1: Personal & Contact Details */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-on-surface">Patient Details</h2>

            {/* 1. Patient Name */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Patient Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sunita Deshmukh"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            {/* 2. Age & 8. Date of Visit */}
            <div className="grid grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-on-surface">Age (Years) *</span>
                <input
                  type="number"
                  required
                  min={0}
                  max={120}
                  inputMode="numeric"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="38"
                  className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-on-surface">Date of Visit *</span>
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>
            </div>

            {/* 4. Mobile Number */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Mobile Number *</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-gutter-md text-on-surface-variant text-headline-md pointer-events-none"
                  aria-hidden="true"
                >
                  call
                </span>
                <input
                  type="tel"
                  required
                  maxLength={14}
                  inputMode="numeric"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="98260 44120"
                  aria-describedby="mobile-hint"
                  className="w-full min-h-[48px] pl-11 pr-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
              <span id="mobile-hint" className="font-body text-label-md text-on-surface-variant">
                Validated 10-digit Indian mobile number
              </span>
            </label>

            {/* 3. Address */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Address *</span>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House no., colony, city"
                className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            {/* 5. Aadhaar Number (Optional) */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-lg text-on-surface">Aadhaar Number</span>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
                  Optional
                </span>
              </div>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-gutter-md text-on-surface-variant text-headline-md pointer-events-none"
                  aria-hidden="true"
                >
                  badge
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={aadhaar}
                  onChange={(e) => setAadhaar(formatAadhaarInput(e.target.value))}
                  placeholder="XXXX XXXX XXXX"
                  aria-describedby="aadhaar-hint"
                  className="w-full min-h-[48px] pl-11 pr-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
              <span id="aadhaar-hint" className="font-body text-label-md text-on-surface-variant">
                Stored locally on this device only
              </span>
            </label>
          </section>

          {/* Card 2: Clinical Assessment */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-on-surface">Clinical Assessment</h2>

            {/* 6. Symptoms */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Symptoms *</span>
              <textarea
                rows={4}
                required
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Describe chief complaints, duration, and modalities"
                className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            {/* 7. Disease / Diagnosis */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">
                Disease / Diagnosis *
              </span>
              <input
                type="text"
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Allergic Rhinitis"
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <div className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant flex items-start gap-gutter-sm">
              <span
                className="material-symbols-outlined text-primary text-headline-md shrink-0"
                aria-hidden="true"
              >
                info
              </span>
              <p className="font-body text-label-md text-on-surface-variant">
                Saving this form records the patient profile locally and takes you directly to
                prescribe remedies for this visit.
              </p>
            </div>
          </section>
        </form>
      </div>

      {/* Returning Patient Lookup Modal */}
      {returningOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lookup Returning Patient"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
        >
          <div className="bg-surface-container-lowest w-full sm:max-w-lg max-h-[85vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden">
            <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Select Returning Patient
              </h2>
              <button
                type="button"
                onClick={() => setReturningOpen(false)}
                aria-label="Close returning patient lookup"
                className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="p-gutter-lg flex flex-col gap-gutter-md overflow-y-auto">
              <label className="relative flex items-center w-full">
                <span
                  className="material-symbols-outlined absolute left-gutter-md text-on-surface-variant text-headline-md pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  autoFocus
                  value={returningQuery}
                  onChange={(e) => setReturningQuery(e.target.value)}
                  placeholder="Search by name, mobile, or ID..."
                  className="w-full min-h-[44px] pl-11 pr-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-gutter-sm">
                {returningMatches.map((p) => (
                  <div
                    key={p.id}
                    className="p-gutter-md rounded-md border border-outline-variant flex items-center justify-between gap-gutter-sm hover:bg-surface-container-low"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">{p.name}</p>
                      <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                        {p.id} • {formatIndianMobile(p.mobile)} • Last:{' '}
                        {formatClinicDate(p.lastVisitDate, db.settings.dateFormat)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReturningOpen(false);
                        navigate('medicine-prescription', { patientId: p.id });
                      }}
                      className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-primary text-on-primary font-label text-label-md shrink-0"
                    >
                      New Rx
                    </button>
                  </div>
                ))}
                {returningMatches.length === 0 && (
                  <p className="text-center py-gutter-lg font-body text-body-md text-on-surface-variant">
                    No matching patients found.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </ClinicShell>
  );
};
