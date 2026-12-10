import React, { useRef, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useClinic } from '../store/ClinicContext';
import { ClinicSettings, DateFormatOption } from '../types/clinic';

export const ClinicSettingsScreen: React.FC = () => {
  const { db, updateSettings, navigate, showToast } = useClinic();
  const [form, setForm] = useState<ClinicSettings>(db.settings);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('Please select an image under 1 MB for the clinic logo.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
        showToast('Logo preview updated — click Save Clinic Settings to apply', 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clinicName.trim()) {
      showToast('Clinic Name cannot be empty.', 'error');
      return;
    }
    updateSettings(form);
    showToast('Clinic settings saved locally', 'success');
  };

  return (
    <ClinicShell
      mode="task"
      title="Settings"
      onBack={() => navigate('dashboard')}
      bottomDock={
        <button
          type="submit"
          form="clinic-settings-form"
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            save
          </span>
          <span>Save Clinic Settings</span>
        </button>
      }
    >
      <form
        id="clinic-settings-form"
        onSubmit={handleSubmit}
        className="flex flex-col gap-gutter-lg max-w-3xl mx-auto"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
          {/* 1. Clinic Identity */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-on-surface">Clinic Profile</h2>

            {/* Clinic Logo (Optional) */}
            <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-surface-container-low border border-outline-variant">
              <div className="flex items-center gap-gutter-md min-w-0">
                {form.logoDataUrl ? (
                  <img
                    src={form.logoDataUrl}
                    alt="Clinic logo preview"
                    className="w-12 h-12 rounded-md object-cover border border-outline-variant shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-md bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-headline-lg-mobile"
                      aria-hidden="true"
                    >
                      local_hospital
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-label text-label-lg text-on-surface">Clinic Logo</p>
                  <p className="font-body text-label-md text-on-surface-variant truncate">
                    Optional • Shown on Rx PDF
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs shrink-0">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-md hover:bg-surface-container"
                >
                  Change
                </button>
                {form.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: undefined }))}
                    aria-label="Reset logo"
                    className="w-9 h-9 rounded-md text-error hover:bg-error-container/40 inline-flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      delete
                    </span>
                  </button>
                )}
              </div>
            </div>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Clinic Name</span>
              <input
                type="text"
                value={form.clinicName}
                onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Doctor Name</span>
              <input
                type="text"
                value={form.doctorName}
                onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Clinic Mobile Number</span>
              <input
                type="tel"
                value={form.clinicMobile}
                onChange={(e) => setForm({ ...form, clinicMobile: e.target.value })}
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-on-surface">Clinic Address</span>
              <textarea
                rows={2}
                value={form.clinicAddress}
                onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })}
                className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
          </section>

          <div className="flex flex-col gap-gutter-lg">
            {/* 2. Prescription & Date Formatting */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
              <h2 className="font-headline text-headline-md text-on-surface">
                Prescription &amp; Format
              </h2>

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-on-surface">
                  Prescription Header
                </span>
                <input
                  type="text"
                  value={form.prescriptionHeader}
                  onChange={(e) => setForm({ ...form, prescriptionHeader: e.target.value })}
                  className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-on-surface">
                  Prescription Footer
                </span>
                <textarea
                  rows={2}
                  value={form.prescriptionFooter}
                  onChange={(e) => setForm({ ...form, prescriptionFooter: e.target.value })}
                  className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-on-surface">Date Format</span>
                <select
                  value={form.dateFormat}
                  onChange={(e) =>
                    setForm({ ...form, dateFormat: e.target.value as DateFormatOption })
                  }
                  className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  <option value="DD MMM YYYY">DD MMM YYYY (10 Dec 2026)</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY (10/12/2026)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-10)</option>
                </select>
              </label>
            </section>

            {/* 3. Data & About */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Data &amp; Application
              </h2>

              <PWAInstallButton variant="card" />

              <button
                type="button"
                onClick={() => navigate('backup-restore')}
                className="w-full text-left flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low hover:bg-surface-container transition-colors"
              >
                <div className="flex items-center gap-gutter-md">
                  <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">
                    backup
                  </span>
                  <div>
                    <p className="font-label text-label-lg text-on-surface">Backup &amp; Restore</p>
                    <p className="font-body text-label-md text-on-surface-variant">
                      Export or restore local clinic data
                    </p>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-on-surface-variant text-headline-md"
                  aria-hidden="true"
                >
                  chevron_right
                </span>
              </button>

              <div className="pt-gutter-sm border-t border-surface-container flex flex-col gap-gutter-xs">
                <p className="font-label text-label-lg text-on-surface">About Application</p>
                <p className="font-body text-label-md text-on-surface-variant">
                  PRAGYA HOMEO CLINIC • Offline-First Clinic Record &amp; Stock Register • Stored
                  locally on this device
                </p>
              </div>
            </section>
          </div>
        </div>
      </form>
    </ClinicShell>
  );
};
