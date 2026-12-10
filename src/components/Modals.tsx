import React from 'react';
import { useClinic } from '../store/ClinicContext';
import { Patient, Prescription } from '../types/clinic';
import { formatClinicDate, formatIndianMobile } from '../utils/dateUtils';
import { generatePrescriptionPdfBlob, shareOrDownloadFile } from '../utils/exportUtils';

interface PrescriptionPreviewModalProps {
  prescription: Prescription | null;
  onClose: () => void;
}

export const PrescriptionPreviewModal: React.FC<PrescriptionPreviewModalProps> = ({
  prescription,
  onClose,
}) => {
  const { db, showToast } = useClinic();
  if (!prescription) return null;

  const patient = db.patients.find((p) => p.id === prescription.patientId);

  const handleDownloadPdf = async (shareMode: boolean) => {
    const { blob, filename } = generatePrescriptionPdfBlob(prescription, db.settings, patient);
    if (shareMode) {
      const result = await shareOrDownloadFile(blob, filename, `Prescription ${prescription.id}`);
      showToast(
        result === 'shared' ? `Shared ${filename}` : `Downloaded ${filename}`,
        'success'
      );
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Saved ${filename}`, 'success');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Prescription Preview"
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
    >
      <div className="bg-surface-container-lowest w-full sm:max-w-xl max-h-[90vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden">
        <header className="px-gutter-lg py-gutter-md bg-primary text-on-primary flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md truncate">
              {db.settings.prescriptionHeader || db.settings.clinicName}
            </h2>
            <p className="font-body text-label-md text-on-primary/90 truncate">
              {db.settings.doctorName} • {db.settings.clinicMobile}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prescription preview"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center hover:bg-on-primary/15 shrink-0"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="bg-primary-container/50 border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-start justify-between gap-gutter-sm">
            <div>
              <p className="font-title text-title-md text-on-primary-container">
                {prescription.patientName} ({prescription.patientAge} yrs)
              </p>
              <p className="font-mono text-label-md text-on-primary-container tabular-nums">
                {prescription.patientId} • {formatIndianMobile(prescription.patientMobile)}
              </p>
              <p className="font-body text-label-md text-on-primary-container mt-1">
                Diagnosis: {prescription.diagnosis}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-label-md text-on-primary-container tabular-nums">
                {prescription.id}
              </p>
              <p className="font-mono text-label-md text-on-primary-container tabular-nums">
                {formatClinicDate(prescription.date, db.settings.dateFormat)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-title-md text-primary">
              Rx — Prescribed Remedies ({prescription.medicines.length})
            </h3>
            {prescription.medicines.map((med, index) => (
              <div
                key={med.id}
                className="border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs bg-surface-container-low/50"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <p className="font-title text-title-md text-on-surface">
                    {index + 1}. {med.medicineName}{' '}
                    <span className="font-mono text-primary">{med.potency}</span>
                  </p>
                  <span className="font-mono text-label-md text-secondary tabular-nums shrink-0">
                    Qty: {med.quantityGiven} {med.unitLabel}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface">
                  {med.dosage} • {med.frequency} • {med.duration}
                </p>
                {med.instructions && (
                  <p className="font-body text-label-md text-on-surface-variant">
                    {med.instructions}
                  </p>
                )}
              </div>
            ))}
          </div>

          {prescription.notes && (
            <div className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant">
              <p className="font-label text-label-md text-on-surface-variant">Doctor&apos;s Notes</p>
              <p className="font-body text-body-md text-on-surface">{prescription.notes}</p>
            </div>
          )}

          <p className="font-body text-label-md text-on-surface-variant border-t border-outline-variant pt-gutter-sm">
            {db.settings.prescriptionFooter}
          </p>
        </div>

        <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant bg-surface-container-lowest flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleDownloadPdf(false)}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-xs rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              download
            </span>
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadPdf(true)}
            className="min-h-[44px] px-gutter-lg inline-flex items-center justify-center gap-gutter-xs rounded-md bg-secondary-container text-on-secondary-container font-label text-label-md hover:bg-secondary hover:text-on-secondary"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              share
            </span>
            <span>Share</span>
          </button>
        </footer>
      </div>
    </div>
  );
};

interface PatientHistoryModalProps {
  patient: Patient | null;
  onClose: () => void;
  onViewPrescription: (rx: Prescription) => void;
}

export const PatientHistoryModal: React.FC<PatientHistoryModalProps> = ({
  patient,
  onClose,
  onViewPrescription,
}) => {
  const { db, navigate } = useClinic();
  if (!patient) return null;

  const patientRx = db.prescriptions
    .filter((rx) => rx.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Visit History for ${patient.name}`}
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
    >
      <div className="bg-surface-container-lowest w-full sm:max-w-xl max-h-[90vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden">
        <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-on-surface truncate">
              {patient.name}
            </h2>
            <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
              {patient.id} • {patient.age} yrs • {patient.visitCount} Visits
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close patient history"
            className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center hover:bg-surface-container shrink-0"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
          <div className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs">
            <p className="font-label text-label-md text-on-surface-variant">Clinical Summary</p>
            <p className="font-title text-title-md text-on-surface">{patient.diagnosis}</p>
            <p className="font-body text-body-md text-on-surface-variant">{patient.symptoms}</p>
            <p className="font-mono text-label-md text-on-surface-variant tabular-nums mt-1">
              {formatIndianMobile(patient.mobile)} • {patient.address}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="font-headline text-title-md text-on-surface">
              Prescription History ({patientRx.length})
            </h3>
          </div>

          {patientRx.length === 0 ? (
            <div className="p-gutter-xl text-center rounded-md border border-outline-variant bg-surface-container-low/50">
              <p className="font-body text-body-md text-on-surface-variant">
                No prescriptions issued yet for this patient.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {patientRx.map((rx) => (
                <article
                  key={rx.id}
                  className="border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-label-md text-primary tabular-nums">
                      {rx.id} • {formatClinicDate(rx.date, db.settings.dateFormat)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewPrescription(rx)}
                      className="px-gutter-sm py-gutter-xs rounded-md bg-secondary-container text-on-secondary-container font-label text-label-md hover:bg-secondary hover:text-on-secondary"
                    >
                      View / PDF
                    </button>
                  </div>
                  <p className="font-title text-body-md text-on-surface">{rx.diagnosis}</p>
                  <ul className="flex flex-col gap-gutter-xs">
                    {rx.medicines.map((m) => (
                      <li key={m.id} className="font-body text-label-md text-on-surface-variant">
                        • {m.medicineName} ({m.potency}) — {m.dosage}, {m.frequency}, {m.duration}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>

        <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('patient-registration', { editingPatientId: patient.id });
            }}
            className="min-h-[44px] px-gutter-lg rounded-md bg-surface-container-low border border-outline-variant text-on-surface font-label text-label-md hover:bg-surface-container"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('medicine-prescription', { patientId: patient.id });
            }}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-xs rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              prescriptions
            </span>
            <span>Write New Prescription</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
