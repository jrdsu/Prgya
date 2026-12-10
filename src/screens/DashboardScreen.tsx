import React from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { useClinic } from '../store/ClinicContext';
import { formatClinicDate, getTodayISO } from '../utils/dateUtils';

export const DashboardScreen: React.FC = () => {
  const { db, stats, navigate } = useClinic();
  const todayDisplay = formatClinicDate(getTodayISO(), db.settings.dateFormat);

  return (
    <ClinicShell mode="tab">
      <div className="flex flex-col gap-section">
        {/* Clinic Summary Metrics (5 Summary Cards) */}
        <section aria-labelledby="summary-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-baseline justify-between">
            <h2 id="summary-heading" className="font-headline text-headline-md text-on-surface">
              Clinic Overview
            </h2>
            <span className="font-body text-label-md text-on-surface-variant tabular-nums">
              {todayDisplay}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {/* 1. Total Patients */}
            <button
              type="button"
              onClick={() => navigate('patient-records')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <header className="flex items-center justify-between gap-gutter-sm w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  Total Patients
                </span>
                <span className="w-8 h-8 rounded-md bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    group
                  </span>
                </span>
              </header>
              <div>
                <p className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {stats.totalPatients.toLocaleString('en-IN')}
                </p>
                <p className="font-body text-label-md text-primary">Registered profiles</p>
              </div>
            </button>

            {/* 2. Today's Patients */}
            <button
              type="button"
              onClick={() => navigate('patient-records')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <header className="flex items-center justify-between gap-gutter-sm w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  Today&apos;s Patients
                </span>
                <span className="w-8 h-8 rounded-md bg-secondary-container text-on-secondary-container inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    today
                  </span>
                </span>
              </header>
              <div>
                <p className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {stats.todaysPatients}
                </p>
                <p className="font-body text-label-md text-secondary">Visits recorded</p>
              </div>
            </button>

            {/* 3. Total Medicines */}
            <button
              type="button"
              onClick={() => navigate('medicine-stock', { stockFilter: 'all' })}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <header className="flex items-center justify-between gap-gutter-sm w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  Total Medicines
                </span>
                <span className="w-8 h-8 rounded-md bg-secondary-container text-on-secondary-container inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    medication
                  </span>
                </span>
              </header>
              <div>
                <p className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {stats.totalMedicines}
                </p>
                <p className="font-body text-label-md text-on-surface-variant">Active remedies</p>
              </div>
            </button>

            {/* 4. Low Stock Medicines */}
            <button
              type="button"
              onClick={() => navigate('medicine-stock', { stockFilter: 'low' })}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <header className="flex items-center justify-between gap-gutter-sm w-full">
                <span className="font-label text-label-md text-on-surface-variant">Low Stock</span>
                <span className="w-8 h-8 rounded-md bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    warning
                  </span>
                </span>
              </header>
              <div>
                <p className="font-headline text-display-lg-mobile text-warning tabular-nums">
                  {stats.lowStockCount}
                </p>
                <p className="font-body text-label-md text-on-warning-container">
                  Below alert level
                </p>
              </div>
            </button>

            {/* 5. Out of Stock Medicines (full-width alert summary) */}
            <button
              type="button"
              onClick={() => navigate('medicine-stock', { stockFilter: 'out' })}
              className="col-span-2 lg:col-span-4 text-left bg-error-container/40 border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md transition-colors hover:bg-error-container/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
            >
              <div className="flex items-center gap-gutter-md">
                <span className="w-10 h-10 rounded-md bg-error-container text-on-error-container inline-flex items-center justify-center shrink-0">
                  <span
                    className="material-symbols-outlined text-headline-lg-mobile"
                    aria-hidden="true"
                  >
                    inventory_2
                  </span>
                </span>
                <div>
                  <h3 className="font-title text-title-md text-on-surface">
                    Out of Stock Medicines
                  </h3>
                  <p className="font-body text-label-md text-on-error-container">
                    Immediate restock needed
                  </p>
                </div>
              </div>
              <p className="font-headline text-display-lg-mobile text-error tabular-nums">
                {stats.outOfStockCount}
              </p>
            </button>
          </div>
        </section>

        {/* Clinic Modules (9 Sections) */}
        <section aria-labelledby="modules-heading" className="flex flex-col gap-gutter-md">
          <h2 id="modules-heading" className="font-headline text-headline-md text-on-surface">
            Clinic Modules
          </h2>

          {/* 1. Add New Patient (Primary Action) */}
          <button
            type="button"
            onClick={() => navigate('patient-registration')}
            className="w-full text-left flex items-center justify-between min-h-[56px] px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span className="flex items-center gap-gutter-md">
              <span className="w-10 h-10 rounded-md bg-on-primary/15 inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  person_add
                </span>
              </span>
              <span className="flex flex-col">
                <span className="font-title text-title-md text-on-primary">Add New Patient</span>
                <span className="font-body text-label-md text-on-primary/90">
                  Register visit &amp; symptoms
                </span>
              </span>
            </span>
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              arrow_forward
            </span>
          </button>

          {/* Remaining 8 Modules in Balanced Grid (2x4 mobile, 4x2 desktop) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {/* 2. Patient Records */}
            <button
              type="button"
              onClick={() => navigate('patient-records')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  folder_shared
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Patient Records</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Profiles &amp; visits
                </p>
              </div>
            </button>

            {/* 3. Search Patient */}
            <button
              type="button"
              onClick={() => navigate('patient-records', { focusSearch: true })}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  person_search
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Search Patient</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Name, mobile, disease
                </p>
              </div>
            </button>

            {/* 4. Medicine Management */}
            <button
              type="button"
              onClick={() => navigate('medicine-stock', { openAddStock: true })}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  vaccines
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Medicine Management</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Add &amp; update stock
                </p>
              </div>
            </button>

            {/* 5. Medicine Stock */}
            <button
              type="button"
              onClick={() => navigate('medicine-stock', { stockFilter: 'all' })}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center justify-between gap-gutter-xs w-full">
                <span className="w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container inline-flex items-center justify-center shrink-0">
                  <span
                    className="material-symbols-outlined text-headline-lg-mobile"
                    aria-hidden="true"
                  >
                    inventory
                  </span>
                </span>
                {stats.alertCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-gutter-sm rounded-full bg-warning-container text-on-warning-container font-label text-label-md tabular-nums">
                    {stats.alertCount}
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Medicine Stock</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Register &amp; alerts
                </p>
              </div>
            </button>

            {/* 6. Prescription History */}
            <button
              type="button"
              onClick={() => navigate('prescription-history')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  prescriptions
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Prescription History</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Past Rx &amp; PDFs
                </p>
              </div>
            </button>

            {/* 7. Reports & Export */}
            <button
              type="button"
              onClick={() => navigate('reports-export')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  table_view
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Reports &amp; Export</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Excel (.xlsx) export
                </p>
              </div>
            </button>

            {/* 8. Backup & Restore */}
            <button
              type="button"
              onClick={() => navigate('backup-restore')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-surface-container text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  save
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Backup &amp; Restore</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Local device backup
                </p>
              </div>
            </button>

            {/* 9. Settings */}
            <button
              type="button"
              onClick={() => navigate('clinic-settings')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-10 h-10 rounded-md bg-surface-container text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile"
                  aria-hidden="true"
                >
                  settings
                </span>
              </span>
              <div>
                <h3 className="font-title text-title-md text-on-surface">Settings</h3>
                <p className="font-body text-label-md text-on-surface-variant">
                  Clinic profile &amp; header
                </p>
              </div>
            </button>
          </div>
        </section>
      </div>
    </ClinicShell>
  );
};
