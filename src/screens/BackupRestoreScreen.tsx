import React, { useMemo, useRef, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { useClinic } from '../store/ClinicContext';
import { BackupSnapshot } from '../types/clinic';
import {
  formatBytes,
  formatClinicDate,
  formatTimestampReadable,
} from '../utils/dateUtils';
import { generateBackupBlob, shareOrDownloadFile } from '../utils/exportUtils';

export const BackupRestoreScreen: React.FC = () => {
  const { db, createBackup, restoreFromBackupJson, updateSettings, navigate, showToast } =
    useClinic();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [folderDraft, setFolderDraft] = useState(db.settings.backupFolderLabel);
  const [pendingRestore, setPendingRestore] = useState<{
    filename: string;
    rawJson: string;
    patientCount: number;
    prescriptionCount: number;
    medicineCount: number;
  } | null>(null);

  const currentDbSize = useMemo(() => {
    const serialized = JSON.stringify({
      patients: db.patients,
      prescriptions: db.prescriptions,
      medicines: db.medicines,
      transactions: db.transactions,
      settings: db.settings,
    });
    return formatBytes(new Blob([serialized]).size);
  }, [db]);

  const handleCreateBackup = () => {
    const snapshot = createBackup();
    const blob = generateBackupBlob(snapshot.payloadJson, snapshot.filename);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = snapshot.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Created & exported ${snapshot.filename}`, 'success');
  };

  const handleShareSnapshot = async (snapshot: BackupSnapshot) => {
    const blob = generateBackupBlob(snapshot.payloadJson, snapshot.filename);
    const res = await shareOrDownloadFile(blob, snapshot.filename, snapshot.filename);
    showToast(
      res === 'shared' ? `Shared ${snapshot.filename}` : `Downloaded ${snapshot.filename}`,
      'success'
    );
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (
        !parsed ||
        !Array.isArray(parsed.patients) ||
        !Array.isArray(parsed.medicines) ||
        !Array.isArray(parsed.prescriptions)
      ) {
        showToast('Invalid backup file format.', 'error');
        return;
      }
      setPendingRestore({
        filename: file.name,
        rawJson: text,
        patientCount: parsed.patients.length,
        prescriptionCount: parsed.prescriptions.length,
        medicineCount: parsed.medicines.length,
      });
    } catch {
      showToast('Unable to read backup file. Please choose a valid .json backup.', 'error');
    }
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    const result = restoreFromBackupJson(pendingRestore.rawJson);
    if (result.ok) {
      showToast(`Restored database from ${pendingRestore.filename}`, 'success');
      setPendingRestore(null);
    } else {
      showToast(result.error || 'Failed to restore backup.', 'error');
    }
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...db.settings,
      backupFolderLabel: folderDraft.trim() || 'Documents/PragyaBackup',
    });
    setFolderModalOpen(false);
    showToast('Updated backup folder preference', 'success');
  };

  return (
    <ClinicShell
      mode="task"
      title="Backup & Restore"
      badgeText="Local Only"
      badgeIcon="lock"
      onBack={() => navigate('dashboard')}
    >
      <div className="flex flex-col gap-gutter-lg max-w-3xl mx-auto">
        {/* Local Database Summary */}
        <section className="bg-primary-container/60 border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-on-primary-container">
                Local Clinic Database
              </h2>
              <p className="font-mono text-label-md text-on-primary-container tabular-nums">
                Last backup:{' '}
                {db.lastBackupAt
                  ? formatClinicDate(db.lastBackupAt, db.settings.dateFormat)
                  : 'Never'}{' '}
                • {currentDbSize}
              </p>
            </div>
            <span
              className="material-symbols-outlined text-headline-lg-mobile text-on-primary-container"
              aria-hidden="true"
            >
              database
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm pt-gutter-sm border-t border-outline-variant/50">
            <div className="font-body text-label-md text-on-primary-container tabular-nums">
              {db.patients.length} Patients
            </div>
            <div className="font-body text-label-md text-on-primary-container tabular-nums">
              {db.prescriptions.length} Prescriptions
            </div>
            <div className="font-body text-label-md text-on-primary-container tabular-nums">
              {db.medicines.length} Medicines
            </div>
            <div className="font-body text-label-md text-on-primary-container tabular-nums">
              {db.transactions.length} Ledger Entries
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {/* Create & Export Backup */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">Create Backup</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Save a complete copy of all patient records, prescriptions, medicines, and stock
                transactions to internal storage or an external folder.
              </p>

              <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low border border-outline-variant">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className="material-symbols-outlined text-secondary text-headline-md shrink-0"
                    aria-hidden="true"
                  >
                    folder
                  </span>
                  <span className="font-mono text-label-md text-on-surface truncate">
                    {db.settings.backupFolderLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFolderDraft(db.settings.backupFolderLabel);
                    setFolderModalOpen(true);
                  }}
                  className="font-label text-label-md text-secondary hover:underline shrink-0"
                >
                  Choose
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreateBackup}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors hover:bg-on-primary-container"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                backup
              </span>
              <span>Create &amp; Export Backup</span>
            </button>
          </section>

          {/* Restore Database */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">Restore Database</h2>

              <div className="p-gutter-md rounded-md bg-warning-container text-on-warning-container flex items-start gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-headline-md shrink-0"
                  aria-hidden="true"
                >
                  warning
                </span>
                <p className="font-body text-label-md text-on-warning-container">
                  Restoring replaces current device data. Confirmation is required before any
                  existing records are overwritten.
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-secondary-container text-on-secondary-container border border-outline-variant font-label text-label-lg hover:bg-secondary hover:text-on-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                restore
              </span>
              <span>Select Backup File to Restore</span>
            </button>
          </section>
        </div>

        {/* Recent Local Backups */}
        <section aria-labelledby="recent-backups-heading" className="flex flex-col gap-gutter-md">
          <h2 id="recent-backups-heading" className="font-headline text-headline-md text-on-surface">
            Recent Backups ({db.backups.length})
          </h2>

          {db.backups.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg text-center">
              <p className="font-body text-body-md text-on-surface-variant">
                No backups created in this browser yet. Click &ldquo;Create &amp; Export Backup&rdquo;
                above to save a full local snapshot.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {db.backups.map((bkp) => (
                <article
                  key={bkp.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md"
                >
                  <div className="min-w-0">
                    <h3 className="font-mono text-mono-md text-on-surface truncate">
                      {bkp.filename}
                    </h3>
                    <p className="font-body text-label-md text-on-surface-variant tabular-nums">
                      {formatTimestampReadable(bkp.createdAt, db.settings.dateFormat)} •{' '}
                      {formatBytes(bkp.sizeBytes)} • {bkp.patientCount} patients
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingRestore({
                          filename: bkp.filename,
                          rawJson: bkp.payloadJson,
                          patientCount: bkp.patientCount,
                          prescriptionCount: bkp.prescriptionCount,
                          medicineCount: bkp.medicineCount,
                        })
                      }
                      className="px-gutter-sm py-gutter-xs min-h-[40px] rounded-md bg-surface-container-low text-on-surface font-label text-label-md hover:bg-surface-container"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareSnapshot(bkp)}
                      aria-label={`Share backup file ${bkp.filename}`}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-container-low text-secondary hover:bg-secondary-container shrink-0"
                    >
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        share
                      </span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Folder Path Modal */}
      {folderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Set Backup Folder"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
        >
          <form
            onSubmit={handleSaveFolder}
            className="bg-surface-container-lowest w-full max-w-md rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md text-on-surface">
              Backup Folder Location
            </h2>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                Directory Label
              </span>
              <input
                type="text"
                value={folderDraft}
                onChange={(e) => setFolderDraft(e.target.value)}
                className="w-full min-h-[44px] px-gutter-md rounded-md border border-outline-variant font-mono text-mono-md focus:border-primary focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="min-h-[40px] px-gutter-md rounded-md bg-surface-container-low font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Restore Modal */}
      {pendingRestore && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Database Restore"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface-container-lowest w-full max-w-md rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm text-warning">
              <span className="material-symbols-outlined text-headline-lg-mobile" aria-hidden="true">
                warning
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                Confirm Restore?
              </h2>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              Restoring from <span className="font-mono text-on-surface">{pendingRestore.filename}</span>{' '}
              will replace current device records with:
            </p>
            <div className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant font-mono text-label-md text-on-surface tabular-nums flex flex-col gap-gutter-xs">
              <span>• {pendingRestore.patientCount} Patients</span>
              <span>• {pendingRestore.prescriptionCount} Prescriptions</span>
              <span>• {pendingRestore.medicineCount} Medicines</span>
            </div>
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="min-h-[44px] px-gutter-lg rounded-md bg-surface-container-low border border-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestore}
                className="min-h-[44px] px-gutter-lg rounded-md bg-error text-on-error font-label text-label-md hover:opacity-90"
              >
                Overwrite &amp; Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </ClinicShell>
  );
};
