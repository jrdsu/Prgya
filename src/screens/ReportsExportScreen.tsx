import React, { useMemo, useState } from 'react';
import { ClinicShell } from '../components/ClinicShell';
import { useClinic } from '../store/ClinicContext';
import { getMonthStartISO, getTodayISO, getYearStartISO } from '../utils/dateUtils';
import {
  buildReportRows,
  generateExcelWorkbookBlob,
  ReportKind,
  shareOrDownloadFile,
} from '../utils/exportUtils';

type PeriodKey = 'month' | 'year' | 'all' | 'custom';

interface ReportCardDef {
  kind: ReportKind;
  title: string;
  subtitle: string;
  shareLabel: string;
}

const REPORT_CARDS: ReportCardDef[] = [
  {
    kind: 'patients',
    title: 'Patient Details Report',
    subtitle: 'ID, demographics, Aadhaar, diagnosis • 10 cols',
    shareLabel: 'Share Patient Details Report',
  },
  {
    kind: 'prescriptions',
    title: 'Visit & Prescription Report',
    subtitle: '1 row per prescribed medicine • 12 cols',
    shareLabel: 'Share Visit and Prescription Report',
  },
  {
    kind: 'stock',
    title: 'Medicine Stock Report',
    subtitle: 'Potency, unit, price, expiry, status • 9 cols',
    shareLabel: 'Share Medicine Stock Report',
  },
  {
    kind: 'transactions',
    title: 'Stock Transaction Report',
    subtitle: 'Purchase, issue, balance & patient • 8 cols',
    shareLabel: 'Share Stock Transaction Report',
  },
];

