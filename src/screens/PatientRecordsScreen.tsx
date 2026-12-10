import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { PatientHistoryModal, PrescriptionPreviewModal } from '../components/Modals';
import { useClinic } from '../store/ClinicContext';
import { Patient, Prescription } from '../types/clinic';
import { formatClinicDate, formatIndianMobile } from '../utils/dateUtils';

type SearchScope = 'all' | 'name' | 'mobile' | 'diagnosis';

export const PatientRecordsScreen: React.FC = () => {
  const { db, navigate, shouldFocusSearch, clearFocusSearch } = useClinic();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [historyPatient, setHistoryPatient] = useState<Patient | null>(null);
  const [previewRx, setPreviewRx] = useState<Prescription | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (shouldFocusSearch) {
      searchInputRef.current?.focus();
      clearFocusSearch();
    }
  }, [shouldFocusSearch, clearFocusSearch]);

  const filteredPatients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return db.patients;

    return db.patients.filter((p) => {
      if (scope === 'name') return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      if (scope === 'mobile') return p.mobile.toLowerCase().includes(q);
      if (scope === 'diagnosis') {
        return (
          p.diagnosis.toLowerCase().includes(q) ||
          p.symptoms.toLowerCase().includes(q)
        );
      }
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.mobile.toLowerCase().includes(q) ||
        p.diagnosis.toLowerCase().includes(q) ||
        p.symptoms.toLowerCase().includes(q)
      );
    });
  }, [db.patients, query, scope]);

  return (
    <ClinicShell mode="tab">
      <div className="flex flex-col gap-gutter-lg">
        {/* Page Header & New Patient CTA */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-lg-mobile text-on-surface">
              Patient Records
            </h2>
            <p className="font-body text-label-md text-on-surface-variant tabular-nums">
              {db.patients.length.toLocaleString('en-IN')} registered patients
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('patient-registration')}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-primary text-on-primary font-label text-label-md transition-colors hover:bg-on-primary-container shrink-0"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              person_add
            </span>
            <span>New Patient</span>
          </button>
        </div>

        {/* Search & Scope Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-gutter-md">
          <label className="relative flex items-center flex-1">
            <span
              className="material-symbols-outlined absolute left-gutter-md text-on-surface-variant text-headline-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, mobile, or diagnosis..."
              className="w-full min-h-[48px] pl-11 pr-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>

          {/* Search Scope Chips */}
          <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs lg:pb-0">
            {(
              [
                { id: 'all', label: 'All Fields' },
                { id: 'name', label: 'Name' },
                { id: 'mobile', label: 'Mobile' },
                { id: 'diagnosis', label: 'Diagnosis' },
              ] as { id: SearchScope; label: string }[]
            ).map((chip) => {
              const active = scope === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setScope(chip.id)}
                  className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-full font-label text-label-md shrink-0 transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Matching Patient Records */}
        {filteredPatients.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-display-lg text-on-surface-variant"
              aria-hidden="true"
            >
              person_search
            </span>
            <div>
              <h3 className="font-title text-title-md text-on-surface">No matching patients</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Try clearing the search query or register a new patient record.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="min-h-[40px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant font-label text-label-md"
                >
                  Clear Search
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('patient-registration')}
                className="min-h-[40px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                Add New Patient
              </button>
            </div>
          </div>
        ) : (
          <section
            aria-label="Matching patient records"
            className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
          >
            {filteredPatients.map((patient) => (
              <article
                key={patient.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-md">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <h3 className="font-title text-title-md text-on-surface truncate">
                        {patient.name}
                      </h3>
                      <p className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                        {patient.id} • {patient.age} yrs
                      </p>
                    </div>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md shrink-0 tabular-nums">
                      {patient.visitCount} {patient.visitCount === 1 ? 'Visit' : 'Visits'}
                    </span>
                  </header>

                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-body text-body-md text-on-surface">{patient.diagnosis}</p>
                    <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                      {formatIndianMobile(patient.mobile)} • Last:{' '}
                      {formatClinicDate(patient.lastVisitDate, db.settings.dateFormat)}
                    </p>
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-surface-container">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('patient-registration', { editingPatientId: patient.id })
                    }
                    className="font-label text-label-md text-secondary hover:underline min-h-[36px] inline-flex items-center"
                  >
                    Edit Profile
                  </button>
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setHistoryPatient(patient)}
                      className="px-gutter-md py-gutter-xs min-h-[36px] inline-flex items-center rounded-md bg-surface-container-low text-on-surface font-label text-label-md hover:bg-surface-container"
                    >
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('medicine-prescription', { patientId: patient.id })
                      }
                      className="px-gutter-md py-gutter-xs min-h-[36px] inline-flex items-center rounded-md bg-primary-container text-on-primary-container font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      New Rx
                    </button>
                  </div>
                </footer>
              </article>
            ))}
          </section>
        )}
      </div>

      <PatientHistoryModal
        patient={historyPatient}
        onClose={() => setHistoryPatient(null)}
        onViewPrescription={(rx) => setPreviewRx(rx)}
      />
      <PrescriptionPreviewModal
        prescription={previewRx}
        onClose={() => setPreviewRx(null)}
      />
    </ClinicShell>
  );
};
