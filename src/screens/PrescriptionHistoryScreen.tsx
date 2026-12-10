import React, { useMemo, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { PrescriptionPreviewModal } from '../components/Modals';
import { useClinic } from '../store/ClinicContext';
import { Prescription } from '../types/clinic';
import { formatClinicDate, formatIndianMobile } from '../utils/dateUtils';
import { generatePrescriptionPdfBlob, shareOrDownloadFile } from '../utils/exportUtils';

export const PrescriptionHistoryScreen: React.FC = () => {
  const { db, navigate, showToast } = useClinic();
  const [query, setQuery] = useState('');
  const [previewRx, setPreviewRx] = useState<Prescription | null>(null);

  const filteredRx = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...db.prescriptions].sort((a, b) => b.date.localeCompare(a.date));
    if (!q) return sorted;
    return sorted.filter(
      (rx) =>
        rx.patientName.toLowerCase().includes(q) ||
        rx.patientId.toLowerCase().includes(q) ||
        rx.id.toLowerCase().includes(q) ||
        rx.diagnosis.toLowerCase().includes(q) ||
        rx.medicines.some((m) => m.medicineName.toLowerCase().includes(q))
    );
  }, [db.prescriptions, query]);

  const handleDirectPdf = async (rx: Prescription) => {
    const patient = db.patients.find((p) => p.id === rx.patientId);
    const { blob, filename } = generatePrescriptionPdfBlob(rx, db.settings, patient);
    const res = await shareOrDownloadFile(blob, filename, `Prescription ${rx.id}`);
    showToast(res === 'shared' ? `Shared ${filename}` : `Downloaded ${filename}`, 'success');
  };

  return (
    <ClinicShell
      mode="task"
      title="Prescription History"
      onBack={() => navigate('dashboard')}
      rightAction={
        <button
          type="button"
          onClick={() => navigate('medicine-prescription')}
          className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container shrink-0"
        >
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
            add
          </span>
          <span>New Rx</span>
        </button>
      }
    >
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <p className="font-body text-body-md text-on-surface-variant tabular-nums">
            {db.prescriptions.length} total prescriptions issued locally
          </p>
          <label className="relative flex items-center w-full sm:w-80">
            <span
              className="material-symbols-outlined absolute left-gutter-md text-on-surface-variant text-headline-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient, Rx ID, or remedy..."
              className="w-full min-h-[44px] pl-11 pr-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>
        </div>

        {filteredRx.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl text-center">
            <p className="font-body text-body-md text-on-surface-variant">
              No prescriptions match your search.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {filteredRx.map((rx) => (
              <article
                key={rx.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <h3 className="font-title text-title-md text-on-surface truncate">
                        {rx.patientName}
                      </h3>
                      <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                        {rx.id} • {rx.patientId}
                      </p>
                    </div>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-mono text-label-md tabular-nums shrink-0">
                      {formatClinicDate(rx.date, db.settings.dateFormat)}
                    </span>
                  </header>

                  <p className="font-body text-body-md text-on-surface">{rx.diagnosis}</p>
                  <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                    {formatIndianMobile(rx.patientMobile)} • {rx.medicines.length} remedies
                  </p>

                  <ul className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-surface-container">
                    {rx.medicines.map((m) => (
                      <li key={m.id} className="font-body text-label-md text-on-surface-variant">
                        • <span className="font-medium text-on-surface">{m.medicineName}</span>{' '}
                        <span className="font-mono text-primary">{m.potency}</span> — {m.dosage},{' '}
                        {m.frequency} ({m.duration})
                      </li>
                    ))}
                  </ul>
                </div>

                <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-surface-container">
                  <button
                    type="button"
                    onClick={() => setPreviewRx(rx)}
                    className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-surface-container-low text-on-surface font-label text-label-md hover:bg-surface-container"
                  >
                    View Rx
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectPdf(rx)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-secondary-container text-on-secondary-container font-label text-label-md hover:bg-secondary hover:text-on-secondary"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      picture_as_pdf
                    </span>
                    <span>PDF</span>
                  </button>
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>

      <PrescriptionPreviewModal prescription={previewRx} onClose={() => setPreviewRx(null)} />
    </ClinicShell>
  );
};