export const ReportsExportScreen: React.FC = () => {
  const { db, updateSettings, showToast } = useClinic();
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [fromDate, setFromDate] = useState(getMonthStartISO());
  const [toDate, setToDate] = useState(getTodayISO());
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [folderDraft, setFolderDraft] = useState(db.settings.exportFolderLabel);
  const [previewKind, setPreviewKind] = useState<ReportKind | null>(null);

  const handleSelectPeriod = (next: PeriodKey) => {
    setPeriod(next);
    const today = getTodayISO();
    if (next === 'month') {
      setFromDate(getMonthStartISO());
      setToDate(today);
    } else if (next === 'year') {
      setFromDate(getYearStartISO());
      setToDate(today);
    } else if (next === 'all') {
      setFromDate('');
      setToDate('');
    }
  };

  const rowCounts = useMemo(() => {
    return {
      patients: buildReportRows('patients', db, fromDate, toDate).length,
      prescriptions: buildReportRows('prescriptions', db, fromDate, toDate).length,
      stock: buildReportRows('stock', db, fromDate, toDate).length,
      transactions: buildReportRows('transactions', db, fromDate, toDate).length,
    };
  }, [db, fromDate, toDate]);

  const previewRows = useMemo(() => {
    if (!previewKind) return [];
    return buildReportRows(previewKind, db, fromDate, toDate);
  }, [previewKind, db, fromDate, toDate]);

  const handleExport = async (kind: ReportKind, shareMode: boolean) => {
    const { blob, filename, rowCount } = generateExcelWorkbookBlob(kind, db, fromDate, toDate);
    if (shareMode) {
      const result = await shareOrDownloadFile(blob, filename, filename);
      showToast(
        result === 'shared'
          ? `Shared ${filename} (${rowCount} rows)`
          : `Exported ${filename} (${rowCount} rows)`,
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
      showToast(`Exported ${filename} (${rowCount} rows)`, 'success');
    }
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...db.settings,
      exportFolderLabel: folderDraft.trim() || 'Documents/PragyaClinic',
    });
    setFolderModalOpen(false);
    showToast('Updated export folder preference', 'success');
  };

  return (
    <ClinicShell mode="tab">
      <div className="flex flex-col gap-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-lg-mobile text-on-surface">
            Reports &amp; Excel Export
          </h2>
          <p className="font-body text-label-md text-on-surface-variant">
            Generate formatted .xlsx reports saved locally
          </p>
        </div>

        {/* Date Filter & Destination Folder Card */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <h3 className="font-title text-title-md text-on-surface">Filter &amp; Save Location</h3>

          {/* Period Chips */}
          <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
            {(
              [
                { id: 'month', label: 'This Month' },
                { id: 'year', label: 'This Year' },
                { id: 'all', label: 'All Records' },
                { id: 'custom', label: 'Custom' },
              ] as { id: PeriodKey; label: string }[]
            ).map((p) => {
              const active = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPeriod(p.id)}
                  className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-full font-label text-label-md shrink-0 transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Custom Date Range */}
          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">From Date</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setPeriod('custom');
                  setFromDate(e.target.value);
                }}
                className="w-full min-h-[44px] px-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">To Date</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setPeriod('custom');
                  setToDate(e.target.value);
                }}
                className="w-full min-h-[44px] px-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>
          </div>

          {/* Export Folder */}
          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-surface-container">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span
                className="material-symbols-outlined text-secondary text-headline-md shrink-0"
                aria-hidden="true"
              >
                folder_open
              </span>
              <span className="font-mono text-label-md text-on-surface-variant truncate">
                {db.settings.exportFolderLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFolderDraft(db.settings.exportFolderLabel);
                setFolderModalOpen(true);
              }}
              className="font-label text-label-md text-secondary hover:underline shrink-0"
            >
              Change
            </button>
          </div>
        </section>

        {/* 4 Downloadable Excel Reports */}
        <section
          aria-label="Available Excel reports"
          className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
        >
          {REPORT_CARDS.map((card) => {
            const count = rowCounts[card.kind];
            return (
              <article
                key={card.kind}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{card.title}</h3>
                    <p className="font-body text-label-md text-on-surface-variant">
                      {card.subtitle}
                    </p>
                    <p className="font-mono text-label-sm text-primary tabular-nums mt-1">
                      {count} {count === 1 ? 'row' : 'rows'} ready
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewKind(card.kind)}
                    className="px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-mono text-label-md hover:bg-primary hover:text-on-primary transition-colors shrink-0"
                    title="Preview report data"
                  >
                    .xlsx
                  </button>
                </header>
                <footer className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => handleExport(card.kind, false)}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-xs rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
                  >
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      download
                    </span>
                    <span>Export Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport(card.kind, true)}
                    aria-label={card.shareLabel}
                    className="min-h-[44px] px-gutter-md inline-flex items-center justify-center gap-gutter-xs rounded-md bg-secondary-container text-on-secondary-container font-label text-label-md hover:bg-secondary hover:text-on-secondary"
                  >
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      share
                    </span>
                    <span>Share</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      </div>

      {/* Folder Path Modal */}
      {folderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Set Export Folder Label"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
        >
          <form
            onSubmit={handleSaveFolder}
            className="bg-surface-container-lowest w-full max-w-md rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md text-on-surface">
              Export Folder Location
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

      {/* Report Data Preview Modal */}
      {previewKind && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Excel Report Preview"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-gutter-lg"
        >
          <div className="bg-surface-container-lowest w-full sm:max-w-4xl max-h-[85vh] rounded-t-xl sm:rounded-lg border border-outline-variant flex flex-col overflow-hidden">
            <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {REPORT_CARDS.find((c) => c.kind === previewKind)?.title}
                </h2>
                <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                  {previewRows.length} rows matching current date filter
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewKind(null)}
                aria-label="Close preview"
                className="w-10 h-10 rounded-full bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <div className="flex-1 overflow-auto p-gutter-md">
              {previewRows.length === 0 ? (
                <p className="text-center py-gutter-xl font-body text-body-md text-on-surface-variant">
                  No records match the selected date range.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-label-md">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low">
                      {Object.keys(previewRows[0]).map((col) => (
                        <th key={col} className="px-gutter-md py-gutter-sm font-label text-on-surface whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, idx) => (
                      <tr key={idx} className="border-b border-surface-container hover:bg-surface-container-low/50">
                        {Object.values(row).map((val, cIdx) => (
                          <td key={cIdx} className="px-gutter-md py-gutter-sm font-mono text-label-sm text-on-surface-variant whitespace-nowrap tabular-nums">
                            {String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setPreviewKind(null)}
                className="min-h-[40px] px-gutter-md rounded-md bg-surface-container-low font-label text-label-md"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const k = previewKind;
                  setPreviewKind(null);
                  handleExport(k, false);
                }}
                className="min-h-[40px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                Download .xlsx
              </button>
            </footer>
          </div>
        </div>
      )}
    </ClinicShell>
  );
};
