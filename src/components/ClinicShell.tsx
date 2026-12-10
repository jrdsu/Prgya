import React from 'react';
import { useClinic } from '../store/ClinicContext';
import { AppView } from '../types/clinic';
import { PWAInstallButton } from './PWAInstallButton';

interface ClinicShellProps {
  mode: 'tab' | 'task';
  title?: string;
  badgeText?: string;
  badgeIcon?: string;
  rightAction?: React.ReactNode;
  bottomDock?: React.ReactNode;
  onBack?: () => void;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: { view: AppView; label: string; icon: string; section: 'main' | 'clinical' | 'system' }[] = [
  { view: 'dashboard', label: 'Dashboard', icon: 'dashboard', section: 'main' },
  { view: 'patient-records', label: 'Patient Records', icon: 'group', section: 'main' },
  { view: 'medicine-stock', label: 'Medicine Stock', icon: 'medication', section: 'main' },
  { view: 'reports-export', label: 'Reports & Export', icon: 'assessment', section: 'main' },
  { view: 'patient-registration', label: 'Add New Patient', icon: 'person_add', section: 'clinical' },
  { view: 'medicine-prescription', label: 'New Prescription', icon: 'prescriptions', section: 'clinical' },
  { view: 'prescription-history', label: 'Prescription History', icon: 'history', section: 'clinical' },
  { view: 'backup-restore', label: 'Backup & Restore', icon: 'backup', section: 'system' },
  { view: 'clinic-settings', label: 'Clinic Settings', icon: 'settings', section: 'system' },
];

export const ClinicShell: React.FC<ClinicShellProps> = ({
  mode,
  title,
  badgeText = 'Offline',
  badgeIcon = 'offline_pin',
  rightAction,
  bottomDock,
  onBack,
  children,
}) => {
  const { db, activeView, navigate, stats, toasts, dismissToast } = useClinic();
  const { settings } = db;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col lg:flex-row">
      {/* Desktop Sidebar Navigation (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface-container-lowest border-r border-outline-variant z-30">
        <div className="px-gutter-lg py-gutter-lg border-b border-outline-variant flex items-center gap-gutter-md">
          {settings.logoDataUrl ? (
            <img
              src={settings.logoDataUrl}
              alt={settings.clinicName}
              className="w-10 h-10 rounded-md object-cover border border-outline-variant shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-md bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-lg-mobile" aria-hidden="true">
                local_hospital
              </span>
            </div>
          )}
          <div className="min-w-0">
            <p className="font-headline text-title-md text-on-surface tracking-tight truncate">
              {settings.clinicName}
            </p>
            <p className="font-mono text-label-md text-on-surface-variant tabular-nums truncate">
              {settings.clinicMobile}
            </p>
          </div>
        </div>

        <nav aria-label="Clinic navigation" className="flex-1 overflow-y-auto px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
          <div>
            <p className="px-gutter-sm mb-gutter-xs font-label text-label-sm text-on-surface-variant">
              Workspace
            </p>
            <ul className="flex flex-col gap-gutter-xs">
              {SIDEBAR_ITEMS.filter((i) => i.section === 'main').map((item) => {
                const isActive = activeView === item.view;
                return (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => navigate(item.view)}
                      className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md min-h-[44px] rounded-md font-label text-label-lg transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-gutter-md min-w-0">
                        <span
                          className={`material-symbols-outlined text-headline-md shrink-0 ${
                            isActive ? 'material-symbols-filled' : ''
                          }`}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.view === 'medicine-stock' && stats.alertCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-gutter-sm rounded-full bg-warning-container text-on-warning-container font-label text-label-md tabular-nums shrink-0">
                          {stats.alertCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="px-gutter-sm mb-gutter-xs font-label text-label-sm text-on-surface-variant">
              Clinical Workflows
            </p>
            <ul className="flex flex-col gap-gutter-xs">
              {SIDEBAR_ITEMS.filter((i) => i.section === 'clinical').map((item) => {
                const isActive = activeView === item.view;
                return (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => navigate(item.view)}
                      className={`w-full flex items-center gap-gutter-md px-gutter-md min-h-[44px] rounded-md font-label text-label-lg transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-headline-md shrink-0 ${
                          isActive ? 'material-symbols-filled' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="px-gutter-sm mb-gutter-xs font-label text-label-sm text-on-surface-variant">
              Administration
            </p>
            <ul className="flex flex-col gap-gutter-xs">
              {SIDEBAR_ITEMS.filter((i) => i.section === 'system').map((item) => {
                const isActive = activeView === item.view;
                return (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => navigate(item.view)}
                      className={`w-full flex items-center gap-gutter-md px-gutter-md min-h-[44px] rounded-md font-label text-label-lg transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-headline-md shrink-0 ${
                          isActive ? 'material-symbols-filled' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="p-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm bg-surface-container-low">
          <div className="min-w-0">
            <p className="font-label text-label-md text-on-surface truncate">{settings.doctorName}</p>
            <p className="font-body text-label-sm text-on-surface-variant truncate">Local device storage</p>
          </div>
          <span
            role="status"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              offline_pin
            </span>
            <span>Offline</span>
          </span>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Clinic / Contextual Header */}
        <header className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-page-margin lg:px-gutter-xl py-gutter-md">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-gutter-sm">
            {mode === 'tab' ? (
              <>
                <div className="flex items-center gap-gutter-md min-w-0">
                  <div className="lg:hidden">
                    {settings.logoDataUrl ? (
                      <img
                        src={settings.logoDataUrl}
                        alt={settings.clinicName}
                        className="w-10 h-10 rounded-md object-cover border border-outline-variant shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-md bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-headline-lg-mobile" aria-hidden="true">
                          local_hospital
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h1 className="font-headline text-headline-md text-on-surface tracking-tight truncate">
                      {settings.clinicName}
                    </h1>
                    <p className="font-mono text-label-md text-on-surface-variant tabular-nums truncate">
                      {settings.clinicMobile}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-gutter-sm shrink-0">
                  <PWAInstallButton />
                  {rightAction}
                  <span
                    role="status"
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      {badgeIcon}
                    </span>
                    <span>{badgeText}</span>
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-gutter-md min-w-0">
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label="Back to Dashboard"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
                  >
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      arrow_back
                    </span>
                  </button>
                  <div className="min-w-0">
                    <h1 className="font-headline text-headline-lg-mobile text-on-surface truncate">
                      {title}
                    </h1>
                    <p className="font-body text-label-md text-on-surface-variant truncate">
                      {settings.clinicName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-gutter-sm shrink-0">
                  {rightAction ?? (
                    <span
                      role="status"
                      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        {badgeIcon}
                      </span>
                      <span>{badgeText}</span>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main
          className={`flex-1 px-page-margin lg:px-gutter-xl py-gutter-lg ${
            bottomDock ? 'pb-28 lg:pb-24' : mode === 'tab' ? 'pb-24 lg:pb-12' : 'pb-12'
          }`}
        >
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>

        {/* Sticky Bottom Dock (Task screens) */}
        {bottomDock && (
          <footer className="sticky bottom-0 left-0 right-0 bg-surface-container-lowest border-t border-outline-variant px-page-margin lg:px-gutter-xl py-gutter-md z-20">
            <div className="max-w-5xl mx-auto">{bottomDock}</div>
          </footer>
        )}

        {/* Mobile Bottom Navigation Bar (Tab screens, hidden on desktop lg+) */}
        {mode === 'tab' && !bottomDock && (
          <nav
            aria-label="Primary navigation"
            className="lg:hidden fixed bottom-0 left-0 right-0 bg-surface-container-lowest border-t border-outline-variant px-gutter-sm py-gutter-xs z-20"
          >
            <ul className="grid grid-cols-4 gap-gutter-xs max-w-md mx-auto">
              {(
                [
                  { view: 'dashboard', label: 'Home', icon: 'dashboard' },
                  { view: 'patient-records', label: 'Patients', icon: 'group' },
                  { view: 'medicine-stock', label: 'Stock', icon: 'medication' },
                  { view: 'reports-export', label: 'Reports', icon: 'assessment' },
                ] as { view: AppView; label: string; icon: string }[]
              ).map((tab) => {
                const isActive = activeView === tab.view;
                return (
                  <li key={tab.view}>
                    <button
                      type="button"
                      onClick={() => navigate(tab.view)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex flex-col items-center justify-center min-h-[52px] rounded-md font-label text-label-md gap-gutter-xs transition-colors ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-headline-md ${
                          isActive ? 'material-symbols-filled' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {tab.icon}
                      </span>
                      <span>{tab.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-gutter-sm pointer-events-none"
        >
          {toasts.map((toast) => {
            const toneStyles =
              toast.tone === 'error'
                ? 'bg-error-container text-on-error-container border-error/30'
                : toast.tone === 'warning'
                ? 'bg-warning-container text-on-warning-container border-warning/30'
                : toast.tone === 'info'
                ? 'bg-secondary-container text-on-secondary-container border-secondary/30'
                : 'bg-primary text-on-primary border-primary';
            const icon =
              toast.tone === 'error'
                ? 'error'
                : toast.tone === 'warning'
                ? 'warning'
                : toast.tone === 'info'
                ? 'info'
                : 'check_circle';

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-center justify-between gap-gutter-sm px-gutter-lg py-gutter-md rounded-md border shadow-lg ${toneStyles}`}
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-headline-md shrink-0" aria-hidden="true">
                    {icon}
                  </span>
                  <p className="font-label text-label-md">{toast.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md opacity-80 hover:opacity-100 shrink-0"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
